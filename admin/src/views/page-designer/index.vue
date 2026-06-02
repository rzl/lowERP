<template>
  <div class="page-designer">
    <el-container>
      <el-header class="header">
        <div class="logo">
          <el-button link @click="$router.push('/')">
            <el-icon><ArrowLeft /></el-icon>
          </el-button>
          <span>页面设计器</span>
        </div>
        <div class="actions">
          <el-button type="primary" @click="showCreateDialog = true">
            <el-icon><Plus /></el-icon>新建页面
          </el-button>
          <el-button @click="refresh">
            <el-icon><Refresh /></el-icon>刷新
          </el-button>
        </div>
      </el-header>
      
      <el-container class="main-container">
        <!-- 左侧页面列表 + 组件面板 -->
        <el-aside width="240px" class="page-sidebar">
          <div class="sidebar-header">页面列表</div>
          <el-scrollbar class="page-list">
            <div
              v-for="page in pages"
              :key="page.page_code"
              class="page-item"
              :class="{ active: currentPage?.page_code === page.page_code }"
              @click="selectPage(page)"
            >
              <el-icon><Document /></el-icon>
              <span class="page-name">{{ page.page_name }}</span>
              <el-tag size="small" class="page-type">{{ page.page_type }}</el-tag>
            </div>
          </el-scrollbar>
          
          <div class="component-panel" v-if="currentPage">
            <div class="panel-title">组件面板</div>
            <div
              v-for="comp in componentTemplates"
              :key="comp.type"
              class="component-item"
              draggable="true"
              @dragstart="onDragStart($event, comp)"
            >
              <el-icon><component :is="comp.icon" /></el-icon>
              <span>{{ comp.label }}</span>
            </div>
          </div>
        </el-aside>
        
        <!-- 中间配置区 -->
        <el-main class="config-main">
          <div v-if="currentPage" class="config-container">
            <div class="page-info-bar">
              <h3>{{ currentPage.page_name }}</h3>
              <el-tag size="small">{{ currentPage.page_type }}</el-tag>
            </div>
            
            <el-tabs v-model="activeTab">
              <el-tab-pane label="基础配置" name="basic">
                <el-form :model="currentPage" label-width="100px">
                  <el-form-item label="页面编码">
                    <el-input v-model="currentPage.page_code" disabled />
                  </el-form-item>
                  <el-form-item label="页面名称">
                    <el-input v-model="currentPage.page_name" />
                  </el-form-item>
                  <el-form-item label="关联实体">
                    <el-select v-model="currentPage.entity_name" clearable style="width: 100%">
                      <el-option v-for="e in entities" :key="e.entity_name" :label="e.display_name" :value="e.entity_name" />
                    </el-select>
                  </el-form-item>
                  <el-form-item label="页面类型">
                    <el-select v-model="currentPage.page_type" style="width: 100%">
                      <el-option label="列表页" value="list" />
                      <el-option label="表单页" value="form" />
                      <el-option label="详情页" value="detail" />
                    </el-select>
                  </el-form-item>
                  <el-form-item>
                    <el-button type="primary" @click="savePage">保存页面</el-button>
                    <el-button type="success" @click="handlePublish">发布</el-button>
                    <el-button type="danger" @click="handleDeletePage(currentPage)">删除</el-button>
                  </el-form-item>
                </el-form>
              </el-tab-pane>
              
              <el-tab-pane label="画布" name="canvas">
                <div class="canvas-drop-zone"
                  @dragover.prevent
                  @drop="onDrop"
                >
                  <div v-if="canvasComponents.length === 0" class="canvas-placeholder">
                    从左侧组件面板拖拽组件到此处
                  </div>
                  <div
                    v-for="(comp, idx) in canvasComponents"
                    :key="comp._id"
                    class="canvas-component"
                    :class="{ selected: selectedComponent?._id === comp._id }"
                    @click="selectComponent(comp)"
                  >
                    <div class="comp-header">
                      <span class="comp-label">{{ comp.label }}</span>
                      <div class="comp-actions">
                        <el-button link size="small" @click.stop="moveComponent(idx, -1)">↑</el-button>
                        <el-button link size="small" @click.stop="moveComponent(idx, 1)">↓</el-button>
                        <el-button link type="danger" size="small" @click.stop="removeComponent(idx)">删除</el-button>
                      </div>
                    </div>
                    <div class="comp-preview">
                      <div v-if="comp.type === 'search-bar'" class="preview-search">
                        <el-input placeholder="搜索..." disabled />
                      </div>
                      <div v-else-if="comp.type === 'data-table'" class="preview-table">
                        <el-table :data="[]" size="small" border><el-table-column label="列1" /><el-table-column label="列2" /></el-table>
                      </div>
                      <div v-else-if="comp.type === 'form-card'" class="preview-form">
                        <el-form label-width="80px" size="small"><el-form-item label="字段1"><el-input disabled /></el-form-item></el-form>
                      </div>
                      <div v-else-if="comp.type === 'detail-card'" class="preview-detail">
                        <div class="detail-row"><span class="detail-label">字段:</span><span class="detail-value">值</span></div>
                      </div>
                      <div v-else-if="comp.type === 'stat-card'" class="preview-stat">
                        <div class="stat-number">123</div><div class="stat-label">统计项</div>
                      </div>
                      <div v-else class="preview-generic">{{ comp.label }}</div>
                    </div>
                  </div>
                </div>
                
                <div v-if="selectedComponent" class="component-property-panel">
                  <h4>组件属性</h4>
                  <el-form label-width="100px" size="small">
                    <el-form-item label="组件类型">
                      <el-input :model-value="selectedComponent.label" disabled />
                    </el-form-item>
                    <el-form-item label="标题">
                      <el-input v-model="selectedComponent.config.title" />
                    </el-form-item>
                    <el-form-item v-if="selectedComponent.config.fields" label="字段">
                      <el-select v-model="selectedComponent.config.fields" multiple style="width: 100%">
                        <el-option v-for="f in pageFields" :key="f.field_name" :label="f.display_name" :value="f.field_name" />
                      </el-select>
                    </el-form-item>
                  </el-form>
                </div>
              </el-tab-pane>
              
              <el-tab-pane label="列表配置" name="list" v-if="currentPage.page_type === 'list'">
                <el-form label-width="120px">
                  <el-form-item label="显示搜索栏">
                    <el-switch v-model="listConfig.showSearch" />
                  </el-form-item>
                  <el-form-item label="默认分页数">
                    <el-input-number v-model="listConfig.pageSize" :min="10" :max="100" />
                  </el-form-item>
                  <el-form-item label="显示列">
                    <el-checkbox-group v-model="listConfig.columns">
                      <el-checkbox v-for="f in pageFields" :key="f.field_name" :label="f.field_name">
                        {{ f.display_name }}
                      </el-checkbox>
                    </el-checkbox-group>
                  </el-form-item>
                </el-form>
              </el-tab-pane>
              
              <el-tab-pane label="JSON预览" name="json">
                <el-input v-model="pageJson" type="textarea" :rows="20" />
                <el-button style="margin-top: 8px" @click="saveFromJson">从JSON保存</el-button>
              </el-tab-pane>
              
              <el-tab-pane label="版本历史" name="versions">
                <version-history
                  v-if="currentPage"
                  object-type="page"
                  :object-code="currentPage.page_code"
                  @rollback="onVersionRollback"
                />
              </el-tab-pane>
            </el-tabs>
          </div>
          <el-empty v-else description="请从左侧选择一个页面" />
        </el-main>
      </el-container>
    </el-container>
    
    <!-- 新建页面对话框 -->
    <el-dialog v-model="showCreateDialog" title="新建页面" width="500px">
      <el-form :model="newPage" label-width="100px">
        <el-form-item label="页面编码" required>
          <el-input v-model="newPage.page_code" placeholder="如: product_list" />
        </el-form-item>
        <el-form-item label="页面名称" required>
          <el-input v-model="newPage.page_name" placeholder="如: 商品列表" />
        </el-form-item>
        <el-form-item label="页面类型" required>
          <el-select v-model="newPage.page_type" style="width: 100%">
            <el-option label="列表页" value="list" />
            <el-option label="表单页" value="form" />
            <el-option label="详情页" value="detail" />
          </el-select>
        </el-form-item>
        <el-form-item label="关联实体">
          <el-select v-model="newPage.entity_name" clearable style="width: 100%">
            <el-option v-for="e in entities" :key="e.entity_name" :label="e.display_name" :value="e.entity_name" />
          </el-select>
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreateDialog = false">取消</el-button>
        <el-button type="primary" @click="createPage">确定</el-button>
      </template>
    </el-dialog>

    <!-- 发布页面对话框 -->
    <el-dialog v-model="showPublishDialog" title="发布页面" width="500px">
      <el-form :model="publishOptions" label-width="120px">
        <el-form-item label="自动生成菜单">
          <el-switch v-model="publishOptions.autoCreateMenu" />
        </el-form-item>
        <el-form-item label="父菜单" v-if="publishOptions.autoCreateMenu">
          <el-select v-model="publishOptions.parentMenuId" style="width: 100%" clearable>
            <el-option label="根菜单" :value="0" />
            <el-option v-for="m in menuTree" :key="m.id" :label="m.name" :value="m.id" />
          </el-select>
        </el-form-item>
        <el-alert v-if="publishOptions.autoCreateMenu" type="info" :closable="false" show-icon>
          发布后将自动在选中的父菜单下创建 "{{ currentPage?.page_name }}" 菜单项
        </el-alert>
      </el-form>
      <template #footer>
        <el-button @click="showPublishDialog = false">取消</el-button>
        <el-button type="success" @click="confirmPublish">确认发布</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import { Document, Plus, Refresh, ArrowLeft } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import VersionHistory from '../../components/VersionHistory.vue';
