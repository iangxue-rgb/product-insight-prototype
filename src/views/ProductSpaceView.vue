<script setup lang="ts">
import { computed, ref } from 'vue'
import { useRouter } from 'vue-router'
import { Search } from '@element-plus/icons-vue'
import PageContainer from '@/components/page/PageContainer.vue'
import { connectedProducts } from '@/mocks/product-catalog'

const router = useRouter()
const keyword = ref('')
const selectedChannel = ref('全部渠道')
const selectedPlatform = ref('全部平台')
const channelName = (channel: string): string => channel.replace(/^(Android|iOS) · /, '')
const channelOptions = [
  '全部渠道',
  ...new Set(connectedProducts.flatMap((product) => product.channels.map(channelName))),
]
const platformOptions = ['全部平台', 'Android', 'iOS']
const filteredProducts = computed(() => {
  const query = keyword.value.trim().toLocaleLowerCase()
  return connectedProducts.filter((product) => {
    const searchable = [product.name, ...product.channels.map(channelName)].join(' ').toLocaleLowerCase()
    const matchesKeyword = !query || searchable.includes(query)
    const matchesChannel =
      selectedChannel.value === '全部渠道' ||
      product.channels.some((channel) => channelName(channel) === selectedChannel.value)
    const matchesPlatform = selectedPlatform.value === '全部平台' || product.platforms.includes(selectedPlatform.value)
    return matchesKeyword && matchesChannel && matchesPlatform
  })
})

function openProduct(productCode: string): void {
  void router.push({ path: '/attribution', query: { product: productCode } })
}
</script>

<template>
  <PageContainer title="产品空间" eyebrow="PRODUCT SPACE">
    <section class="product-space-list">
      <header class="list-heading">
        <div>
          <h2>产品列表</h2>
        </div>
        <div class="product-filters">
          <ElInput v-model="keyword" :prefix-icon="Search" placeholder="搜索产品名称或渠道" clearable />
          <ElSelect v-model="selectedChannel" aria-label="按渠道筛选">
            <ElOption v-for="channel in channelOptions" :key="channel" :label="channel" :value="channel" />
          </ElSelect>
          <ElSelect v-model="selectedPlatform" aria-label="按平台筛选">
            <ElOption v-for="platform in platformOptions" :key="platform" :label="platform" :value="platform" />
          </ElSelect>
        </div>
      </header>

      <div class="product-list-columns" aria-hidden="true">
        <span>产品名称</span>
        <span>渠道</span>
        <span>平台</span>
        <span>产品负责人</span>
      </div>
      <div v-if="filteredProducts.length" class="product-grid">
        <article
          v-for="product in filteredProducts"
          :key="product.code"
          class="product-card"
          role="link"
          tabindex="0"
          :aria-label="`查看${product.name}洞察`"
          @click="openProduct(product.code)"
          @keydown.enter="openProduct(product.code)"
        >
          <header class="product-card-header">
            <span class="product-icon" :class="product.iconClass">{{ product.icon }}</span>
            <div class="product-name">
              <h3>{{ product.name }}</h3>
            </div>
          </header>
          <div class="product-card-channels" aria-label="渠道">
            <span v-for="channel in product.channels" :key="channel" class="channel-chip">
              {{ channelName(channel) }}
            </span>
          </div>
          <div class="product-card-platforms" aria-label="平台">
            <span v-for="platform in product.platforms" :key="platform" class="platform-chip">
              {{ platform }}
            </span>
          </div>
          <div class="product-card-owner">
            <span class="owner-avatar" aria-hidden="true">{{ product.owner.slice(0, 1) }}</span>
            <span>{{ product.owner }}</span>
          </div>
        </article>
      </div>
      <div v-else class="product-empty">没有符合条件的产品，请调整搜索或筛选条件。</div>
    </section>
  </PageContainer>
</template>

<style scoped lang="scss">
.product-space-list {
  --product-row-columns: minmax(190px, 1.2fr) minmax(260px, 2fr) minmax(140px, 1fr) minmax(140px, 1fr);

  padding: 20px;
  border: 1px solid #e4eaf2;
  border-radius: 8px;
  background: #fff;
}

.list-heading {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 18px;
  gap: 18px;
}

.list-heading > div:first-child {
  display: flex;
  align-items: baseline;
  gap: 10px;
}

.list-heading h2 {
  margin: 0;
  color: #273a55;
  font-size: 16px;
}

.list-heading > div:first-child span {
  color: #8794a6;
  font-size: 10px;
}

.product-filters {
  display: flex;
  gap: 8px;
}

.product-filters :deep(.el-input) {
  width: 250px;
}

.product-filters :deep(.el-select) {
  width: 145px;
}

