@echo off
chcp 65001 >nul
cd /d "%~dp0"
where node >nul 2>nul
if errorlevel 1 (
  echo Node.js не установлен. Скачайте версию LTS с https://nodejs.org, установите и запустите этот файл снова.
  pause
  exit /b
)
if not exist node_modules (
  echo Установка пакетов, подождите 1-2 минуты...
  call npm install
)
start "" cmd /c "timeout /t 3 >nul & start http://localhost:3000"
echo Сервер запускается. Это окно НЕ закрывайте, пока работаете с сайтом.
node server.js
echo.
echo Сервер остановился. Текст ошибки виден выше.
pause
