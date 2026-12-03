@echo off
chcp 65001 >nul
cd /d "%~dp0"
echo Import des salles exportees par l editeur (dossier Telechargements)...
echo.
node outils/niveaux/importer.js %*
echo.
pause
