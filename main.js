const { app, BrowserWindow, dialog, ipcMain } = require('electron');
const path = require('path');
const fs = require('fs');

function createWindow () {
  const win = new BrowserWindow({
    width: 800,
    height: 700,
    webPreferences: {
      preload: path.join(__dirname, 'preload.js'),
      contextIsolation: true,
      nodeIntegration: false
    }
  });

  win.loadFile('index.html');
}

app.whenReady().then(() => {
  createWindow();

  app.on('activate', function () {
    if (BrowserWindow.getAllWindows().length === 0) createWindow();
  });
});

app.on('window-all-closed', function () {
  if (process.platform !== 'darwin') app.quit();
});

// IPC 핸들러: 렌더러에서 HTML 생성 요청
ipcMain.handle('generate-ebook', async (event, data) => {
  // data: {title, company, content, imagePath}
  // e.g. 파일 대화상자로 저장 위치 지정
  const { filePath } = await dialog.showSaveDialog({
    title: '전자책 HTML 파일 저장',
    defaultPath: `${data.title}.html`,
    filters: [
      { name: 'HTML 파일', extensions: ['html'] }
    ]
  });
  if (!filePath) {
    return { success: false, message: '저장 위치를 선택하지 않음' };
  }

  // ebook.html 템플릿 불러오기
  const templatePath = path.join(__dirname, 'renderer', 'ebook.html');
  let htmlTemplate = fs.readFileSync(templatePath, 'utf8');

  // 내용 치환
  htmlTemplate = htmlTemplate
    .replace('{{TITLE}}', data.title)
    .replace('{{COMPANY}}', data.company)
    .replace('{{CONTENT}}', data.content.replace(/\n/g, '<br>'))
    .replace('{{IMAGE}}', data.imagePath ? `file://${data.imagePath}` : '');

  // 파일 쓰기
  fs.writeFileSync(filePath, htmlTemplate, 'utf8');

  return { success: true, message: '생성 완료', path: filePath };
});
