# 地牢决斗 · 公网部署说明

这个项目是一个 **Node.js HTTP + WebSocket 服务**（`server.cjs`），前端静态文件也由它提供，房间和战斗状态全部保存在内存里。

- 默认端口：`8793`（云平台会通过 `PORT` 环境变量指定端口）
- 监听地址：本地默认 `127.0.0.1`；检测到 `PORT` 环境变量或手动设置 `HOST` 时监听 `0.0.0.0`，方便容器和云平台访问
- 房间上限：每个房间 2 人，房间链接分享给好友即可加入
- 依赖：Node.js >= 18

## 0. 本地验证

```bash
npm ci
npm start
# 打开 http://127.0.0.1:8793
# 用两个浏览器窗口（或一个普通窗口 + 一个无痕窗口）创建/加入同一房间测试
```

如果 8793 已被旧进程占用，先结束旧进程再启动，确保用的是最新代码。

---

## 方案 A：临时公网链接（5 分钟，最快）

适合先给别人试玩，**电脑需要保持开机、服务保持运行**，链接每次重启都会变。

1. 在本机启动游戏服务：

   ```bash
   npm start
   ```

2. 另开一个终端，用 Cloudflare 免费隧道把本机 8793 端口暴露到公网（无需注册）：

   ```bash
   winget install --id Cloudflare.cloudflared   # 首次安装
   cloudflared tunnel --url http://127.0.0.1:8793
   ```

   终端里会打印一个 `https://xxxx-xxxx.trycloudflare.com` 地址，把它发给朋友即可。
   因为页面是 HTTPS，`lobby.js` 会自动改用 `wss://` 连接 WebSocket，无需额外配置。

其他同类工具：`ngrok http 8793`、`frp`、`Tailscale Funnel`，原理相同。

如果 `cloudflared` 提示 `quick tunnel provisioning failed with status 429`（当前网络出口被 Cloudflare 临时限流），可以改用 Pinggy（需要系统自带 OpenSSH）：

```bash
ssh -p 443 -R0:127.0.0.1:8793 free.pinggy.io
# 提示 password 时直接按回车
```

终端会输出一个 `https://xxxx.run.pinggy-free.link` 地址。Pinggy 免费隧道约 60 分钟后过期，地址会变化，只适合临时试玩；长期使用仍建议方案 B。

---

## 方案 B：免费云平台（长期在线，推荐）

房间状态在内存里，所以**只能跑单个实例**，不要开启多实例/自动扩缩容（否则两个玩家可能连到不同实例）。

### B1. Render（有免费 Web Service）

最快方式：打开一键部署链接 <https://render.com/deploy?repo=https://github.com/xiaozhu2412/dungeon-duel>，登录 Render（可用 GitHub 登录）并确认 Blueprint 即可。`render.yaml` 已包含运行时、构建命令、启动命令和免费实例配置。

手动方式：

1. 把项目推到 GitHub（见下方"上传到 GitHub"）。
2. 登录 <https://render.com> → **New +** → **Web Service** → 连接这个仓库。
3. 填写：
   - Runtime：Node
   - Build Command：`npm ci`
   - Start Command：`npm start`
   - Instance Type：Free
4. 点 **Create Web Service**，等待部署完成后用分配的 `https://xxx.onrender.com` 地址访问。

说明：Render 会自动注入 `PORT`，服务端会自动监听 `0.0.0.0`。免费实例长时间无人访问会休眠，有人打开链接后需要等几十秒冷启动；游戏进行中的 WebSocket 连接不会休眠。

### B2. Railway / Zeabur / Koyeb

流程类似：关联 GitHub 仓库，平台会自动识别 Node 项目并执行 `npm start`，然后生成公网域名。若平台不注入 `PORT`，在环境变量里加 `PORT=8793`、`HOST=0.0.0.0`。

### B3. 自己的 VPS（Docker + Caddy 自动 HTTPS）

服务器需要有公网 IP 和一个已解析到该 IP 的域名。

```bash
# 服务器上
git clone <你的仓库地址> gamegame && cd gamegame
sudo docker build -t dungeon-duel .
sudo docker run -d --name dungeon-duel --restart unless-stopped \
  -p 127.0.0.1:8793:8793 dungeon-duel

# 用 Caddy 反向代理并自动申请 HTTPS 证书
sudo apt install -y caddy
sudo tee /etc/caddy/Caddyfile >/dev/null <<'EOF'
duel.example.com {
    reverse_proxy 127.0.0.1:8793
}
EOF
sudo systemctl reload caddy
```

把 `duel.example.com` 换成你的域名，访问 `https://duel.example.com` 即可。不装 Docker 也可以直接在服务器上用 Node 20 + `npm ci && npm start`，再用 systemd / pm2 守护进程。

---

## 上传到 GitHub

在项目目录执行（仓库先在 GitHub 上建好，空仓库即可）：

```bash
git init
git add .
git commit -m "deploy: dungeon duel"
git branch -M main
git remote add origin https://github.com/<你的用户名>/<仓库名>.git
git push -u origin main
```

`.gitignore` 已排除 `node_modules/`，`.dockerignore` 已排除测试脚本和截图，不会带进镜像。

---

## 已为部署做的改动

- `package.json`：补充 `start` 脚本（`node server.cjs`）和 Node 版本要求，云平台可直接识别。
- `server.cjs`：
  - 监听地址支持 `HOST`，并兼容云平台的 `PORT`（自动监听 `0.0.0.0`）；
  - 支持 `X-Forwarded-Host`，反向代理/隧道场景下 WebSocket 的 Origin 校验不会误拒；
  - 增加 WebSocket 心跳（25 秒 ping/pong），防止代理空闲断开并清理死连接；
  - 显式引入 `node:crypto`，启动时打印监听地址。
- `Dockerfile` / `.dockerignore` / `.gitignore`：支持容器化部署。
- `DEPLOY.md`：本说明。

## 上线前需要知道的限制

- 房间、连接、战斗状态只在内存中，重启服务会丢失所有房间；不支持多实例。
- 依赖 `ws`，首次部署需执行 `npm ci` 安装依赖。
- 静态资源有白名单（`server.cjs` 第 6 行）。以后新增图片或 JS 文件，要同步更新白名单，否则线上会 404。
- 目前没有账号、反作弊、房间密码和限流，属于半成品试玩状态，适合小范围分享。
