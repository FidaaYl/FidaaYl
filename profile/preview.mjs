import http from 'node:http';
import fs from 'node:fs/promises';
import path from 'node:path';
import { fileURLToPath } from 'node:url';

const __dirname = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(__dirname, '..');
const PORT = Number(process.env.PORT || 4173);

function renderStackHtml(mode) {
  const bg = mode === 'dark' ? '#0d1117' : '#ffffff';
  const border = mode === 'dark' ? '#30363d' : '#d0d7de';
  const text = mode === 'dark' ? '#e6edf3' : '#1f2328';
  const img = (name, w = '100%') =>
    `<img src="/profile/cards/${name}-${mode}.svg" alt="${name}" style="width:${w};height:auto;display:block;border-radius:12px;" />`;

  return `
  <section class="pane" style="background:${bg};border:1px solid ${border};color:${text};">
    <div class="pane-head" style="border-bottom:1px solid ${border};">
      <span>FidaaYl / README.md — <strong>${mode.toUpperCase()} MODE</strong></span>
      <span style="opacity:.65;font-size:12px;">GitHub README width (896px)</span>
    </div>
    <div class="readme">
      <div class="row">${img('header', '100%')}</div>
      <div class="row">${img('about', '100%')}</div>
      <div class="row">${img('stack', '100%')}</div>
      <div class="row pair">${img('stats', '49%')}${img('languages', '49%')}</div>
      <div class="row">${img('streak', '100%')}</div>
      <div class="row">${img('projects-header', '100%')}</div>
      <div class="row pair">${img('project-1', '49%')}${img('project-2', '49%')}</div>
      <div class="row pair">${img('project-3', '49%')}${img('project-4', '49%')}</div>
      <div class="row quad">${img('link-1', '23.8%')}${img('link-2', '23.8%')}${img('link-3', '23.8%')}${img('link-4', '23.8%')}</div>
      <div class="row">${img('footer', '100%')}</div>
    </div>
  </section>`;
}

const HTML = `<!doctype html>
<html lang="en">
<head>
  <meta charset="utf-8" />
  <meta name="viewport" content="width=device-width,initial-scale=1" />
  <title>FidaaYl — GitHub Profile Cards Preview</title>
  <style>
    * { box-sizing: border-box; }
    body {
      margin: 0;
      font-family: ui-monospace, SFMono-Regular, Menlo, monospace;
      background: #09060e;
      color: #f5f0ff;
      padding: 24px;
    }
    .toolbar {
      max-width: 920px;
      margin: 0 auto 20px;
      display: flex;
      align-items: center;
      justify-content: space-between;
      gap: 12px;
      flex-wrap: wrap;
    }
    .btns { display: flex; gap: 8px; }
    button {
      font-family: inherit;
      font-size: 13px;
      font-weight: 700;
      padding: 8px 14px;
      border-radius: 8px;
      border: 1px solid #281d3d;
      background: #140d21;
      color: #f5f0ff;
      cursor: pointer;
    }
    button.active {
      background: #7c3aed;
      border-color: #9333ea;
    }
    .wrap {
      display: flex;
      flex-direction: column;
      gap: 28px;
      align-items: center;
    }
    .pane {
      width: 100%;
      max-width: 928px;
      border-radius: 12px;
      overflow: hidden;
    }
    .pane-head {
      padding: 12px 16px;
      display: flex;
      justify-content: space-between;
      align-items: center;
      font-size: 13px;
    }
    .readme {
      max-width: 896px;
      margin: 0 auto;
      padding: 24px 16px;
      display: flex;
      flex-direction: column;
      gap: 12px;
    }
    .row { width: 100%; }
    .pair, .quad {
      display: flex;
      justify-content: space-between;
      align-items: center;
      gap: 1.5%;
    }
    .hidden { display: none; }
  </style>
</head>
<body>
  <div class="toolbar">
    <strong>FidaaYl Profile Preview</strong>
    <div class="btns">
      <button id="btn-both" class="active" onclick="setView('both')">Dark + Light</button>
      <button id="btn-dark" onclick="setView('dark')">Dark Only</button>
      <button id="btn-light" onclick="setView('light')">Light Only</button>
    </div>
  </div>
  <div class="wrap">
    <div id="view-dark" style="width:100%;display:flex;justify-content:center;">${renderStackHtml('dark')}</div>
    <div id="view-light" style="width:100%;display:flex;justify-content:center;">${renderStackHtml('light')}</div>
  </div>
  <script>
    function setView(mode) {
      document.getElementById('view-dark').classList.toggle('hidden', mode === 'light');
      document.getElementById('view-light').classList.toggle('hidden', mode === 'dark');
      for (const id of ['both', 'dark', 'light']) {
        document.getElementById('btn-' + id).classList.toggle('active', id === mode);
      }
    }
  </script>
</body>
</html>`;

const server = http.createServer(async (req, res) => {
  const urlPath = (req.url || '/').split('?')[0];
  if (urlPath === '/' || urlPath === '/index.html') {
    res.writeHead(200, { 'Content-Type': 'text/html; charset=utf-8' });
    res.end(HTML);
    return;
  }
  if (urlPath.startsWith('/profile/cards/') && urlPath.endsWith('.svg')) {
    const safeName = path.basename(urlPath);
    const filePath = path.join(ROOT, 'profile', 'cards', safeName);
    try {
      const svg = await fs.readFile(filePath);
      res.writeHead(200, {
        'Content-Type': 'image/svg+xml; charset=utf-8',
        'Cache-Control': 'no-store',
      });
      res.end(svg);
      return;
    } catch {
      res.writeHead(404);
      res.end('Not found');
      return;
    }
  }
  res.writeHead(404);
  res.end('Not found');
});

server.listen(PORT, '127.0.0.1', () => {
  console.log(`Preview running at http://localhost:${PORT}`);
});
