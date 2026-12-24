const { app, BrowserWindow, shell, dialog, Menu, ipcMain } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const fs = require('fs');
const http = require('http');
const net = require('net');

const SMOKE = process.argv.includes('--smoke-test');
const SHOT_ARG = process.argv.find((a) => a.startsWith('--screenshot='));
const SHOT_PATH = SHOT_ARG ? SHOT_ARG.slice('--screenshot='.length) : '';
let mainWindow = null;
let backend = null;
let apiBase = '';
let quitting = false;

function backendRoot() {
  return app.isPackaged ? path.join(process.resourcesPath, 'backend') : path.join(__dirname, 'backend');
}

function javaExe() {
  if (!app.isPackaged && process.env.HONGGO_JAVA) return process.env.HONGGO_JAVA;
  return path.join(backendRoot(), 'runtime', 'bin', 'java.exe');
}

function freePort() {
  return new Promise((resolve, reject) => {
    const srv = net.createServer();
    srv.once('error', reject);
    srv.listen(0, '127.0.0.1', () => {
      const { port } = srv.address();
      srv.close(() => resolve(port));
    });
  });
}

function checkHealth(port) {
  return new Promise((resolve) => {
    const req = http.get({ host: '127.0.0.1', port, path: '/api/health', timeout: 1500 }, (res) => {
      let body = '';
      res.on('data', (chunk) => { body += chunk; });
      res.on('end', () => {
        try { resolve(JSON.parse(body).ok === true); } catch (_) { resolve(false); }
      });
    });
    req.on('error', () => resolve(false));
    req.on('timeout', () => { req.destroy(); resolve(false); });
  });
}

async function waitHealth(port, timeoutMs) {
  const started = Date.now();
  while (Date.now() - started < timeoutMs) {
    if (await checkHealth(port)) return true;
    if (backend && backend.exitCode !== null) return false;
    await new Promise((r) => setTimeout(r, 250));
  }
  return false;
}

function startBackend(port) {
  const dataDir = path.join(app.getPath('userData'), 'data');
  const logDir = path.join(app.getPath('userData'), 'logs');
  fs.mkdirSync(dataDir, { recursive: true });
  fs.mkdirSync(logDir, { recursive: true });
  const logFile = path.join(logDir, 'backend.log');
  const out = fs.openSync(logFile, 'a');
  fs.writeSync(out, `\n[${new Date().toISOString()}] starting backend on port ${port}\n`);
  const args = [
    '-Dfile.encoding=UTF-8', '-Dstdout.encoding=UTF-8', '-Dstderr.encoding=UTF-8',
    '-Xmx512m',
    '-cp', path.join(backendRoot(), 'lib', '*'),
    'com.hongguotv.desktop.MainKt',
    '--port', String(port),
    '--data-dir', dataDir,
  ];
  backend = spawn(javaExe(), args, { cwd: backendRoot(), windowsHide: true, stdio: ['ignore', out, out] });
  backend.on('error', (err) => {
    try { fs.appendFileSync(logFile, `[spawn error] ${err.message}\n`); } catch (_) {}
  });
  backend.on('exit', (code, signal) => {
    try { fs.appendFileSync(logFile, `[backend exit] code=${code} signal=${signal}\n`); } catch (_) {}
    if (!quitting && !SMOKE && mainWindow && !mainWindow.isDestroyed()) {
      dialog.showErrorBox('红果TV 后台服务已退出', `后台服务意外退出（code=${code}）。\n日志：${logFile}`);
    }
  });
  return logFile;
}

function stopBackend() {
  if (backend && backend.exitCode === null) {
    try { backend.kill(); } catch (_) {}
  }
}

