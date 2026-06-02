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
        <!-- 左侧页面列表 -->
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
  </div>
</template>

<script setup>
import { ref, onMounted, watch } from 'vue';
import { Document, Plus, Refresh, ArrowLeft } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  getPages, getPage, createPage as apiCreatePage,
  updatePage, deletePage as apiDeletePage, publishPage
} from '../../api/designer';
import { getEntities } from '../../api/designer';

const pages = ref([]);
const entities = ref([]);
const currentPage = ref(null);
const activeTab = ref('basic');
const showCreateDialog = ref(false);
const newPage = ref({ page_code: '', page_name: '', page_type: 'list', entity_name: '' });

const listConfig = ref({ showSearch: true, pageSize: 20, columns: [] });
const pageFields = ref([]);
const pageJson = ref('');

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

    // 解析列表配置
    if (data.list_config && typeof data.list_config === 'object') {
      listConfig.value = data.list_config;
    } else if (data.list_config) {
      try { listConfig.value = JSON.parse(data.list_config); } catch {}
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
    await publishPage(currentPage.value.id);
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
</style>