import {
  getPages, getPage, createPage as apiCreatePage,
  updatePage, deletePage as apiDeletePage, publishPage,
  getMenus
} from '../../api/designer';

const pages = ref([]);
const entities = ref([]);
const currentPage = ref(null);
const activeTab = ref('basic');
const showCreateDialog = ref(false);
const newPage = ref({ page_code: '', page_name: '', page_type: 'list', entity_name: '' });

const listConfig = ref({ showSearch: true, pageSize: 20, columns: [] });
const pageFields = ref([]);
const pageJson = ref('');
const showPublishDialog = ref(false);
const menuTree = ref([]);
const publishOptions = ref({ autoCreateMenu: true, parentMenuId: 0 });

// 画布组件
const canvasComponents = ref([]);
const selectedComponent = ref(null);

const componentTemplates = [
  { type: 'search-bar', label: '搜索栏', icon: 'Search', config: { title: '搜索' } },
  { type: 'data-table', label: '数据表格', icon: 'Grid', config: { title: '数据列表', fields: [] } },
  { type: 'form-card', label: '表单卡片', icon: 'Document', config: { title: '表单', fields: [] } },
  { type: 'detail-card', label: '详情卡片', icon: 'Tickets', config: { title: '详情', fields: [] } },
  { type: 'stat-card', label: '统计卡片', icon: 'DataLine', config: { title: '统计数据' } }
];

