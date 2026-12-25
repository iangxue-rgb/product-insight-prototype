/// <reference types="vitest/config" />
import { fileURLToPath, URL } from 'node:url'
import { existsSync, readdirSync } from 'node:fs'
import { defineConfig, loadEnv } from 'vite'
import vue from '@vitejs/plugin-vue'
import AutoImport from 'unplugin-auto-import/vite'
import Components from 'unplugin-vue-components/vite'
import { ElementPlusResolver } from 'unplugin-vue-components/resolvers'

// Auto-imported styles on lazy pages otherwise trigger optimizer reloads during navigation.
const componentDir = new URL('./node_modules/element-plus/es/components/', import.meta.url)
const elementStyles = readdirSync(componentDir)
  .filter((name) => existsSync(new URL(`${name}/style/index.mjs`, componentDir)))
  .map((name) => `element-plus/es/components/${name}/style/index`)

export default defineConfig(({ mode }) => {
  const env = loadEnv(mode, process.cwd(), '')
  return {
    base: env.VITE_BASE_PATH || '/',
    optimizeDeps: {
      include: ['msw/browser', 'element-plus/es', ...elementStyles],
    },
    plugins: [
      vue(),
      AutoImport({
        imports: ['vue', 'vue-router', 'pinia'],
        resolvers: [ElementPlusResolver()],
        dts: 'src/auto-imports.d.ts',
      }),
      Components({
        resolvers: [ElementPlusResolver({ importStyle: 'sass' })],
        dts: 'src/components.d.ts',
      }),
    ],
    resolve: {
      alias: {
        '@': fileURLToPath(new URL('./src', import.meta.url)),
      },
    },
    server: {
      host: '0.0.0.0',
      port: Number(env.VITE_DEV_PORT || 9528),
      proxy:
        env.VITE_ENABLE_MOCK === 'true'
          ? undefined
          : {
              '/api': {
                target: env.VITE_API_PROXY_TARGET || 'http://127.0.0.1:7716',
                changeOrigin: true,
                rewrite: (path) => path.replace(/^\/api/, ''),
              },
            },
    },
    test: {
      environment: 'jsdom',
      setupFiles: ['./src/test/setup.ts'],
      exclude: ['tests/**', 'server/**', 'node_modules/**', 'dist/**'],
      css: true,
    },
  }
})
