const { app, BrowserWindow, Tray, Menu, screen, nativeImage, ipcMain } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const readline = require('readline');
const { fetchLyrics } = require('./lyricsService');
const { loadSettings, saveSettings } = require('./settingsStore');

let overlayWindow = null;
let settingsWindow = null;
let tray = null;
let helperProcess = null;
let isQuitting = false;
let restartTimer = null;
let currentTrackKey = '';
let lyricsRequestId = 0;
let settings = null;

function createTrayIcon() {
  const pngBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAWElEQVQ4T2NkoBAwUqifYdQAhtEwCkbBKBgFo2DQAAMDA8M/BgYGhn900v8/DAwMjAz/GBgYGJBE/zMwMDAw0En/fwYGBgYGOrkA0QA08wYGBgYGOhkAAI+6Fw2f7W8TAAAAAElFTkSuQmCC';
  return nativeImage.createFromDataURL(`data:image/png;base64,${pngBase64}`);
}

function getTargetDisplay() {
  const displays = screen.getAllDisplays();
  if (settings && settings.displayId != null) {
    const match = displays.find((d) => d.id === settings.displayId);
    if (match) return match;
  }
  return screen.getPrimaryDisplay();
}

function positionOverlay() {
  if (!overlayWindow || overlayWindow.isDestroyed()) return;
  const display = getTargetDisplay();
  const { x, y, width, height } = display.workArea;
  const winWidth = Math.min(820, width - 40);
  const winHeight = 148;
  overlayWindow.setBounds({
    x: Math.round(x + (width - winWidth) / 2),
    y: Math.round(y + height - winHeight - 24),
    width: winWidth,
    height: winHeight
  });
}

function loadAppPage(win, hash = '') {
  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    win.loadURL(`${devUrl}${hash}`);
  } else {
    win.loadFile(path.join(__dirname, '..', 'dist', 'index.html'), {
      hash: hash ? hash.replace(/^#/, '') : undefined
    });
  }
}

