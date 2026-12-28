const { app, BrowserWindow, Tray, Menu, screen, nativeImage } = require('electron');
const { spawn } = require('child_process');
const path = require('path');
const readline = require('readline');
const { fetchLyrics } = require('./lyricsService');

let overlayWindow = null;
let tray = null;
let helperProcess = null;
let isQuitting = false;
let restartTimer = null;
let currentTrackKey = '';
let lyricsRequestId = 0;

function createTrayIcon() {
  // Simple 16x16 white rounded dot icon as a base64 PNG so no external file is needed yet.
  const pngBase64 =
    'iVBORw0KGgoAAAANSUhEUgAAABAAAAAQCAYAAAAf8/9hAAAAWElEQVQ4T2NkoBAwUqifYdQAhtEwCkbBKBgFo2DQAAMDA8M/BgYGhn900v8/DAwMjAz/GBgYGJBE/zMwMDAw0En/fwYGBgYGOrkA0QA08wYGBgYGOhkAAI+6Fw2f7W8TAAAAAElFTkSuQmCC';
  return nativeImage.createFromDataURL(`data:image/png;base64,${pngBase64}`);
}

function createOverlayWindow() {
  const display = screen.getPrimaryDisplay();
  const { x, y, width, height } = display.workArea;
  const winWidth = Math.min(820, width - 40);
  const winHeight = 140;

  overlayWindow = new BrowserWindow({
    width: winWidth,
    height: winHeight,
    x: Math.round(x + (width - winWidth) / 2),
    y: Math.round(y + height - winHeight - 24),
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

  overlayWindow.setIgnoreMouseEvents(true);
  overlayWindow.setAlwaysOnTop(true, 'screen-saver');

  const devUrl = process.env.VITE_DEV_SERVER_URL;
  if (devUrl) {
    overlayWindow.loadURL(devUrl);
  } else {
    overlayWindow.loadFile(path.join(__dirname, '..', 'dist', 'index.html'));
  }

  overlayWindow.on('closed', () => {
    overlayWindow = null;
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
      enabled: false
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

function getHelperCommand() {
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

  // Ignore late responses for a previous song.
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