function onDragStart(e, comp) {
  e.dataTransfer.setData('application/json', JSON.stringify(comp));
  e.dataTransfer.effectAllowed = 'copy';
}

function onDrop(e) {
  const data = e.dataTransfer.getData('application/json');
  if (!data) return;
  try {
    const comp = JSON.parse(data);
    const instance = {
      _id: 'comp_' + Date.now() + '_' + Math.floor(Math.random() * 1000),
      type: comp.type,
      label: comp.label,
      config: { ...comp.config }
    };
    if (instance.config.fields !== undefined) {
      instance.config.fields = pageFields.value.map(f => f.field_name);
    }
    canvasComponents.value.push(instance);
    selectedComponent.value = instance;
  } catch (err) {
    console.error('拖拽解析失败', err);
  }
}

function selectComponent(comp) {
  selectedComponent.value = comp;
}

function moveComponent(idx, dir) {
  const newIdx = idx + dir;
  if (newIdx < 0 || newIdx >= canvasComponents.value.length) return;
  const temp = canvasComponents.value[idx];
  canvasComponents.value[idx] = canvasComponents.value[newIdx];
  canvasComponents.value[newIdx] = temp;
}

function removeComponent(idx) {
  const removed = canvasComponents.value.splice(idx, 1)[0];
  if (selectedComponent.value?._id === removed._id) {
    selectedComponent.value = null;
  }
}

