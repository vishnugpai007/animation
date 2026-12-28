const { contextBridge, ipcRenderer } = require('electron');

contextBridge.exposeInMainWorld('lyricsAPI', {
  onMediaState: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('media:state', listener);
    return () => ipcRenderer.removeListener('media:state', listener);
  },
  onLyricsState: (callback) => {
    const listener = (_event, state) => callback(state);
    ipcRenderer.on('lyrics:state', listener);
    return () => ipcRenderer.removeListener('lyrics:state', listener);
  },
  onSettingsChanged: (callback) => {
    const listener = (_event, next) => callback(next);
    ipcRenderer.on('settings:changed', listener);
    return () => ipcRenderer.removeListener('settings:changed', listener);
  },
  getSettings: () => ipcRenderer.invoke('settings:get'),
  saveSettings: (partial) => ipcRenderer.invoke('settings:save', partial),
  getDisplays: () => ipcRenderer.invoke('displays:get')
});
