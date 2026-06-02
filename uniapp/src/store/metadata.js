import { defineStore } from 'pinia';
import { ref, computed } from 'vue';
import { metadataApi } from '../api/metadata';

export const useMetadataStore = defineStore('metadata', () => {
  // State
  const entities = ref([]);
  const entityMap = ref(new Map());
  const pages = ref(new Map());
  const menus = ref([]);
  const loaded = ref(false);
  const loading = ref(false);

  // Getters
  const getEntity = computed(() => (name) => entityMap.value.get(name) || null);
  const getEntityFields = computed(() => (name) => entityMap.value.get(name)?.fields || []);
  const getPage = computed(() => (code) => pages.value.get(code) || null);

  // Actions
  async function loadAll() {
    if (loaded.value || loading.value) return;
    
    loading.value = true;
    try {
      const [entitiesRes, menusRes] = await Promise.all([
        metadataApi.getEntities(),
        metadataApi.getMenus()
      ]);
      
      entities.value = entitiesRes.data || [];
      menus.value = menusRes.data || [];
      
      // 构建实体映射
      const map = new Map();
      entities.value.forEach(e => map.set(e.entity_name, e));
      entityMap.value = map;
      
      loaded.value = true;
    } catch (err) {
      console.error('加载元数据失败', err);
      uni.showToast({ title: '加载配置失败', icon: 'none' });
    } finally {
      loading.value = false;
    }
  }

  async function loadEntityDetail(entityName) {
    try {
      const res = await metadataApi.getEntity(entityName);
      const entity = res.data;
      entityMap.value.set(entityName, entity);
      
      // 更新entities数组
      const index = entities.value.findIndex(e => e.entity_name === entityName);
      if (index >= 0) {
        entities.value[index] = entity;
      } else {
        entities.value.push(entity);
      }
      
      return entity;
    } catch (err) {
      console.error('加载实体详情失败', err);
      return null;
    }
  }

  async function loadPage(pageCode) {
    try {
      const res = await metadataApi.getPage(pageCode);
      pages.value.set(pageCode, res.data);
      return res.data;
    } catch (err) {
      console.error('加载页面配置失败', err);
      return null;
    }
  }

  function clearCache() {
    entities.value = [];
    entityMap.value.clear();
    pages.value.clear();
    menus.value = [];
    loaded.value = false;
  }

  return {
    entities,
    entityMap,
    pages,
    menus,
    loaded,
    loading,
    getEntity,
    getEntityFields,
    getPage,
    loadAll,
    loadEntityDetail,
    loadPage,
    clearCache
  };
});
