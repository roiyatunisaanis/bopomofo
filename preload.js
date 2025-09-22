// preload.js
const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('electronAPI', {
    getWords: () => ipcRenderer.invoke('get-words'),
    mediaMap: () => ipcRenderer.invoke('sound-map')
});