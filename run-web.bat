@echo off
chcp 65001 > nul
echo ========================================================
echo   Launching Game Grid Web Storefront (MongoDB)
echo ========================================================

if not exist bin\com\gamegrid\web\GameGridWebServer.class (
    echo [INFO] Binaries not found. Compiling first...
    call compile.bat
)

java -Dfile.encoding=UTF-8 -cp "bin;lib\*" com.gamegrid.web.GameGridWebServer
pause
