import fs from 'node:fs';
import path from 'node:path';
import vm from 'node:vm';

const srcHtmlPath = '/home/antigravity/solaris-viper/solaris_viper.html';
const outHtmlPath = '/home/antigravity/solaris-viper/windows/embed/index.html';

const offlineCss = `
  <style id="offline-desktop-theme">
    :root {
      --background: #020617;
      --foreground: #f1f5f9;
      --card: #0b1120;
      --border: #1e293b;
      --muted-foreground: #94a3b8;
      --secondary: #1e293b;
      --secondary-foreground: #e2e8f0;
      --primary: #0284c7;
      --primary-foreground: #ffffff;
    }
    *, *::before, *::after {
      box-sizing: border-box;
      border-style: solid;
      border-width: 0;
      border-color: var(--border);
    }
    html, body {
      margin: 0;
      padding: 0;
      background-color: var(--background);
      color: var(--foreground);
      font-family: system-ui, -apple-system, "Segoe UI", "Yu Gothic UI", "Meiryo", sans-serif;
      line-height: 1.5;
      -webkit-font-smoothing: antialiased;
    }
    button {
      font: inherit;
      color: inherit;
      background: transparent;
      margin: 0;
      padding: 0;
    }
    ul {
      list-style: none;
      margin: 0;
      padding: 0;
    }
    h2 {
      margin: 0;
      font-size: inherit;
      font-weight: inherit;
    }

    /* Core Layout & Display */
    .block { display: block; }
    .flex { display: flex; }
    .inline-flex { display: inline-flex; }
    .grid { display: grid; }
    .hidden { display: none !important; }
    .relative { position: relative; }
    .absolute { position: absolute; }
    .fixed { position: fixed; }

    .grid-cols-1 { grid-template-columns: repeat(1, minmax(0, 1fr)); }
    .flex-wrap { flex-wrap: wrap; }
    .items-center { align-items: center; }
    .justify-between { justify-content: space-between; }

    /* Sizing & Spacing */
    .w-full { width: 100%; }
    .h-full { height: 100%; }
    .min-w-0 { min-width: 0; }
    .max-w-\\[1060px\\] { max-width: 1060px; }
    .aspect-video { aspect-ratio: 16 / 9; }
    .m-0 { margin: 0; }
    .mx-auto { margin-left: auto; margin-right: auto; }

    .p-3 { padding: 0.75rem; }
    .p-4 { padding: 1rem; }
    .pb-2 { padding-bottom: 0.5rem; }
    .px-1\\.5 { padding-left: 0.375rem; padding-right: 0.375rem; }
    .px-2 { padding-left: 0.5rem; padding-right: 0.5rem; }
    .px-2\\.5 { padding-left: 0.625rem; padding-right: 0.625rem; }
    .px-3 { padding-left: 0.75rem; padding-right: 0.75rem; }
    .py-0\\.5 { padding-top: 0.125rem; padding-bottom: 0.125rem; }
    .py-1 { padding-top: 0.25rem; padding-bottom: 0.25rem; }
    .py-2 { padding-top: 0.5rem; padding-bottom: 0.5rem; }

    .gap-1\\.5 { gap: 0.375rem; }
    .gap-2 { gap: 0.5rem; }
    .gap-4 { gap: 1rem; }

    .space-y-1 > :not([hidden]) ~ :not([hidden]) { margin-top: 0.25rem; }
    .space-y-1\\.5 > :not([hidden]) ~ :not([hidden]) { margin-top: 0.375rem; }
    .space-y-3 > :not([hidden]) ~ :not([hidden]) { margin-top: 0.75rem; }

    /* Positioning */
    .top-1\\.5 { top: 0.375rem; }
    .bottom-1\\.5 { bottom: 0.375rem; }
    .left-2 { left: 0.5rem; }
    .right-2 { right: 0.5rem; }
    .left-1\\/2 { left: 50%; }
    .top-1\\/2 { top: 50%; }
    .-translate-x-1\\/2 { transform: translateX(-50%); }
    .-translate-y-1\\/2 { transform: translateY(-50%); }
    .z-\\[10001\\] { z-index: 10001; }

    /* Borders & Radii */
    .border { border-width: 1px; }
    .border-2 { border-width: 2px; }
    .border-b { border-bottom-width: 1px; }
    .rounded { border-radius: 0.25rem; }
    .rounded-lg { border-radius: 0.5rem; }
    .rounded-full { border-radius: 9999px; }

    /* Colors */
    .bg-black { background-color: #000000; }
    .bg-\\[var\\(--background\\)\\] { background-color: var(--background); }
    .bg-\\[var\\(--card\\)\\] { background-color: var(--card); }
    .bg-\\[var\\(--primary\\)\\] { background-color: var(--primary); }
    .bg-\\[var\\(--secondary\\)\\] { background-color: var(--secondary); }
    .bg-sky-600\\/90 { background-color: rgba(2, 132, 199, 0.9); }
    .bg-amber-600 { background-color: #d97706; }
    .bg-amber-600\\/90 { background-color: rgba(217, 119, 6, 0.9); }
    .bg-slate-800\\/80 { background-color: rgba(30, 41, 59, 0.8); }
    .bg-slate-900\\/80 { background-color: rgba(15, 23, 42, 0.8); }
    .bg-slate-950\\/75 { background-color: rgba(2, 6, 23, 0.75); }

    .border-\\[var\\(--border\\)\\] { border-color: var(--border); }
    .border-amber-400\\/70 { border-color: rgba(251, 191, 36, 0.7); }
    .border-slate-700\\/70 { border-color: rgba(51, 65, 85, 0.7); }

    .text-\\[var\\(--foreground\\)\\] { color: var(--foreground); }
    .text-\\[var\\(--muted-foreground\\)\\] { color: var(--muted-foreground); }
    .text-\\[var\\(--primary-foreground\\)\\] { color: var(--primary-foreground); }
    .text-\\[var\\(--secondary-foreground\\)\\] { color: var(--secondary-foreground); }
    .text-white { color: #ffffff; }
    .text-slate-200 { color: #e2e8f0; }
    .text-sky-300 { color: #7dd3fc; }
    .text-sky-400 { color: #38bdf8; }
    .text-sky-400\\/70 { color: rgba(56, 189, 248, 0.7); }
    .text-red-500 { color: #ef4444; }

    /* Typography */
    .antialiased { -webkit-font-smoothing: antialiased; -moz-osx-font-smoothing: grayscale; }
    .font-mono { font-family: ui-monospace, SFMono-Regular, Menlo, Monaco, Consolas, "Liberation Mono", "Courier New", monospace; }
    .font-medium { font-weight: 500; }
    .font-semibold { font-weight: 600; }
    .font-bold { font-weight: 700; }
    .text-xs { font-size: 0.75rem; line-height: 1rem; }
    .text-sm { font-size: 0.875rem; line-height: 1.25rem; }
    .leading-relaxed { line-height: 1.625; }
    .tracking-wide { letter-spacing: 0.025em; }
    .tracking-wider { letter-spacing: 0.05em; }
    .truncate { overflow: hidden; text-overflow: ellipsis; white-space: nowrap; }

    /* Effects & Interaction */
    .overflow-hidden { overflow: hidden; }
    .select-none { user-select: none; -webkit-user-select: none; }
    .cursor-pointer { cursor: pointer; }
    .shadow-sm { box-shadow: 0 1px 2px 0 rgba(0, 0, 0, 0.25); }
    .shadow-lg { box-shadow: 0 10px 15px -3px rgba(0, 0, 0, 0.45), 0 4px 6px -4px rgba(0, 0, 0, 0.35); }
    .backdrop-blur-sm { backdrop-filter: blur(4px); -webkit-backdrop-filter: blur(4px); }
    .transition { transition-property: color, background-color, border-color, opacity, transform; transition-duration: 150ms; }
    .transition-transform { transition-property: transform; transition-duration: 150ms; }

    .hover\\:opacity-90:hover { opacity: 0.9; }
    .hover\\:bg-slate-700:hover { background-color: #334155; }
    .hover\\:bg-sky-500:hover { background-color: #0ea5e9; }
    .hover\\:bg-amber-500:hover { background-color: #f59e0b; }
    .active\\:scale-95:active { transform: scale(0.95); }

    @media (min-width: 640px) {
      .sm\\:p-5 { padding: 1.25rem; }
    }
    @media (min-width: 768px) {
      .md\\:grid-cols-2 { grid-template-columns: repeat(2, minmax(0, 1fr)); }
    }
  </style>`;

