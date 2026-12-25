<script setup lang="ts">
import { computed } from 'vue'
import { Connection, Files, Key, Monitor, Setting, Tickets } from '@element-plus/icons-vue'

const visible = defineModel<boolean>({ default: false })

const appName = import.meta.env.VITE_APP_TITLE ?? '后台管理系统'
const spacesEnabled = computed(() => import.meta.env.VITE_ENABLE_SPACES === 'true')
const templateUrl = 'https://backend-dl.huoyfish.com/dg-admin'
const webOnly = import.meta.env.VITE_PROJECT_TYPE === 'web'

const commandGroups = webOnly
  ? [
      { title: '前端开发', commands: ['corepack pnpm install', 'corepack pnpm dev'] },
      { title: '静态构建与预览', commands: ['corepack pnpm build', 'corepack pnpm preview'] },
    ]
  : [
      {
        title: '后端初始化',
        commands: [
          'cd server',
          'npm install',
          'sh sql/create_db.sh',
          'sh sql/insert_user.sh',
          'npm run init:resources',
        ],
      },
      {
        title: '后端启动',
        commands: ['cd bin', 'bash install.sh', 'bash start.sh development', 'pm2 logs tpl_test_svr'],
      },
      {
        title: '前端开发',
        commands: ['cd web', 'corepack pnpm install', 'corepack pnpm dev'],
      },
      {
        title: '生产构建',
        commands: ['cd web', 'corepack pnpm build', 'cd ../bin', 'bash build_publish_web.sh'],
      },
    ]

const capabilityItems = [
  {
    icon: Key,
    title: '权限模型',
    description: spacesEnabled.value
      ? '当前启用空间管理，用户在具体空间内获得角色、数据范围和最终功能权限。'
      : '当前未启用空间管理，用户授权统一落在默认项目上，底层仍使用 __default__ 默认空间承载。',
  },
  {
    icon: Setting,
    title: '系统设置',
    description: webOnly
      ? '演示配置保存在当前浏览器，刷新后仍然保留。'
      : '适合维护水印、登录方式、界面品牌等部署级配置；敏感配置由后端控制读取范围。',
  },
  {
    icon: Connection,
    title: '统一登录',
    description: webOnly
      ? '使用演示账号体验管理员、运营和只读角色。'
      : '支持账号密码、域登录和 OIDC。实际项目只开启一种登录方式，避免入口混乱。',
  },
]
</script>

<template>
  <ElDrawer v-model="visible" title="框架帮助" size="min(760px, 96vw)" destroy-on-close>
    <section class="help-shell">
      <header class="help-hero">
        <span class="hero-icon">
          <ElIcon><Monitor /></ElIcon>
        </span>
        <div>
          <strong>{{ appName }}</strong>
          <p>基于 dg-admin-forge 模板生成，面向公司中后台系统的通用工程骨架。</p>
        </div>
      </header>

      <section class="help-section">
        <div class="section-title">
          <ElIcon><Tickets /></ElIcon>
          <h3>能力边界</h3>
        </div>
        <div class="capability-grid">
          <article v-for="item in capabilityItems" :key="item.title" class="capability-card">
            <span>
              <ElIcon><component :is="item.icon" /></ElIcon>
            </span>
            <div>
              <strong>{{ item.title }}</strong>
              <p>{{ item.description }}</p>
            </div>
          </article>
        </div>
      </section>

      <section class="help-section">
        <div class="section-title">
          <ElIcon><Files /></ElIcon>
          <h3>常用命令</h3>
        </div>
        <div class="command-grid">
          <article v-for="group in commandGroups" :key="group.title" class="command-card">
            <strong>{{ group.title }}</strong>
            <pre><code>{{ group.commands.join('\n') }}</code></pre>
          </article>
        </div>
      </section>

      <section class="help-section">
        <div class="section-title">
          <ElIcon><Connection /></ElIcon>
          <h3>发布入口</h3>
        </div>
        <div class="release-box">
          <div>
            <strong>CLI 与模板下载</strong>
            <p>{{ templateUrl }}</p>
          </div>
          <ElButton tag="a" :href="templateUrl" target="_blank" rel="noreferrer" type="primary" plain>
            打开下载页
          </ElButton>
        </div>
      </section>
    </section>
  </ElDrawer>
</template>

<style scoped>
.help-shell {
  display: grid;
  gap: 16px;
}

.help-hero {
  display: flex;
  align-items: center;
  padding: 18px;
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background:
    linear-gradient(135deg, color-mix(in srgb, var(--brand-primary) 10%, transparent), transparent 48%),
    var(--surface-soft);
  gap: 14px;
}

.hero-icon,
.capability-card > span {
  display: grid;
  flex: 0 0 auto;
  place-items: center;
  color: var(--brand-primary);
  background: color-mix(in srgb, var(--brand-primary) 11%, transparent);
}

.hero-icon {
  width: 44px;
  height: 44px;
  border-radius: 13px;
  font-size: 20px;
}

.help-hero strong {
  color: var(--text-primary);
  font-size: 18px;
}

.help-hero p,
.capability-card p,
.release-box p {
  margin: 5px 0 0;
  color: var(--text-tertiary);
  line-height: 1.7;
}

.help-section {
  display: grid;
  gap: 12px;
}

.section-title {
  display: flex;
  align-items: center;
  color: var(--text-primary);
  gap: 8px;
}

.section-title h3 {
  margin: 0;
  font-size: 15px;
}

.capability-grid,
.command-grid {
  display: grid;
  grid-template-columns: repeat(2, minmax(0, 1fr));
  gap: 10px;
}

.capability-card,
.command-card,
.release-box {
  border: 1px solid var(--border-subtle);
  border-radius: var(--radius-md);
  background: var(--surface-panel);
}

.capability-card {
  display: flex;
  min-width: 0;
  padding: 14px;
  gap: 12px;
}

.capability-card > span {
  width: 34px;
  height: 34px;
  border-radius: 10px;
}

.capability-card strong,
.command-card strong,
.release-box strong {
  color: var(--text-primary);
  font-size: 13px;
}

.capability-card p,
.release-box p {
  font-size: 12px;
}

.command-card {
  overflow: hidden;
}

.command-card strong {
  display: block;
  padding: 12px 14px 0;
}

.command-card pre {
  overflow: auto;
  margin: 10px 0 0;
  padding: 12px 14px;
  color: #dbeafe;
  background: #111827;
  line-height: 1.7;
}

.command-card code {
  font-family: 'SFMono-Regular', Consolas, 'Liberation Mono', Menlo, monospace;
  font-size: 12px;
}

.release-box {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 14px;
  gap: 16px;
}

@media (width <= 720px) {
  .capability-grid,
  .command-grid {
    grid-template-columns: 1fr;
  }

  .release-box {
    align-items: stretch;
    flex-direction: column;
  }
}
</style>
