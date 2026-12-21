@echo off
title Sincronizacao Treininho - Google Drive Hub
pushd "%~dp0"

set "ORIG=C:\Projetos\Treininho"
set "DEST=G:\Meu Drive\Projetos-Pessoais\Treininho"

echo ======================================================================
echo SINCRONIZANDO TREININHO (NTFS LOCAL -^> GOOGLE DRIVE HUB)
echo Origem:  %ORIG%
echo Destino: %DEST%
echo ======================================================================
echo.

robocopy "%ORIG%" "%DEST%" /E /XO /NP /R:2 /W:2 /XD node_modules .next .next-dev .git coverage /XF .env .env.* *.log *.tmp

if %ERRORLEVEL% LSS 8 (
  echo.
  echo Dual-Sync Treininho concluido com sucesso! [Codigo robocopy: %ERRORLEVEL%]
  exit /b 0
) else (
  echo.
  echo [ERRO] Falha no Dual-Sync [Codigo robocopy: %ERRORLEVEL%]
  exit /b %ERRORLEVEL%
)
popd