const desktopBridgeScript = `
  <script id="windows-desktop-bridge">
    (function () {
      'use strict';
      var lastFs = false;
      function syncNativeFullscreen() {
        var stage = document.getElementById('arcadeStage');
        var domFs = Boolean(
          document.fullscreenElement ||
          document.webkitFullscreenElement ||
          (stage && stage.classList && stage.classList.contains('pseudo-fullscreen'))
        );
        if (domFs !== lastFs) {
          lastFs = domFs;
          if (typeof window.__winSetFullscreen === 'function') {
            try { window.__winSetFullscreen(domFs); } catch (_) {}
          }
        }
      }
      document.addEventListener('fullscreenchange', syncNativeFullscreen);
      document.addEventListener('webkitfullscreenchange', syncNativeFullscreen);
      var stageEl = document.getElementById('arcadeStage');
      if (stageEl && typeof MutationObserver === 'function') {
        new MutationObserver(syncNativeFullscreen).observe(stageEl, { attributes: true, attributeFilter: ['class'] });
      }
      window.addEventListener('keydown', function (ev) {
        if (ev.key === 'F11') {
          ev.preventDefault();
          var btn = document.getElementById('btnFullscreen');
          if (btn) btn.click();
        }
      });
    })();
  </script>`;

const raw = fs.readFileSync(srcHtmlPath, 'utf8');
const cdnTag = '<script src="https://www.gstatic.com/antigravity/web/dev/tailwindcss.min.js"></script>';
if (!raw.includes(cdnTag)) {
  throw new Error('Expected Tailwind CDN script tag not found in source index.html');
}

