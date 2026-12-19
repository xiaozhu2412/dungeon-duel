# 地牢决斗 · Dungeon Duel

双人实时联机网页游戏。Node.js HTTP + WebSocket 单进程服务，前端静态资源由同一个服务提供，房间和战斗状态保存在内存中。

## 在线部署

[![Deploy to Render](https://render.com/images/deploy-to-render-button.svg)](https://render.com/deploy?repo=https://github.com/xiaozhu2412/dungeon-duel)

点击上面的按钮，登录 Render 并确认部署即可。`render.yaml` 已经配置好：

- 运行时：Node
- 构建命令：`npm ci`
- 启动命令：`npm start`
- 实例类型：Free（闲置约 15 分钟后休眠，首次访问需要等待几十秒冷启动）

也可以参考 [DEPLOY.md](DEPLOY.md) 手动在 Render 或 VPS 上部署。

## 本地运行

```bash
npm ci
npm start
# 打开 http://127.0.0.1:8793
```

用两个浏览器窗口（一个普通窗口 + 一个无痕窗口）测试创建房间、加入房间和准备开战。

## 玩法

- 每个房间 2 人，创建房间后把邀请链接发给好友
- WASD 移动，鼠标瞄准，Q E R 技能
- 角色：剑士 / 法师

## 说明

- 默认端口 `8793`，云平台会通过 `PORT` 环境变量指定端口
- 端口可用 `PORT=8794 npm start` 修改，监听地址用 `HOST` 修改
- 房间状态在内存中，服务重启会清空房间，且只能运行单个实例
- 静态资源有白名单（`server.cjs`），新增图片或脚本时需要同步更新
