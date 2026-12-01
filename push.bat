@echo off
chcp 65001 >nul
setlocal EnableExtensions
cd /d "%~dp0"

where node >nul 2>nul || (
  echo Node.js tidak dijumpai. Pasang dari https://nodejs.org
  pause
  exit /b 1
)

rem Git mungkin baru dipasang; PATH terminal lama belum dikemas kini.
where git >nul 2>nul
if errorlevel 1 (
  if exist "%ProgramFiles%\Git\cmd\git.exe" set "PATH=%ProgramFiles%\Git\cmd;%PATH%"
  if exist "%ProgramFiles(x86)%\Git\cmd\git.exe" set "PATH=%ProgramFiles(x86)%\Git\cmd;%PATH%"
  if exist "%LOCALAPPDATA%\Programs\Git\cmd\git.exe" set "PATH=%LOCALAPPDATA%\Programs\Git\cmd;%PATH%"
)

where git >nul 2>nul || (
  echo Git tidak dijumpai.
  echo Pasang dengan: winget install --id Git.Git -e
  echo Atau muat turun dari https://git-scm.com
  pause
  exit /b 1
)

node push.js %*
set "EXITCODE=%ERRORLEVEL%"
echo.
pause
exit /b %EXITCODE%
