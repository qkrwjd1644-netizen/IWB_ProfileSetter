const { app, BrowserWindow, ipcMain, dialog, shell, Menu } = require('electron');
const path = require('path');
const fs = require('fs');
const { buildForm } = require('./form');

const dataFile = () => path.join(app.getPath('userData'), 'leave-data.json');

function readData() {
  try { return JSON.parse(fs.readFileSync(dataFile(), 'utf8')); } catch (e) { return null; }
}
function writeData(data) {
  const file = dataFile();
  fs.mkdirSync(path.dirname(file), { recursive: true });
  const tmp = file + '.tmp';
  fs.writeFileSync(tmp, JSON.stringify(data, null, 1), 'utf8');
  fs.renameSync(tmp, file);
}

let win;
function createWindow() {
  win = new BrowserWindow({
    width: 1180, height: 860, minWidth: 420, minHeight: 500,
    title: '연차계산기',
    backgroundColor: '#f3f6f8',
    webPreferences: { preload: path.join(__dirname, 'preload.js'), contextIsolation: true, sandbox: true }
  });
  win.loadFile(path.join(__dirname, 'index.html'));
  win.webContents.setWindowOpenHandler(() => ({ action: 'deny' }));
}

Menu.setApplicationMenu(Menu.buildFromTemplate([
  { label: '파일', submenu: [
    { label: '데이터 폴더 열기', click: () => shell.openPath(app.getPath('userData')) },
    { type: 'separator' },
    { role: 'quit', label: '종료' }
  ] },
  { label: '보기', submenu: [
    { role: 'reload', label: '새로고침' },
    { role: 'zoomIn', label: '확대' }, { role: 'zoomOut', label: '축소' }, { role: 'resetZoom', label: '원래 크기' },
    { type: 'separator' },
    { role: 'toggleDevTools', label: '개발자 도구' }
  ] }
]));

ipcMain.handle('data:load', () => readData());
ipcMain.handle('data:save', (_e, data) => { writeData(data); return true; });

ipcMain.handle('form:create', async (_e, info) => {
  const buf = await buildForm(info);
  const first = (info.firstDate || info.applyDate || '').replace(/[^\d-]/g, '');
  const dir = info.lastDir && fs.existsSync(info.lastDir) ? info.lastDir : app.getPath('documents');
  const res = await dialog.showSaveDialog(win, {
    title: '휴무신청서 저장',
    defaultPath: path.join(dir, '휴무신청서_' + first + '.xlsx'),
    filters: [{ name: 'Excel 통합 문서', extensions: ['xlsx'] }]
  });
  if (res.canceled || !res.filePath) return { canceled: true };
  try {
    fs.writeFileSync(res.filePath, buf);
  } catch (e) {
    return { error: e.code === 'EBUSY' || e.code === 'EPERM'
      ? '파일이 다른 프로그램(엑셀 등)에서 열려 있어 저장하지 못했습니다. 닫고 다시 시도하세요.'
      : '저장하지 못했습니다: ' + e.message };
  }
  if (info.open !== false) shell.openPath(res.filePath);
  return { filePath: res.filePath, dir: path.dirname(res.filePath) };
});

app.whenReady().then(createWindow);
app.on('window-all-closed', () => app.quit());