.product-filters :deep(.el-input__wrapper),
.product-filters :deep(.el-select__wrapper) {
  min-height: 34px;
  box-shadow: 0 0 0 1px #e2e9f2 inset;
}

.product-grid {
  display: flex;
  flex-direction: column;
}

.product-list-columns,
.product-card {
  display: grid;
  align-items: center;
  grid-template-columns: var(--product-row-columns);
  gap: 16px;
}

.product-list-columns {
  min-height: 36px;
  padding: 0 13px;
  border-top: 1px solid #e9eef4;
  border-bottom: 1px solid #e9eef4;
  color: #78879b;
  font-size: 10px;
  background: #f7f9fc;
}

.product-card {
  min-width: 0;
  min-height: 78px;
  padding: 10px 13px;
  border-bottom: 1px solid #e9eef4;
  background: #fff;
  transition: background 0.15s;
}

.product-card:hover {
  background: #f7faff;
}

.product-card-header {
  display: flex;
  align-items: center;
  min-width: 0;
  gap: 10px;
}

.product-icon {
  display: grid;
  width: 40px;
  height: 40px;
  flex: 0 0 auto;
  place-items: center;
  border-radius: 9px;
  color: #fff;
  font-size: 17px;
  font-weight: 750;
  background: linear-gradient(140deg, #8888fa, #5355d7);
  box-shadow: 0 4px 12px rgb(91 92 226 / 17%);
}

.product-icon--neon {
  background: linear-gradient(140deg, #f38cb2, #b4518c);
}

.product-icon--pet {
  background: linear-gradient(140deg, #77cba4, #3e9274);
}

.product-icon--blue {
  background: linear-gradient(140deg, #75b6f4, #4277c4);
}

.product-icon--gold {
  background: linear-gradient(140deg, #f0bc65, #be7c35);
}

.product-icon--red {
  background: linear-gradient(140deg, #f17f7b, #be4d5b);
}

.product-icon--violet {
  background: linear-gradient(140deg, #b49af4, #765bc4);
}

.product-icon--teal {
  background: linear-gradient(140deg, #64c5be, #358f91);
}

.product-icon--orange {
  background: linear-gradient(140deg, #f7a55e, #d66d42);
}

.product-icon--cyan {
  background: linear-gradient(140deg, #6fc9dc, #3f84b1);
}

.product-icon--green {
  background: linear-gradient(140deg, #8dc86e, #528e4f);
}

.product-icon--pink {
  background: linear-gradient(140deg, #ed92bc, #b85891);
}

.product-name {
  display: grid;
  min-width: 0;
  gap: 4px;
}

.product-name h3 {
  overflow: hidden;
  margin: 0;
  color: #2d405c;
  font-size: 13px;
  font-weight: 650;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.product-card-platforms {
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  gap: 5px;
}

.platform-chip,
.channel-chip {
  padding: 5px 8px;
  border-radius: 4px;
  color: #527399;
  font-size: 9px;
  background: #eff5fb;
}

.product-card-channels {
  display: flex;
  min-width: 0;
  flex-wrap: wrap;
  gap: 5px;
}

.product-card-owner {
  display: flex;
  align-items: center;
  color: #536781;
  font-size: 11px;
  gap: 8px;
}

.owner-avatar {
  display: grid;
  width: 26px;
  height: 26px;
  flex: 0 0 auto;
  align-items: center;
  justify-content: center;
  border-radius: 50%;
  color: #5574a4;
  font-size: 11px;
  font-weight: 600;
  background: #edf3fb;
}

.product-empty {
  display: grid;
  min-height: 170px;
  place-items: center;
  color: #8693a6;
  font-size: 12px;
}

@media (width <= 1120px) {
  .product-space-list {
    --product-row-columns: minmax(170px, 1.1fr) minmax(220px, 1.8fr) 130px 130px;
  }
}

@media (width <= 820px) {
  .product-list-columns {
    display: none;
  }

  .product-space-list {
    --product-row-columns: minmax(0, 1fr) auto;
  }

  .product-card {
    grid-template-areas:
      'name owner'
      'channels channels'
      'platforms platforms';
    padding: 12px 4px;
    gap: 9px 12px;
  }

  .product-card-header {
    grid-area: name;
  }

  .product-card-channels {
    grid-area: channels;
  }

  .product-card-platforms {
    grid-area: platforms;
  }

  .product-card-owner {
    grid-area: owner;
    justify-self: end;
  }

  .list-heading {
    align-items: stretch;
    flex-direction: column;
  }

  .product-filters {
    flex-wrap: wrap;
  }

  .product-filters :deep(.el-input) {
    width: 100%;
  }
}

@media (width <= 560px) {
  .product-space-list {
    padding: 14px;
  }

  .list-heading h2 {
    font-size: 15px;
  }

  .product-filters :deep(.el-select) {
    width: calc(50% - 4px);
  }
}
</style>
