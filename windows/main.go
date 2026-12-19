//go:build windows

package main

import (
	_ "embed"
	"fmt"
	"net"
	"net/http"
	"os"
	"path/filepath"
	"runtime"
	"sync"
	"syscall"
	"unsafe"

	"github.com/jchv/go-webview2"
	"golang.org/x/sys/windows"
)

//go:embed embed/index.html
var embeddedHTML []byte

var (
	user32                = windows.NewLazySystemDLL("user32.dll")
	procGetSystemMetrics  = user32.NewProc("GetSystemMetrics")
	procGetWindowLongPtrW = user32.NewProc("GetWindowLongPtrW")
	procSetWindowLongPtrW = user32.NewProc("SetWindowLongPtrW")
	procGetWindowRect     = user32.NewProc("GetWindowRect")
	procMonitorFromWindow = user32.NewProc("MonitorFromWindow")
	procGetMonitorInfoW   = user32.NewProc("GetMonitorInfoW")
	procSetWindowPos      = user32.NewProc("SetWindowPos")
	procMessageBoxW       = user32.NewProc("MessageBoxW")

	dwmapi                    = windows.NewLazySystemDLL("dwmapi.dll")
	procDwmSetWindowAttribute = dwmapi.NewProc("DwmSetWindowAttribute")
)

const (
	smCxScreen            = 0
	smCyScreen            = 1
	wsOverlappedWindow    = 0x00CF0000
	swpNoZOrder           = 0x0004
	swpNoOwnerZOrder      = 0x0200
	swpFrameChanged       = 0x0020
	hwndTop               = 0
	monitorDefaultNearest = 2
	mbOk                  = 0x00000000
	mbIconError           = 0x00000010
)

type winRect struct {
	Left, Top, Right, Bottom int32
}

type winMonitorInfo struct {
	CbSize    uint32
	RcMonitor winRect
	RcWork    winRect
	DwFlags   uint32
}

func init() {
	runtime.LockOSThread()
}

func showErrorDialog(title, text string) {
	tPtr, _ := syscall.UTF16PtrFromString(title)
	mPtr, _ := syscall.UTF16PtrFromString(text)
	_, _, _ = procMessageBoxW.Call(0, uintptr(unsafe.Pointer(mPtr)), uintptr(unsafe.Pointer(tPtr)), mbOk|mbIconError)
}

func enableDarkTitleBar(hwnd uintptr) {
	if hwnd == 0 || procDwmSetWindowAttribute.Find() != nil {
		return
	}
	var dark int32 = 1
	// Attribute 20 (Windows 11 & Windows 10 20H1+), fallback 19
	_, _, _ = procDwmSetWindowAttribute.Call(hwnd, 20, uintptr(unsafe.Pointer(&dark)), unsafe.Sizeof(dark))
	_, _, _ = procDwmSetWindowAttribute.Call(hwnd, 19, uintptr(unsafe.Pointer(&dark)), unsafe.Sizeof(dark))
}

func computeInitialWindowSize() (uint, uint) {
	sw, _, _ := procGetSystemMetrics.Call(smCxScreen)
	sh, _, _ := procGetSystemMetrics.Call(smCyScreen)
	w, h := uint(1180), uint(740)
	if sw > 240 && uint(sw) < w+40 {
		w = uint(sw) - 40
	}
	if sh > 240 && uint(sh) < h+60 {
		h = uint(sh) - 60
	}
	return w, h
}