onMounted(() => {
  refresh();
  loadEntities();
});

async function refresh() {
  try {
    pages.value = await getPages();
  } catch (err) {
    ElMessage.error('加载页面失败: ' + err.message);
  }
}

async function loadEntities() {
  try {
    entities.value = await getEntities();
  } catch (err) {
    console.error('加载实体失败', err);
  }
}

async function selectPage(page) {
  try {
    const data = await getPage(page.id);
    currentPage.value = { ...data };
    activeTab.value = 'basic';
    selectedComponent.value = null;

    // 解析列表配置
    if (data.list_config && typeof data.list_config === 'object') {
      listConfig.value = data.list_config;
    } else if (data.list_config) {
      try { listConfig.value = JSON.parse(data.list_config); } catch {}
    }

    // 解析画布组件
    if (data.form_config && typeof data.form_config === 'object') {
      canvasComponents.value = data.form_config.components || [];
    } else if (data.form_config) {
      try {
        const parsed = JSON.parse(data.form_config);
        canvasComponents.value = parsed.components || [];
      } catch {
        canvasComponents.value = [];
      }
    } else {
      canvasComponents.value = [];
    }

    // 加载关联实体的字段
    if (data.entity_name) {
      const entityData = await getEntities();
      const target = entityData.find(e => e.entity_name === data.entity_name);
      if (target && target.fields) {
        pageFields.value = target.fields;
      }
    }

    pageJson.value = JSON.stringify(data, null, 2);
  } catch (err) {
    ElMessage.error('加载页面详情失败: ' + err.message);
  }
}

async function savePage() {
  try {
    const updateData = {
      page_name: currentPage.value.page_name,
      page_type: currentPage.value.page_type,
      entity_name: currentPage.value.entity_name
    };

    if (currentPage.value.page_type === 'list') {
      updateData.list_config = listConfig.value;
    }

    // 保存画布组件到 form_config
    updateData.form_config = {
      components: canvasComponents.value
    };

    await updatePage(currentPage.value.id, updateData);
    ElMessage.success('保存成功');
    refresh();
  } catch (err) {
    ElMessage.error('保存失败: ' + err.message);
  }
}

async function saveFromJson() {
  try {
    const data = JSON.parse(pageJson.value);
    await updatePage(currentPage.value.id, {
      page_name: data.page_name,
      page_type: data.page_type,
      entity_name: data.entity_name,
      list_config: data.list_config,
      form_config: data.form_config
    });
    ElMessage.success('从JSON保存成功');
    refresh();
  } catch (err) {
    ElMessage.error('保存失败: ' + err.message);
  }
}

async function createPage() {
  try {
    await apiCreatePage({
      page_code: newPage.value.page_code,
      page_name: newPage.value.page_name,
      page_type: newPage.value.page_type,
      entity_name: newPage.value.entity_name
    });
    showCreateDialog.value = false;
    newPage.value = { page_code: '', page_name: '', page_type: 'list', entity_name: '' };
    ElMessage.success('页面创建成功');
    refresh();
  } catch (err) {
    ElMessage.error('创建失败: ' + err.message);
  }
}

async function handleDeletePage(page) {
  try {
    await ElMessageBox.confirm(`确定删除页面 "${page.page_name}" 吗？`, '提示', { type: 'warning' });
    await apiDeletePage(page.id);
    ElMessage.success('删除成功');
    if (currentPage.value?.id === page.id) currentPage.value = null;
    refresh();
  } catch (err) {
    if (err !== 'cancel') ElMessage.error('删除失败: ' + err.message);
  }
}

async function handlePublish() {
  try {
    const menus = await getMenus();
    menuTree.value = flattenMenus(menus);
    showPublishDialog.value = true;
  } catch (err) {
    ElMessage.error('加载菜单失败: ' + err.message);
  }
}

function onVersionRollback() {
  if (currentPage.value) {
    selectPage(currentPage.value);
  }
}

