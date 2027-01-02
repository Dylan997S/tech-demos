@echo off
cd /d C:\Users\dayou
"C:\Program Files\nodejs\node.exe" "C:\Users\dayou\AppData\Roaming\npm\node_modules\@playwright\mcp\cli.js" --port 8931 --host 127.0.0.1 --browser chrome --allowed-hosts 127.0.0.1:8931,localhost:8931,[::1]:8931,127.0.0.1,localhost,home-server-windows5090.tail47a647.ts.net,home-server-windows5090.tail47a647.ts.net:8931,home-server-windows5090.tail47a647.ts.net:8443 --shared-browser-context >> "C:\Users\dayou\logs\playwright-mcp.log" 2>&1
