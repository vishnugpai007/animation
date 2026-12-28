const fs = require('fs');
const path = require('path');

const DEFAULT_SETTINGS = {
  style: 'minimal',
  fontSize: 26,
  color: '#ffffff',
  displayId: null,
  offsetSec: 0
};

function getSettingsPath(userDataDir) {
  return path.join(userDataDir, 'settings.json');
}

function loadSettings(userDataDir) {
  try {
    const file = getSettingsPath(userDataDir);
    if (!fs.existsSync(file)) return { ...DEFAULT_SETTINGS };
    const parsed = JSON.parse(fs.readFileSync(file, 'utf8'));
    return { ...DEFAULT_SETTINGS, ...parsed };
  } catch {
    return { ...DEFAULT_SETTINGS };
  }
}

function saveSettings(userDataDir, partial) {
  const next = { ...loadSettings(userDataDir), ...partial };
  fs.mkdirSync(userDataDir, { recursive: true });
  fs.writeFileSync(getSettingsPath(userDataDir), JSON.stringify(next, null, 2), 'utf8');
  return next;
}

module.exports = { DEFAULT_SETTINGS, loadSettings, saveSettings };
