## Windows x64 构建

本目录包含原始剧情和判定逻辑，游玩前请留意剧透。请保留仓库根目录的五张 PNG 和 notebook.html。

在 Windows x64 上安装 Node.js 24 后，打开本目录运行以下命令。

```powershell
npm ci --no-audit --no-fund
node pack.mjs
```

第一次构建需要联网下载 Electron。打包完成后，打开 release 下的游戏文件夹，双击「所有人都说了实话.exe」即可离线游玩。

windows-1.2.0.json 记录本机已测试的 1.2.0 发行目录内每个文件的 SHA-256。发布流程在本次更新提交时运行一次，也可手动启动。校验通过后才会创建 v1.2.0。以后如需发布新版，请先重新测试并更新版本和校验清单。
