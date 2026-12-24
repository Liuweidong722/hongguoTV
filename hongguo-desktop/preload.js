const { contextBridge, ipcRenderer } = require('electron');

const arg = process.argv.find((item) => item.startsWith('--api-base=')) || '';
const apiBase = arg.slice('--api-base='.length) || 'http://127.0.0.1:0';

contextBridge.exposeInMainWorld('hongguo', {
  apiBase,
  platform: process.platform,
  openExternal: (url) => ipcRenderer.invoke('open-external', url),
  appInfo: () => ipcRenderer.invoke('app-info'),
  toggleFullscreen: () => ipcRenderer.send('toggle-fullscreen'),
});