function createWindow() {
  mainWindow = new BrowserWindow({
    width: 1440,
    height: 900,
    minWidth: 1080,
    minHeight: 680,
    backgroundColor: '#0a0c11',
    title: '红果TV · 电脑版',
    show: false,
    autoHideMenuBar: true,
    icon: path.join(__dirname, 'build', 'icon.png'),
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false,
      spellcheck: false,
      backgroundThrottling: false,
      additionalArguments: [`--api-base=${apiBase}`],
    },
  });
  mainWindow.setMenuBarVisibility(false);
  mainWindow.loadFile(path.join(__dirname, 'renderer', 'index.html'));
  mainWindow.once('ready-to-show', () => {
    if (!SMOKE || SHOT_PATH) mainWindow.show();
  });
  mainWindow.on('closed', () => { mainWindow = null; });
  mainWindow.webContents.setWindowOpenHandler(({ url }) => {
    if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    return { action: 'deny' };
  });
  mainWindow.webContents.on('will-navigate', (event, url) => {
    if (!url.startsWith('file://')) {
      event.preventDefault();
      if (/^https?:\/\//i.test(url)) shell.openExternal(url);
    }
  });

  if (SMOKE) {
    mainWindow.webContents.on('console-message', (e, level, message) => {
      const lv = e && e.level !== undefined ? e.level : level;
      const msg = e && e.message !== undefined ? e.message : message;
      if (lv === 'error' || lv === 3 || lv === 2) console.log('RENDERER_CONSOLE ' + msg);
    });
    mainWindow.webContents.once('did-finish-load', async () => {
      try {
        await new Promise((r) => setTimeout(r, 8000));
        const res = await mainWindow.webContents.executeJavaScript(`(async () => {
          const base = window.hongguo.apiBase;
          const health = await fetch(base + '/api/health').then(r => r.json());
          const home = await fetch(base + '/api/home?type=short&page=1').then(r => r.json());
          return {
            health: health.ok,
            apiItems: (home.items || []).length,
            apiError: home.error || null,
            cards: document.querySelectorAll('.card').length,
            nav: document.querySelectorAll('.nav-item').length,
            title: document.title,
            hero: !!document.querySelector('.hero'),
            pageHead: !!document.querySelector('.page-head'),
            scrollTop: document.querySelector('#content').scrollTop,
            heroHeight: document.querySelector('.hero') ? document.querySelector('.hero').getBoundingClientRect().height : 0
          };
        })()`);
        console.log('SMOKE_RESULT ' + JSON.stringify(res));
        const argPath = (name) => {
          const a = process.argv.find((x) => x.startsWith(`--${name}=`));
          return a ? a.slice(name.length + 3) : '';
        };
        const shot = async (file) => {
          const img = await mainWindow.webContents.capturePage();
          const jpeg = /\.jpe?g$/i.test(file);
          fs.writeFileSync(file, jpeg ? img.toJPEG(84) : img.toPNG());
          console.log('SMOKE_SHOT ' + file);
        };
        const detailShot = argPath('shot-detail');
        const playerShot = argPath('shot-player');
        if (SHOT_PATH) await shot(SHOT_PATH);
        if (process.argv.includes('--smoke-pages')) {
          const pages = await mainWindow.webContents.executeJavaScript(`(async () => {
            const sleep = (ms) => new Promise((r) => setTimeout(r, ms));
            const out = {};
            const visit = async (key, wait) => {
              const b = document.querySelector('[data-nav="' + key + '"]');
              if (!b) { out[key] = 'nav-missing'; return; }
              b.click();
              await sleep(wait);
              out[key] = {
                cards: document.querySelectorAll('#content .card').length,
                state: (document.querySelector('#content .state-title') || {}).textContent || '',
                title: (document.querySelector('#topbar-title') || {}).textContent || ''
              };
            };
            await visit('real', 5000);
            await visit('comic', 5000);
            await visit('ai', 5000);
            await visit('rank', 5000);
            const input = document.querySelector('#global-search-input');
            input.value = '总裁';
            document.querySelector('#global-search').dispatchEvent(new Event('submit', { cancelable: true, bubbles: true }));
            await sleep(7000);
            out.search = {
              cards: document.querySelectorAll('#content .card').length,
              state: (document.querySelector('#content .state-title') || {}).textContent || '',
              first: (document.querySelector('#content .card .card-title') || {}).textContent || ''
            };
            await visit('library', 2500);
            await visit('home', 4500);
            return out;
          })()`);
          console.log('SMOKE_PAGES ' + JSON.stringify(pages));
        }
        if (detailShot || playerShot) {
          await mainWindow.webContents.executeJavaScript(`document.querySelector('#content .card').click()`);
          await new Promise((r) => setTimeout(r, 7000));
          if (detailShot) await shot(detailShot);
          if (playerShot) {
            const r = await mainWindow.webContents.executeJavaScript(`(async () => {
              const b = document.querySelector('#btn-play');
              if (!b) return { clicked: false };
              b.click();
              await new Promise((r) => setTimeout(r, 5000));
              const rect = (sel) => { const e = document.querySelector(sel); if (!e) return null; const r = e.getBoundingClientRect(); return [Math.round(r.left), Math.round(r.top), Math.round(r.width), Math.round(r.height)]; };
              return {
                clicked: true,
                playerOpen: !document.querySelector('#player').classList.contains('hidden'),
                error: (document.querySelector('#p-error-text') || {}).textContent || '',
                errorShown: !document.querySelector('#p-error').classList.contains('hidden'),
                episode: (document.querySelector('#p-ep') || {}).textContent || '',
                win: [window.innerWidth, window.innerHeight],
                dpr: window.devicePixelRatio,
                scrollX: window.scrollX,
                bodyW: document.body.scrollWidth,
                docW: document.documentElement.scrollWidth,
                player: rect('#player'),
                drawer: rect('#p-drawer'),
                drawerClass: document.querySelector('#p-drawer').className,
                video: rect('#video'),
                videoStyle: (() => { const cs = getComputedStyle(document.querySelector('#video')); return { pos: cs.position, left: cs.left, ml: cs.marginLeft, w: cs.width, transform: cs.transform, zoom: cs.zoom }; })(),
                drawerStyle: (() => { const cs = getComputedStyle(document.querySelector('#p-drawer')); return { transform: cs.transform, right: cs.right, pos: cs.position }; })(),
                zoom: window.visualViewport ? [window.visualViewport.width, window.visualViewport.height, window.visualViewport.scale] : null,
                webFrameZoom: (window.require ? 'n/a' : 'n/a')
              };
            })()`);
            console.log('SMOKE_PLAYER ' + JSON.stringify(r));
            await shot(playerShot);
          }
        }
      } catch (e) {
        console.log('SMOKE_ERROR ' + ((e && e.stack) || e));
      }
      quitting = true;
      app.quit();
    });
  }
}