func main() {
	mux := http.NewServeMux()
	mux.HandleFunc("/", func(rw http.ResponseWriter, r *http.Request) {
		rw.Header().Set("Content-Type", "text/html; charset=utf-8")
		rw.Header().Set("Cache-Control", "no-store")
		_, _ = rw.Write(embeddedHTML)
	})

	// Prefer a fixed loopback port so localStorage high scores persist across launches.
	ln, err := net.Listen("tcp", "127.0.0.1:47891")
	if err != nil {
		ln, err = net.Listen("tcp", "127.0.0.1:0")
		if err != nil {
			showErrorDialog("solaris-viper", "ローカルサーバーの起動に失敗しました:\n"+err.Error())
			return
		}
	}

	srv := &http.Server{Handler: mux}
	go func() {
		_ = srv.Serve(ln)
	}()
	defer srv.Close()

	baseDir, err := os.UserCacheDir()
	if err != nil || baseDir == "" {
		baseDir = os.TempDir()
	}
	dataPath := filepath.Join(baseDir, "SolarisViperIV")
	_ = os.MkdirAll(dataPath, 0o755)

	winW, winH := computeInitialWindowSize()
	w := webview2.NewWithOptions(webview2.WebViewOptions{
		Debug:     false,
		AutoFocus: true,
		DataPath:  dataPath,
		WindowOptions: webview2.WindowOptions{
			Title:  "solaris-viper — 機械要塞ア・バオア・クー",
			Width:  winW,
			Height: winH,
			IconId: 2, // rsrc assigns RT_MANIFEST=1, RT_GROUP_ICON=2
			Center: true,
		},
	})
	if w == nil {
		showErrorDialog(
			"solaris-viper — WebView2 Runtime が必要です",
			"Microsoft Edge WebView2 Runtime が見つかりませんでした。\nMicrosoft 公式サイトから WebView2 Runtime（Evergreen）をインストールしてから再起動してください。",
		)
		return
	}
	defer w.Destroy()

	hwnd := uintptr(w.Window())
	enableDarkTitleBar(hwnd)
	w.SetSize(640, 420, webview2.HintMin)

	var fsMu sync.Mutex
	var isFullscreen bool
	var savedStyle uintptr
	var savedRect winRect

	_ = w.Bind("__winSetFullscreen", func(enable bool) {
		w.Dispatch(func() {
			fsMu.Lock()
			defer fsMu.Unlock()
			if enable == isFullscreen || hwnd == 0 {
				return
			}
			gwlStyleIdx := ^uintptr(15) // GWL_STYLE (-16)
			if enable {
				style, _, _ := procGetWindowLongPtrW.Call(hwnd, gwlStyleIdx)
				savedStyle = style
				_, _, _ = procGetWindowRect.Call(hwnd, uintptr(unsafe.Pointer(&savedRect)))

				mon, _, _ := procMonitorFromWindow.Call(hwnd, monitorDefaultNearest)
				var mi winMonitorInfo
				mi.CbSize = uint32(unsafe.Sizeof(mi))
				ok, _, _ := procGetMonitorInfoW.Call(mon, uintptr(unsafe.Pointer(&mi)))
				if ok != 0 {
					_, _, _ = procSetWindowLongPtrW.Call(hwnd, gwlStyleIdx, style&^uintptr(wsOverlappedWindow))
					_, _, _ = procSetWindowPos.Call(
						hwnd,
						hwndTop,
						uintptr(mi.RcMonitor.Left),
						uintptr(mi.RcMonitor.Top),
						uintptr(mi.RcMonitor.Right-mi.RcMonitor.Left),
						uintptr(mi.RcMonitor.Bottom-mi.RcMonitor.Top),
						swpNoOwnerZOrder|swpFrameChanged,
					)
					isFullscreen = true
				}
			} else {
				if savedStyle != 0 {
					_, _, _ = procSetWindowLongPtrW.Call(hwnd, gwlStyleIdx, savedStyle)
				}
				sw := savedRect.Right - savedRect.Left
				sh := savedRect.Bottom - savedRect.Top
				if sw < 320 || sh < 240 {
					sw = int32(winW)
					sh = int32(winH)
				}
				_, _, _ = procSetWindowPos.Call(
					hwnd,
					0,
					uintptr(savedRect.Left),
					uintptr(savedRect.Top),
					uintptr(sw),
					uintptr(sh),
					swpNoZOrder|swpNoOwnerZOrder|swpFrameChanged,
				)
				isFullscreen = false
			}
		})
	})

	targetURL := fmt.Sprintf("http://%s/", ln.Addr().String())
	w.Navigate(targetURL)
	w.Run()
}
