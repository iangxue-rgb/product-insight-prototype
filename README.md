# 平台管理系统

由 dg-admin-cli 生成的独立 Vue 3 + TypeScript + Vite 前端工程。数据来源：mock。

## 开发与构建

要求 Node.js ^20.19.0 或 >=22.12.0，使用 package.json 声明的 pnpm 版本。

```bash
corepack pnpm install
corepack pnpm dev
corepack pnpm build
corepack pnpm preview
```

构建产物在 dist/。默认 Hash 路由和相对资源路径，可以部署在静态站点子目录中。
通过 HTTP 或 HTTPS 访问；浏览器 Mock 的 Service Worker 要求 localhost 或 HTTPS。

## 演示数据

Mock 模式使用 MSW 在浏览器中拦截请求，开发和静态构建均可使用，无需后端、数据库或独立 Mock 服务。
账号 admin / operator / viewer 分别演示管理员、运营和只读角色，密码为任意非空内容。
顶栏「演示设置」可以切换空数据、请求失败、慢加载，以及重置演示数据。
活动管理示例支持搜索、分页、增删改；数据和系统设置保存在当前浏览器 localStorage 中，不跨浏览器共享。
新增接口请在 src/mocks/handlers.ts 中注册；数据模型在 src/mocks/database.ts 中维护。

权限管理默认关闭。需要演示时，在 .env.development 和 .env.production 中设置 VITE_ENABLE_PERMISSIONS=true。
空间管理由 VITE_ENABLE_SPACES 控制。

## 对接真实接口

在 .env.development 和 .env.production 中设置 VITE_ENABLE_MOCK=false，配置 VITE_API_BASE_URL。
本地跨域代理使用 VITE_API_PROXY_TARGET；部署后使用同域代理或配置后端 CORS。
页面通过 src/services 访问接口。活动接口是演示契约，对接后端时需要实现或适配这些接口。
真实登录由服务端控制，前端不保存登录密钥。

## 验证

```bash
corepack pnpm check
corepack pnpm exec playwright install chromium
corepack pnpm test:e2e
```

E2E 使用浏览器 Mock 验证演示流程；不依赖真实后端。
