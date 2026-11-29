@echo off
chcp 65001 > nul
echo ========================================================
echo   Game Grid - Explicit CSV to MongoDB Migration
echo ========================================================

if not exist bin\com\gamegrid\database\CsvToMongoMigrator.class (
    echo [INFO] Binaries not found. Compiling first...
    call compile.bat
)

java -Dfile.encoding=UTF-8 -cp "bin;lib\*" com.gamegrid.database.CsvToMongoMigrator data
pause
