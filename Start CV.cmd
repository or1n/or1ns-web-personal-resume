@echo off
title Resume Builder
rem Resume Builder lives in the Personal suite (port 8780): open its page, then start the suite.
if /i not "%~1"=="/noopen" start "" http://localhost:8780/resume/
call "%~dp0..\..\personal\tray\Start Personal.cmd" /noopen
