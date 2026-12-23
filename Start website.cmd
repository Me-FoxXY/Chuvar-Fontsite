@echo off
rem Shows the finished site on this computer. Close this window to stop it.
cd /d "%~dp0website"
where node >nul 2>nul || (echo Node.js is needed. Get it from https://nodejs.org and try again. & pause & exit /b 1)
if not exist node_modules call npm ci || (pause & exit /b 1)
call npm run build || (pause & exit /b 1)
call npx vite preview --open
pause