function flattenMenus(tree, level = 0) {
  const result = [];
  for (const item of tree) {
    result.push({ id: item.id, name: '  '.repeat(level) + item.menu_name });
    if (item.children?.length) {
      result.push(...flattenMenus(item.children, level + 1));
    }
  }
  return result;
}

async function confirmPublish() {
  try {
    await publishPage(currentPage.value.id, {
      autoCreateMenu: publishOptions.value.autoCreateMenu,
      parentMenuId: publishOptions.value.parentMenuId
    });
    showPublishDialog.value = false;
    ElMessage.success('页面发布成功');
  } catch (err) {
    ElMessage.error('发布失败: ' + err.message);
  }
}

watch(currentPage, (page) => {
  if (page) {
    pageJson.value = JSON.stringify(page, null, 2);
  }
});
</script>

<style scoped>
.page-designer {
  height: 100vh;
}

.header {
  background: #001529;
  color: #fff;
  display: flex;
  align-items: center;
  justify-content: space-between;
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 16px;
}

.main-container {
  height: calc(100vh - 60px);
}

.page-sidebar {
  background: #fff;
  border-right: 1px solid #e8e8e8;
}

.sidebar-header {
  padding: 12px 16px;
  font-weight: bold;
  border-bottom: 1px solid #e8e8e8;
}

.page-list {
  height: calc(100% - 40px);
}

.page-item {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  cursor: pointer;
  gap: 8px;
  border-bottom: 1px solid #f5f5f5;
}

.page-item:hover {
  background: #e6f0ff;
}

.page-item.active {
  background: #2979ff;
  color: #fff;
}

.page-name {
  flex: 1;
  font-size: 13px;
}

.page-type {
  font-size: 10px;
  transform: scale(0.85);
}

.config-main {
  background: #f5f5f5;
  padding: 16px;
}

.config-container {
  background: #fff;
  border-radius: 4px;
  padding: 16px;
  min-height: 100%;
}

.page-info-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

/* 组件面板 */
.component-panel {
  border-top: 1px solid #e8e8e8;
  padding: 8px;
}

.component-panel .panel-title {
  font-size: 13px;
  font-weight: bold;
  padding: 8px 4px;
  color: #333;
}

.component-item {
  display: flex;
  align-items: center;
  gap: 8px;
  padding: 8px 10px;
  margin-bottom: 4px;
  border-radius: 4px;
  background: #f5f5f5;
  cursor: grab;
  font-size: 13px;
  transition: background 0.2s;
}

.component-item:hover {
  background: #e6f0ff;
}

/* 画布 */
.canvas-drop-zone {
  min-height: 300px;
  border: 2px dashed #ddd;
  border-radius: 4px;
  padding: 16px;
  background: #fafafa;
}

.canvas-drop-zone.drag-over {
  border-color: #2979ff;
  background: #e6f0ff;
}

.canvas-placeholder {
  text-align: center;
  color: #999;
  padding: 60px 20px;
}

.canvas-component {
  background: #fff;
  border: 1px solid #e0e0e0;
  border-radius: 4px;
  margin-bottom: 12px;
  overflow: hidden;
  transition: box-shadow 0.2s;
}

.canvas-component.selected {
  border-color: #2979ff;
  box-shadow: 0 0 0 2px #2979ff33;
}

.comp-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 8px 12px;
  background: #f5f5f5;
  border-bottom: 1px solid #e8e8e8;
}

.comp-label {
  font-size: 13px;
  font-weight: bold;
  color: #333;
}

.comp-actions {
  display: flex;
  gap: 4px;
}

.comp-preview {
  padding: 12px;
  pointer-events: none;
}

.preview-search .el-input {
  width: 200px;
}

.preview-table .el-table {
  width: 100%;
}

.preview-detail .detail-row {
  display: flex;
  gap: 8px;
  padding: 4px 0;
}

.preview-detail .detail-label {
  color: #999;
  width: 60px;
}

.preview-stat .stat-number {
  font-size: 24px;
  font-weight: bold;
  color: #2979ff;
}

.preview-stat .stat-label {
  font-size: 12px;
  color: #999;
}

.component-property-panel {
  margin-top: 16px;
  padding: 12px;
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
}

.component-property-panel h4 {
  margin-bottom: 12px;
  font-size: 14px;
}
</style>
