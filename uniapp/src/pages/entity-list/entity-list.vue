<template>
  <view class="entity-list-page">
    <!-- 页面标题 -->
    <view class="page-header">
      <text class="page-title">{{ entityInfo?.display_name || entityName }}</text>
    </view>
    
    <!-- 动态列表 -->
    <DataList
      :columns="columns"
      :list="list"
      :loading="loading"
      :has-more="hasMore"
      :title-field="titleField"
      @refresh="handleRefresh"
      @load-more="handleLoadMore"
      @item-click="handleItemClick"
      @add="handleAdd"
      @edit="handleEdit"
      @delete="handleDelete"
      @search="handleSearch"
    />
  </view>
</template>

<script setup>
import { ref, computed, onMounted } from 'vue';
import DataList from '../../components/lc-list/DataList.vue';
import { entityApi } from '../../api/entity';
import { metadataApi } from '../../api/metadata';

const props = defineProps({
  entityName: { type: String, default: '' }
});

// 页面参数
const entityName = ref('');
const entityInfo = ref(null);
const columns = ref([]);
const list = ref([]);
const loading = ref(false);
const hasMore = ref(true);
const page = ref(1);
const pageSize = ref(10);
const filters = ref([]);

const titleField = computed(() => {
  const candidates = ['product_name', 'supplier_name', 'customer_name', 'warehouse_name', 'name'];
  for (const key of candidates) {
    if (columns.value.find(c => c.field === key)) return key;
  }
  return '';
});

onMounted(() => {
  const pages = getCurrentPages();
  const currentPage = pages[pages.length - 1];
  const options = currentPage.options || currentPage.$route?.query || {};
  entityName.value = options.entityName || props.entityName;
  
  if (entityName.value) {
    loadEntityMeta();
    loadData();
  }
});

async function loadEntityMeta() {
  try {
    const res = await metadataApi.getEntity(entityName.value);
    entityInfo.value = res.data;
    columns.value = (res.data.fields || [])
      .filter(f => f.is_list_visible)
      .map(f => ({
        field: f.field_name,
        title: f.display_name,
        type: f.data_type,
        width: f.list_width,
        refDisplay: f.ref_display
      }));
  } catch (err) {
    console.error('加载实体元数据失败', err);
  }
}

async function loadData(refresh = false) {
  if (loading.value) return;
  
  loading.value = true;
  if (refresh) page.value = 1;
  
  try {
    const res = await entityApi.getList(entityName.value, {
      page: page.value,
      pageSize: pageSize.value,
      filters: filters.value
    });
    
    const data = res.data;
    if (refresh) {
      list.value = data.list;
    } else {
      list.value = [...list.value, ...data.list];
    }
    
    hasMore.value = page.value < data.pagination.totalPages;
  } catch (err) {
    console.error('加载数据失败', err);
  } finally {
    loading.value = false;
  }
}

function handleRefresh(done) {
  loadData(true).then(() => {
    if (done) done();
  });
}

function handleLoadMore() {
  if (!hasMore.value) return;
  page.value++;
  loadData();
}

function handleItemClick(item) {
  uni.navigateTo({
    url: `/pages/entity-detail/entity-detail?entityName=${entityName.value}&id=${item.id}`
  });
}

function handleAdd() {
  uni.navigateTo({
    url: `/pages/entity-form/entity-form?entityName=${entityName.value}&mode=create`
  });
}

function handleEdit(item) {
  uni.navigateTo({
    url: `/pages/entity-form/entity-form?entityName=${entityName.value}&id=${item.id}&mode=edit`
  });
}

async function handleDelete(item) {
  try {
    await entityApi.delete(entityName.value, item.id);
    uni.showToast({ title: '删除成功', icon: 'success' });
    loadData(true);
  } catch (err) {
    uni.showToast({ title: '删除失败', icon: 'none' });
  }
}

function handleSearch(keyword) {
  // 简单搜索：在所有可搜索字段中匹配
  if (keyword) {
    const searchableFields = columns.value
      .filter(c => ['string', 'text', 'phone', 'email'].includes(c.type))
      .map(c => c.field);
    
    if (searchableFields.length > 0) {
      filters.value = searchableFields.map(field => ({
        field,
        operator: 'like',
        value: keyword
      }));
    }
  } else {
    filters.value = [];
  }
  loadData(true);
}
</script>

<style scoped>
.entity-list-page {
  height: 100vh;
  display: flex;
  flex-direction: column;
}

.page-header {
  padding: 12px 16px;
  background: #fff;
  border-bottom: 1px solid #eee;
}

.page-title {
  font-size: 17px;
  font-weight: bold;
  color: #333;
}
</style>
