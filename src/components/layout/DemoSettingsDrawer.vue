<script setup lang="ts">
import { ref } from 'vue'
import { ElMessageBox } from 'element-plus'
import { getScenario, resetDatabase, setScenario, type MockScenario } from '@/mocks/database'

const visible = defineModel<boolean>({ default: false })
const scenario = ref<MockScenario>(getScenario())

function changeScenario(value: string | number | boolean | undefined): void {
  setScenario(value as MockScenario)
  globalThis.dispatchEvent(new globalThis.Event('mock:scenario-changed'))
}

async function reset(): Promise<void> {
  try {
    await ElMessageBox.confirm('将恢复初始演示数据，当前浏览器里的演示修改会清除。', '重置演示数据', {
      type: 'warning',
      confirmButtonText: '确定',
      cancelButtonText: '取消',
    })
  } catch {
    return
  }
  resetDatabase()
  globalThis.location.reload()
}
</script>

<template>
  <ElDrawer v-model="visible" title="演示设置" size="min(460px, 94vw)">
    <p>演示修改保存在当前浏览器中，刷新后仍然保留。</p>
    <ElForm label-position="top">
      <ElFormItem label="活动演示场景">
        <ElRadioGroup v-model="scenario" @change="changeScenario">
          <ElRadioButton value="normal">正常</ElRadioButton>
          <ElRadioButton value="empty">空数据</ElRadioButton>
          <ElRadioButton value="error">请求失败</ElRadioButton>
          <ElRadioButton value="slow">慢加载</ElRadioButton>
        </ElRadioGroup>
      </ElFormItem>
    </ElForm>
    <p>切换场景后活动列表会自动刷新。退出登录后，可以用 operator 或 viewer 演示不同权限。</p>
    <ElButton type="danger" plain @click="reset">重置演示数据</ElButton>
  </ElDrawer>
</template>