function createOverlayWindow() {
  overlayWindow = new BrowserWindow({
    width: 820,
    height: 148,
    frame: false,
    transparent: true,
    alwaysOnTop: true,
    skipTaskbar: true,
    resizable: false,
    movable: false,
    focusable: false,
    hasShadow: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  positionOverlay();
  overlayWindow.setIgnoreMouseEvents(true);
  overlayWindow.setAlwaysOnTop(true, 'screen-saver');
  loadAppPage(overlayWindow);

  overlayWindow.webContents.on('did-finish-load', () => {
    overlayWindow.webContents.send('settings:changed', settings);
  });

  overlayWindow.on('closed', () => {
    overlayWindow = null;
  });
}

function openSettingsWindow() {
  if (settingsWindow && !settingsWindow.isDestroyed()) {
    settingsWindow.focus();
    return;
  }

  settingsWindow = new BrowserWindow({
    width: 380,
    height: 440,
    title: 'Lyrics Overlay Settings',
    resizable: false,
    minimizable: false,
    maximizable: false,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  settingsWindow.setMenuBarVisibility(false);
  loadAppPage(settingsWindow, '#settings');

  settingsWindow.on('closed', () => {
    settingsWindow = null;
  });
}

function createTray() {
  tray = new Tray(createTrayIcon());
  tray.setToolTip('Lyrics Overlay');
  updateTrayMenu();
}

function updateTrayMenu() {
  if (!tray) return;
  const visible = overlayWindow ? overlayWindow.isVisible() : false;

  const menu = Menu.buildFromTemplate([
    {
      label: visible ? 'Hide Overlay' : 'Show Overlay',
      click: () => {
        if (!overlayWindow) return;
        if (overlayWindow.isVisible()) {
          overlayWindow.hide();
        } else {
          overlayWindow.showInactive();
        }
        updateTrayMenu();
      }
    },
    {
      label: 'Settings',
      click: openSettingsWindow
    },
    { type: 'separator' },
    {
      label: 'Quit',
      click: () => {
        isQuitting = true;
        app.quit();
      }
    }
  ]);

  tray.setContextMenu(menu);
}

function registerIpc() {
  ipcMain.handle('settings:get', () => settings);

  ipcMain.handle('settings:save', (_event, partial) => {
    settings = saveSettings(app.getPath('userData'), partial);
    positionOverlay();
    if (overlayWindow && !overlayWindow.isDestroyed()) {
      overlayWindow.webContents.send('settings:changed', settings);
    }
    return settings;
  });

  ipcMain.handle('displays:get', () =>
    screen.getAllDisplays().map((d, index) => ({
      id: d.id,
      label: `Display ${index + 1} (${d.bounds.width}×${d.bounds.height})${
        d.id === screen.getPrimaryDisplay().id ? ' — Primary' : ''
      }`
    }))
  );
}

function getHelperCommand() {
  if (app.isPackaged) {
    return {
      cmd: path.join(process.resourcesPath, 'helper', 'LyricsHelper.exe'),
      args: []
    };
  }
  const projectPath = path.join(__dirname, '..', '..', 'helper', 'LyricsHelper.csproj');
  return {
    cmd: 'dotnet',
    args: ['run', '--no-build', '--project', projectPath]
  };
}

function startHelper() {
  if (isQuitting) return;

  const { cmd, args } = getHelperCommand();
  helperProcess = spawn(cmd, args, {
    stdio: ['ignore', 'pipe', 'pipe'],
    windowsHide: true
  });

  const rl = readline.createInterface({ input: helperProcess.stdout });
  rl.on('line', (line) => {
    const trimmed = line.trim();
    if (!trimmed) return;
    try {
      const data = JSON.parse(trimmed);
      if (overlayWindow && !overlayWindow.isDestroyed()) {
        overlayWindow.webContents.send('media:state', data);
      }
      handleTrackChange(data);
    } catch {
      // Ignore non-JSON startup lines from dotnet run.
    }
  });

  helperProcess.stderr.on('data', (chunk) => {
    console.error('[helper]', chunk.toString());
  });

  helperProcess.on('exit', () => {
    helperProcess = null;
    if (!isQuitting) {
      restartTimer = setTimeout(startHelper, 2000);
    }
  });
}

function sendLyricsState(payload) {
  if (overlayWindow && !overlayWindow.isDestroyed()) {
    overlayWindow.webContents.send('lyrics:state', payload);
  }
}

async function handleTrackChange(media) {
  if (!media || media.status === 'idle' || !media.title) {
    if (currentTrackKey !== '') {
      currentTrackKey = '';
      lyricsRequestId += 1;
      sendLyricsState({ status: 'idle' });
    }
    return;
  }

  const key = `${media.artist || ''}|${media.title || ''}|${media.album || ''}`;
  if (key === currentTrackKey) return;

  currentTrackKey = key;
  const reqId = ++lyricsRequestId;
  sendLyricsState({ status: 'loading', trackKey: key });

  const cacheDir = path.join(app.getPath('userData'), 'lyrics-cache');
  const result = await fetchLyrics(cacheDir, media);

  if (reqId !== lyricsRequestId) return;
  sendLyricsState({ ...result, trackKey: key });
}

function stopHelper() {
  if (restartTimer) {
    clearTimeout(restartTimer);
    restartTimer = null;
  }
  if (helperProcess) {
    helperProcess.kill();
    helperProcess = null;
  }
}

app.whenReady().then(() => {
  settings = loadSettings(app.getPath('userData'));
  registerIpc();
  createOverlayWindow();
  createTray();
  startHelper();
});

app.on('before-quit', () => {
  isQuitting = true;
  stopHelper();
});

app.on('window-all-closed', () => {
  if (isQuitting) {
    app.quit();
  }
});
