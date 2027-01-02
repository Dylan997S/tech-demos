# 5090 Computer Use

在 Windows RTX 5090（DESKTOP-P8FVV7J）上运行两套 MCP 服务，并通过 Tailscale Serve 以仅 tailnet 可见的 HTTPS 暴露给远程客户端。

## 架构

```
远程 MCP 客户端
  │  Tailscale（仅 tailnet）
  ▼
https://home-server-windows5090.tail47a647.ts.net:8931/mcp  →  127.0.0.1:8931  Playwright MCP
https://home-server-windows5090.tail47a647.ts.net:8932/mcp  →  127.0.0.1:8932  Windows-MCP
```

| 服务 | 作用 | 本机监听 | Tailscale HTTPS |
| --- | --- | --- | --- |
| Playwright MCP `@playwright/mcp` 0.0.88 | 按页面元素操作 Chrome | `127.0.0.1:8931` | `:8931` |
| Windows-MCP `windows-mcp` 0.8.5 | 截屏、UI Automation、键鼠和桌面软件 | `127.0.0.1:8932` | `:8932` |

两个服务都只绑定回环地址。对外入口由 Tailscale Serve 终止 TLS，并且标记为 tailnet only。

原有 Serve 路由保持不动：

- `https://home-server-windows5090.tail47a647.ts.net` → `http://127.0.0.1:3773`
- `https://home-server-windows5090.tail47a647.ts.net:4433` → `http://127.0.0.1:3773`

## 安装

在 5090 的 PowerShell 中：

```powershell
npm install -g @playwright/mcp@latest
uv tool install windows-mcp
```

把本目录文件放到：

| 仓库文件 | 本机位置 |
| --- | --- |
| `serve_tailscale.py` | `C:\Users\dayou\.windows-mcp\serve_tailscale.py` |
| `config.toml.example` | 复制为 `C:\Users\dayou\.windows-mcp\config.toml`，并填入自己的密钥 |
| `start-playwright-mcp.cmd` | `C:\Users\dayou\logs\start-playwright-mcp.cmd` |
| `start-windows-mcp.cmd` | `C:\Users\dayou\logs\start-windows-mcp.cmd` |

生成密钥（不要把输出提交到仓库）：

```powershell
$bytes = New-Object byte[] 32
$rng = [Security.Cryptography.RandomNumberGenerator]::Create()
$rng.GetBytes($bytes)
([BitConverter]::ToString($bytes)).Replace('-','').ToLowerInvariant()
```

`config.toml` 只保存在本机。建议限制为当前用户、Administrators 和 SYSTEM 可读写。

## 启动

```powershell
New-Item -ItemType Directory -Force -Path C:\Users\dayou\logs | Out-Null
Start-Process -FilePath C:\Users\dayou\logs\start-playwright-mcp.cmd -WindowStyle Hidden
Start-Process -FilePath C:\Users\dayou\logs\start-windows-mcp.cmd -WindowStyle Hidden
```

日志：

- `C:\Users\dayou\logs\playwright-mcp.log`
- `C:\Users\dayou\logs\windows-mcp.log`

当前启动方式不会在重启或注销后自动拉起。Windows-MCP 操作桌面时，会话需要保持解锁。

## Tailscale Serve

只新增 8931 和 8932，不要重置已有的 443 / 4433：

```powershell
tailscale serve --bg --https=8931 http://127.0.0.1:8931
tailscale serve --bg --https=8932 http://127.0.0.1:8932
tailscale serve status
```

关闭这两个入口（不影响 443 / 4433）：

```powershell
tailscale serve --https=8931 off
tailscale serve --https=8932 off
```

## Host 检查

Tailscale Serve 会把客户端的 Host 原样转给后端。

Playwright MCP 用 `--allowed-hosts` 精确匹配 Host。显式指定后会替换默认值，所以脚本同时列出回环地址和 Tailscale 域名。若改用其他 HTTPS 端口，需要把对应的 `域名:端口` 加进去。

Windows-MCP 0.8.5 绑定回环地址时有两层 Host 检查：

- FastMCP 的 Host/Origin guard，可用环境变量 `FASTMCP_HTTP_ALLOWED_HOSTS` 增加主机名。
- Starlette `TrustedHostMiddleware`，默认只允许 `localhost`、`127.0.0.1`、`[::1]`，配置文件没有对应选项。

`serve_tailscale.py` 在导入服务前设置 `FASTMCP_HTTP_ALLOWED_HOSTS`，并在进程内扩展 Starlette 的 `allowed_hosts`。只放行回环地址和 `home-server-windows5090.tail47a647.ts.net`。不修改已安装的 site-packages，也不关闭 Bearer 认证。

未列入的 Host 会被拒绝（FastMCP 返回 421）。

## MCP 客户端配置示例

把 `<YOUR_256_BIT_AUTH_KEY>` 换成自己的密钥。不要把真实密钥写进仓库。

```json
{
  "mcpServers": {
    "playwright-5090": {
      "url": "https://home-server-windows5090.tail47a647.ts.net:8931/mcp"
    },
    "windows-5090": {
      "url": "https://home-server-windows5090.tail47a647.ts.net:8932/mcp",
      "headers": {
        "Authorization": "Bearer <YOUR_256_BIT_AUTH_KEY>"
      }
    }
  }
}
```

Windows-MCP 要求请求头 `Authorization: Bearer <auth_key>`。缺少或错误的密钥返回 401。

两个服务都使用有状态的 Streamable HTTP。代理需要透传 `Mcp-Session-Id` 和 `Authorization`。

## 安全边界

- 服务只监听 `127.0.0.1`。Tailscale Serve 的入口是 tailnet only，不是公网 Funnel。
- Windows-MCP 的密钥保存在 `C:\Users\dayou\.windows-mcp\config.toml`，不进入本仓库。
- Playwright MCP 本身没有认证。能访问 tailnet 上 `8931` 的设备都可以控制它启动的 Chrome。访问范围依赖 tailnet 权限。
- Windows-MCP 默认启用全部工具，包括 PowerShell 和 Registry。持有密钥的客户端可以执行这些操作。
- Host 白名单只防止未预期的 Host，不能代替认证和 tailnet 访问控制。
