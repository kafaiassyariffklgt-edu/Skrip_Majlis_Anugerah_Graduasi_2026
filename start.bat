@echo off
chcp 65001 >nul
cd /d "%~dp0"

where python >nul 2>nul
if errorlevel 1 goto try_py
python serve.py %*
goto end

:try_py
where py >nul 2>nul
if errorlevel 1 goto no_python
py -3 serve.py %*
goto end

:no_python
echo Python 3 tidak dijumpai. Pasang Python, kemudian jalankan semula fail ini.
pause
exit /b 1

:end
if errorlevel 1 pause
