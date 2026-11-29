@echo off
chcp 65001 > nul
echo ========================================================
echo   Compiling Game Grid (Java OOPS + MongoDB Project)
echo ========================================================

if not exist bin mkdir bin

if not exist lib\mongodb-driver-sync-5.2.1.jar (
    echo [INFO] MongoDB Java driver JARs not found in lib\. Downloading via Maven...
    call mvn dependency:copy-dependencies -DoutputDirectory=lib -q
)

javac -encoding UTF-8 -d bin -cp "src;lib\*" src\com\gamegrid\util\*.java src\com\gamegrid\exception\*.java src\com\gamegrid\model\*.java src\com\gamegrid\payment\*.java src\com\gamegrid\database\*.java src\com\gamegrid\repository\*.java src\com\gamegrid\service\*.java src\com\gamegrid\ui\*.java src\com\gamegrid\web\*.java src\com\gamegrid\Main.java

if %ERRORLEVEL% EQU 0 (
    echo [SUCCESS] Compilation successful! Class files generated in 'bin/'.
) else (
    echo [ERROR] Compilation failed. Please inspect errors above.
)
pause