let offlineHtml = raw.replace(cdnTag, offlineCss.trimStart());
offlineHtml = offlineHtml.replace('</body>', `${desktopBridgeScript.trimStart()}\n</body>`);

// Validate 100% offline: no external URLs remaining
const extUrls = offlineHtml.match(/https?:\/\/[^\s"'<>]+/g);
if (extUrls && extUrls.length > 0) {
  throw new Error(`External URLs remain in offline HTML: ${extUrls.join(', ')}`);
}

// Validate every utility class used in body markup is defined in style blocks
const styleSection = offlineHtml.slice(0, offlineHtml.indexOf('</head>'));
const bodyMarkup = offlineHtml.slice(offlineHtml.indexOf('<body'), offlineHtml.indexOf('<script>'));
const missingClasses = [];
for (const m of bodyMarkup.matchAll(/class="([^"]+)"/g)) {
  for (const tok of m[1].trim().split(/\s+/)) {
    const escapedTok = tok.replace(/[.*+?^${}()|[\]\\/:[\]]/g, '\\$&');
    // Verify literal class token appears in CSS selector
    if (!styleSection.includes(`.${tok}`) && !styleSection.includes(escapedTok)) {
      // Check unescaped special CSS characters variant
      const cssEscaped = tok.replace(/([[\]()/:.])/g, '\\$1');
      if (!styleSection.includes(`.${cssEscaped}`)) {
        missingClasses.push(tok);
      }
    }
  }
}
if (missingClasses.length > 0) {
  throw new Error(`Missing CSS definitions for classes: ${[...new Set(missingClasses)].join(', ')}`);
}

// Syntax-check all inline scripts
let scriptIdx = 0;
for (const m of offlineHtml.matchAll(/<script(?:\s+[^>]*)?>([\s\S]*?)<\/script>/gi)) {
  scriptIdx++;
  new vm.Script(m[1], { filename: `inline-script-${scriptIdx}.js` });
}

fs.mkdirSync(path.dirname(outHtmlPath), { recursive: true });
fs.writeFileSync(outHtmlPath, offlineHtml, 'utf8');
console.log(`Generated offline HTML (${offlineHtml.length} bytes, ${scriptIdx} inline scripts validated, 0 external URLs, 0 missing CSS classes).`);