ipcMain.handle('open-external', (_event, url) => {
  if (typeof url === 'string' && /^https?:\/\//i.test(url)) shell.openExternal(url);
});

ipcMain.handle('app-info', () => ({
  version: app.getVersion(),
  electron: process.versions.electron,
  chrome: process.versions.chrome,
  platform: process.platform,
}));

ipcMain.on('toggle-fullscreen', () => {
  if (mainWindow) mainWindow.setFullScreen(!mainWindow.isFullScreen());
});

const gotLock = app.requestSingleInstanceLock();
if (!gotLock) {
  app.quit();
} else {
  app.on('second-instance', () => {
    if (mainWindow) {
      if (mainWindow.isMinimized()) mainWindow.restore();
      mainWindow.focus();
    }
  });

  app.whenReady().then(async () => {
    Menu.setApplicationMenu(null);
    try {
      const port = await freePort();
      apiBase = `http://127.0.0.1:${port}`;
      const logFile = startBackend(port);
      const ready = await waitHealth(port, 30000);
      if (!ready) {
        if (!SMOKE) {
          dialog.showErrorBox('红果TV 启动失败', `后台服务未能在 30 秒内就绪。\n请查看日志：${logFile}`);
        } else {
          console.log('SMOKE_ERROR backend not ready');
        }
        quitting = true;
        app.quit();
        return;
      }
      createWindow();
    } catch (e) {
      if (!SMOKE) dialog.showErrorBox('红果TV 启动失败', String((e && e.message) || e));
      quitting = true;
      app.quit();
    }
  });

  app.on('before-quit', () => {
    quitting = true;
    stopBackend();
  });
  app.on('window-all-closed', () => {
    quitting = true;
    stopBackend();
    app.quit();
  });
}
