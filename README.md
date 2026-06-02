# iKuuu Check-in Automation

[中文](#中文说明) | [English](#english)

## 中文说明

这是一个最小化的 iKuuu 每日签到脚本。它使用本地保存的 iKuuu Cookie 访问用户页面，关闭公告弹窗，点击签到按钮或识别“今日已签到”，然后通过 SMTP 发送结果邮件。

### 它会做什么

1. 读取 `.auth/ikuuu-cookies.json` 中的 iKuuu Cookie。
2. 打开 `https://ikuuu.win/user`。
3. 关闭页面公告弹窗。
4. 点击可见的签到按钮，或识别今天已经签到。
5. 使用 `.env` 中的 SMTP 配置发送结果邮件。

### 安装

```powershell
npm.cmd install
```

### 添加你自己的信息

不要把 `.env`、Cookie、SMTP 授权码提交到仓库。它们已经被 `.gitignore` 忽略。

1. 复制环境变量模板：

```powershell
copy .env.example .env
```

2. 编辑 `.env`，填入你自己的信息：

```env
CHECKIN_URL=https://ikuuu.win/user
CHECKIN_TO=your-recipient@example.com

SMTP_HOST=smtp.163.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-address@163.com
SMTP_PASS=your-163-smtp-authorization-code
SMTP_FROM=your-address@163.com

HEADLESS=true
```

字段说明：

- `CHECKIN_TO`：接收签到结果的邮箱。
- `SMTP_USER`：发信邮箱账号，163 邮箱需要填写完整邮箱地址。
- `SMTP_PASS`：SMTP 客户端授权码，不是网页登录密码。
- `SMTP_FROM`：发件人邮箱，一般和 `SMTP_USER` 相同。
- `HEADLESS`：`true` 为后台运行浏览器，`false` 为显示浏览器窗口。

3. 导出 iKuuu Cookie：

在浏览器中登录 `https://ikuuu.win/user`，使用 Cookie-Editor 等浏览器扩展只导出 `ikuuu.win` 的 Cookie，保存为：

```text
.auth/ikuuu-cookies.json
```

Cookie 等同于登录凭证。不要把 Cookie 内容发送给别人，也不要提交到公开仓库。

### 运行

先检查 Cookie 文件是否能读取：

```powershell
npm.cmd run check-cookies
```

运行签到：

```powershell
npm.cmd run checkin
```

### 当前自动化方式

如果你使用 Codex 自动化，它只负责按时进入这个项目目录并执行：

```powershell
npm.cmd run checkin
```

真正的签到、Cookie 读取和邮件发送都由本地 Node.js 脚本完成。

### 未来云端方案

如果以后希望电脑关机也能运行，可以把同一套 Node.js 脚本迁移到云端：

1. GitHub Actions：设置 encrypted secrets 保存 SMTP 配置和 Cookie JSON，用 scheduled workflow 定时运行。成本低，但定时任务可能延迟，Cookie 也可能因为 IP 或浏览器指纹变化而失效。
2. VPS 或云服务器：把项目放到服务器上，用 cron 每天执行 `npm run checkin`。维护成本更高，但更稳定。
3. Serverless：不优先推荐，除非明确拿到 iKuuu 的签到 API，因为浏览器自动化不太适合大多数 Serverless 环境。

## English

This is a minimal iKuuu daily check-in script. It uses locally stored iKuuu cookies to visit the user page, dismiss announcement popups, click the check-in button or detect that today's check-in is already complete, then sends the result by SMTP email.

### What It Does

1. Reads iKuuu cookies from `.auth/ikuuu-cookies.json`.
2. Opens `https://ikuuu.win/user`.
3. Dismisses announcement popups.
4. Clicks the visible check-in button, or detects that today's check-in is already complete.
5. Sends the result email using SMTP settings from `.env`.

### Install

```powershell
npm.cmd install
```

### Add Your Own Information

Do not commit `.env`, cookies, or SMTP authorization codes. They are ignored by `.gitignore`.

1. Copy the environment template:

```powershell
copy .env.example .env
```

2. Edit `.env` with your own values:

```env
CHECKIN_URL=https://ikuuu.win/user
CHECKIN_TO=your-recipient@example.com

SMTP_HOST=smtp.163.com
SMTP_PORT=465
SMTP_SECURE=true
SMTP_USER=your-address@163.com
SMTP_PASS=your-163-smtp-authorization-code
SMTP_FROM=your-address@163.com

HEADLESS=true
```

Field notes:

- `CHECKIN_TO`: email address that receives the check-in result.
- `SMTP_USER`: sender mailbox account. For 163 Mail, use the full email address.
- `SMTP_PASS`: SMTP client authorization code, not your webmail password.
- `SMTP_FROM`: sender email address, usually the same as `SMTP_USER`.
- `HEADLESS`: `true` runs the browser in the background; `false` shows the browser window.

3. Export iKuuu cookies:

Log in to `https://ikuuu.win/user` in your browser. Use a browser extension such as Cookie-Editor to export only the cookies for `ikuuu.win`, then save them as:

```text
.auth/ikuuu-cookies.json
```

Cookies are login credentials. Do not send cookie values to others, and do not commit them to a public repository.

### Run

Check whether the cookie file can be read:

```powershell
npm.cmd run check-cookies
```

Run check-in:

```powershell
npm.cmd run checkin
```

### Current Automation Mode

If you use Codex automation, Codex only enters this project directory on schedule and runs:

```powershell
npm.cmd run checkin
```

The actual check-in, cookie loading, and email sending are handled by the local Node.js scripts.

### Future Cloud Option

If you later want the automation to run while your computer is off, move the same Node.js script to a cloud runtime:

1. GitHub Actions: store SMTP settings and cookie JSON in encrypted secrets, then run on a scheduled workflow. It is cheap to try, but scheduled jobs may be delayed and cookies may fail if iKuuu binds sessions to IP or browser fingerprint.
2. VPS or cloud server: deploy this project to a server and run `npm run checkin` with cron. It requires more maintenance but is usually more reliable.
3. Serverless: not preferred unless the real iKuuu check-in API is identified, because browser automation is not a natural fit for most serverless runtimes.
