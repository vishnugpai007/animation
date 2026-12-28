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
  }
});
