@echo off
cd /d C:\Users\dayou
set PYTHONUNBUFFERED=1
set PYTHONIOENCODING=utf-8
"C:\Users\dayou\AppData\Roaming\uv\tools\windows-mcp\Scripts\python.exe" "C:\Users\dayou\.windows-mcp\serve_tailscale.py" >> "C:\Users\dayou\logs\windows-mcp.log" 2>&1
