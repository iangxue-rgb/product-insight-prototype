# 上传并发布到 GitHub Pages

这个包已包含 GitHub Pages 自动部署配置，并预先初始化了本地 Git 仓库。网站使用原型自带的模拟数据发布，适合分享演示。

## 发布步骤

1. 解压 ZIP 文件到一个固定文件夹，不要只把 ZIP 本身上传到 GitHub。
2. 安装并打开 GitHub Desktop，登录 GitHub 账号，选择 **File → Add Local Repository**，选中解压后的文件夹。
3. 在 GitHub Desktop 的 Changes 页面填写提交说明（例如 `Prepare GitHub Pages prototype`），点击 **Commit to main**，然后点击 **Publish repository**。
4. 选择公开仓库（Public）。公开仓库和网页都可以被任何人查看，请先确认原型内容适合公开分享。
5. 在 GitHub 网页打开仓库的 **Settings → Pages**，把 **Build and deployment → Source** 设为 **GitHub Actions**。
6. 打开仓库的 **Actions** 标签，选择 **Deploy to GitHub Pages**，点击 **Run workflow**。等待构建和部署成功。
7. 在 **Settings → Pages** 或成功的部署任务中复制网站地址。运营归因事件列表地址形式为：`https://<用户名>.github.io/<仓库名>/#/attribution/events`。

后续修改并推送到 `main` 分支时，GitHub Actions 会自动重新发布。

## 当前部署设置

- 使用 Node.js 22 和项目锁定的 pnpm 10.12.1。
- 使用项目的 `pnpm build` 生成 `dist`。
- 生产环境已启用模拟数据，页面不依赖你电脑上的本地服务。
- 项目采用 hash 路由和相对资源路径，适配 GitHub Pages 的仓库子路径。
- 不要上传真实账号、密钥或内部数据；本网站按公开页面处理。