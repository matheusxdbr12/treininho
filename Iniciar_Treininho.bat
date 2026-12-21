@echo off
title Treininho - Servidor Local
pushd "C:\Projetos\Treininho"
start "" "http://localhost:3000"
npm.cmd run dev
popd
