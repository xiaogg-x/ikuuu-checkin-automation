# Requirements

[中文](#中文要求) | [English](#english-requirements)

## 中文要求

### 运行环境

- Node.js `>=20`
- npm
- Microsoft Edge 或 Google Chrome
- 可访问 `https://ikuuu.win/user` 的网络环境

### 本地敏感配置

这些文件只应保存在本地，不应提交到仓库：

- `.env`
- `.auth/ikuuu-cookies.json`

### 邮箱要求

默认示例使用 163 SMTP：

```text
SMTP_HOST=smtp.163.com
SMTP_PORT=465
SMTP_SECURE=true
```

163 邮箱需要开启 SMTP/IMAP 服务，并生成客户端授权码。`SMTP_PASS` 应填写客户端授权码，不是网页登录密码。

### Cookie 要求

脚本需要已经登录 iKuuu 的 Cookie。推荐使用 Cookie-Editor 等浏览器扩展，只导出 `ikuuu.win` 的 Cookie，并保存为：

```text
.auth/ikuuu-cookies.json
```

Cookie 可能过期。如果脚本提示登录状态失效，需要重新导出 Cookie。

## English Requirements

### Runtime

- Node.js `>=20`
- npm
- Microsoft Edge or Google Chrome
- Network access to `https://ikuuu.win/user`

### Local Sensitive Configuration

These files should stay local and must not be committed:

- `.env`
- `.auth/ikuuu-cookies.json`

### Email Requirements

The default example uses 163 SMTP:

```text
SMTP_HOST=smtp.163.com
SMTP_PORT=465
SMTP_SECURE=true
```

For 163 Mail, enable SMTP/IMAP service and generate a client authorization code. Use that authorization code as `SMTP_PASS`, not your webmail password.

### Cookie Requirements

The script needs cookies from an already logged-in iKuuu session. Use a browser extension such as Cookie-Editor to export only the cookies for `ikuuu.win`, then save them as:

```text
.auth/ikuuu-cookies.json
```

Cookies may expire. If the script reports an expired login session, export fresh cookies.
