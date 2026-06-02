<template>
  <div class="entity-designer">
    <el-container>
      <el-header class="header">
        <div class="logo">
          <el-button link @click="$router.push('/')">
            <el-icon><ArrowLeft /></el-icon>
          </el-button>
          <span>实体设计器</span>
        </div>
        <div class="actions">
          <el-button type="primary" @click="showCreateDialog = true">
            <el-icon><Plus /></el-icon>新建实体
          </el-button>
          <el-button @click="refresh">
            <el-icon><Refresh /></el-icon>刷新
          </el-button>
        </div>
      </el-header>
      
      <el-container class="main-container">
        <!-- 左侧实体列表 -->
        <el-aside width="260px" class="entity-sidebar">
          <div class="sidebar-header">实体列表</div>
          <el-input v-model="searchKeyword" placeholder="搜索实体" prefix-icon="Search" clearable class="search-input" />
          <el-scrollbar class="entity-list">
            <div
              v-for="entity in filteredEntities"
              :key="entity.entity_name"
              class="entity-item"
              :class="{ active: currentEntity?.entity_name === entity.entity_name }"
              @click="selectEntity(entity)"
            >
              <el-icon><Document /></el-icon>
              <span class="entity-name">{{ entity.display_name }}</span>
              <span class="entity-code">{{ entity.entity_name }}</span>
            </div>
          </el-scrollbar>
        </el-aside>
        
        <!-- 中间字段配置 -->
        <el-main class="field-main">
          <div v-if="currentEntity" class="field-container">
            <div class="entity-info-bar">
              <h3>{{ currentEntity.display_name }}</h3>
              <el-tag size="small">{{ currentEntity.entity_name }}</el-tag>
              <el-switch v-model="currentEntity.enable_workflow" active-text="启用流程" @change="saveEntity" />
            </div>
            
            <div class="field-toolbar">
              <el-button type="primary" size="small" @click="showAddField = true">
                <el-icon><Plus /></el-icon>添加字段
              </el-button>
              <el-button size="small" @click="saveAllFields">保存字段</el-button>
              <el-button type="success" size="small" @click="handlePublish">
                <el-icon><Refresh /></el-icon>发布
              </el-button>
            </div>
            
            <el-table ref="fieldTableRef" :data="fields" border stripe size="small" row-key="field_name">
              <el-table-column type="index" width="40" />
              <el-table-column prop="field_name" label="字段名" width="120" />
              <el-table-column prop="display_name" label="显示名" width="120">
                <template #default="scope">
                  <el-input v-model="scope.row.display_name" size="small" />
                </template>
              </el-table-column>
              <el-table-column prop="data_type" label="类型" width="100">
                <template #default="scope">
                  <el-select v-model="scope.row.data_type" size="small">
                    <el-option v-for="t in fieldTypes" :key="t.value" :label="t.label" :value="t.value" />
                  </el-select>
                </template>
              </el-table-column>
              <el-table-column label="校验" width="80">
                <template #default="scope">
                  <el-checkbox v-model="scope.row.is_required" />
                </template>
              </el-table-column>
              <el-table-column label="列表" width="60">
                <template #default="scope">
                  <el-checkbox v-model="scope.row.is_list_visible" />
                </template>
              </el-table-column>
              <el-table-column label="表单" width="60">
                <template #default="scope">
                  <el-checkbox v-model="scope.row.is_form_visible" />
                </template>
              </el-table-column>
              <el-table-column label="搜索" width="60">
                <template #default="scope">
                  <el-checkbox v-model="scope.row.is_searchable" />
                </template>
              </el-table-column>
              <el-table-column label="操作" width="80" fixed="right">
                <template #default="scope">
                  <el-button link type="danger" size="small" @click="deleteField(scope.row)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
          </div>
          <el-empty v-else description="请从左侧选择一个实体" />
        </el-main>
        
        <!-- 右侧属性面板 -->
        <el-aside v-if="currentEntity" width="320px" class="property-panel">
          <el-tabs v-model="rightActiveTab">
            <el-tab-pane label="属性" name="props">
              <el-form :model="currentEntity" label-width="80px" size="small">
                <el-form-item label="实体名称">
                  <el-input v-model="currentEntity.entity_name" disabled />
                </el-form-item>
                <el-form-item label="显示名称">
                  <el-input v-model="currentEntity.display_name" />
                </el-form-item>
                <el-form-item label="描述">
                  <el-input v-model="currentEntity.description" type="textarea" :rows="3" />
                </el-form-item>
                <el-form-item label="启用流程">
                  <el-switch v-model="currentEntity.enable_workflow" />
                </el-form-item>
                <el-form-item label="记录日志">
                  <el-switch v-model="currentEntity.enable_log" />
                </el-form-item>
                <el-form-item>
                  <el-button type="primary" size="small" @click="saveEntity">保存实体</el-button>
                </el-form-item>
              </el-form>
            </el-tab-pane>
            <el-tab-pane label="版本历史" name="versions">
              <version-history
                object-type="entity"
                :object-code="currentEntity.entity_name"
                @rollback="onVersionRollback"
              />
            </el-tab-pane>
          </el-tabs>
        </el-aside>
      </el-container>
    </el-container>
    
    <!-- 新建实体对话框 -->
    <el-dialog v-model="showCreateDialog" title="新建实体" width="500px">
      <el-form :model="newEntity" label-width="100px">
        <el-form-item label="实体编码" required>
          <el-input v-model="newEntity.entity_name" placeholder="如: purchase_order" />
        </el-form-item>
        <el-form-item label="显示名称" required>
          <el-input v-model="newEntity.display_name" placeholder="如: 采购订单" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="newEntity.description" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreateDialog = false">取消</el-button>
        <el-button type="primary" @click="createEntity">确定</el-button>
      </template>
    </el-dialog>
    
    <!-- 添加字段对话框 -->
    <el-dialog v-model="showAddField" title="添加字段" width="500px">
      <el-form :model="newField" label-width="100px">
        <el-form-item label="字段编码" required>
          <el-input v-model="newField.field_name" placeholder="如: order_no" />
        </el-form-item>
        <el-form-item label="显示名称" required>
          <el-input v-model="newField.display_name" placeholder="如: 订单编号" />
        </el-form-item>
        <el-form-item label="数据类型" required>
          <el-select v-model="newField.data_type" style="width: 100%">
            <el-option v-for="t in fieldTypes" :key="t.value" :label="t.label" :value="t.value" />
          </el-select>
        </el-form-item>
        <el-form-item label="必填">
          <el-switch v-model="newField.is_required" />
        </el-form-item>
        <el-form-item label="列表显示">
          <el-switch v-model="newField.is_list_visible" />
        </el-form-item>
        <el-form-item label="表单显示">
          <el-switch v-model="newField.is_form_visible" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showAddField = false">取消</el-button>
        <el-button type="primary" @click="addField">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, computed, onMounted, nextTick } from 'vue';
import { Document, Plus, Refresh, ArrowLeft, Search } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import Sortable from 'sortablejs';
import VersionHistory from '../../components/VersionHistory.vue';
import {
  getEntities, getEntity, createEntity as apiCreateEntity,
  updateEntity, deleteEntity as apiDeleteEntity, publishEntity,
  addField as apiAddField, updateField, deleteField as apiDeleteField
} from '../../api/designer';

const entities = ref([]);
const currentEntity = ref(null);
const fields = ref([]);
const searchKeyword = ref('');
const showCreateDialog = ref(false);
const showAddField = ref(false);
const loading = ref(false);

const newEntity = ref({ entity_name: '', display_name: '', description: '' });
const fieldTableRef = ref(null);
let sortableInstance = null;
const rightActiveTab = ref('props');
const newField = ref({ field_name: '', display_name: '', data_type: 'string', is_required: false, is_list_visible: true, is_form_visible: true });

function onVersionRollback() {
  // 回滚后重新加载实体
  if (currentEntity.value) {
    selectEntity(currentEntity.value);
  }
}

const fieldTypes = [
  { label: '文本', value: 'string' },
  { label: '长文本', value: 'text' },
  { label: '整数', value: 'integer' },
  { label: '小数', value: 'decimal' },
  { label: '布尔', value: 'boolean' },
  { label: '日期', value: 'date' },
  { label: '日期时间', value: 'datetime' },
  { label: '枚举', value: 'enum' },
  { label: '关联', value: 'reference' },
  { label: '文件', value: 'file' },
  { label: '图片', value: 'image' },
  { label: 'JSON', value: 'json' }
];

const filteredEntities = computed(() => {
  if (!searchKeyword.value) return entities.value;
  const kw = searchKeyword.value.toLowerCase();
  return entities.value.filter(e => 
    e.entity_name?.toLowerCase().includes(kw) || 
    e.display_name?.toLowerCase().includes(kw)
  );
});

onMounted(() => {
  refresh();
});

async function refresh() {
  loading.value = true;
  try {
    entities.value = await getEntities();
  } catch (err) {
    ElMessage.error('加载实体失败: ' + err.message);
  } finally {
    loading.value = false;
  }
}

async function selectEntity(entity) {
  loading.value = true;
  try {
    const data = await getEntity(entity.entity_name);
    currentEntity.value = { ...data };
    fields.value = data.fields || [];
    await nextTick();
    initFieldSortable();
  } catch (err) {
    ElMessage.error('加载字段失败: ' + err.message);
  } finally {
    loading.value = false;
  }
}

function initFieldSortable() {
  if (sortableInstance) sortableInstance.destroy();
  const tbody = fieldTableRef.value?.$el.querySelector('.el-table__body-wrapper tbody');
  if (!tbody) return;
  sortableInstance = Sortable.create(tbody, {
    handle: '.el-table__row',
    animation: 150,
    onEnd: async (evt) => {
      const { oldIndex, newIndex } = evt;
      if (oldIndex === newIndex) return;
      // 移动数组项
      const moved = fields.value.splice(oldIndex, 1)[0];
      fields.value.splice(newIndex, 0, moved);
      // 更新 sort_order
      fields.value.forEach((f, idx) => { f.sort_order = idx + 1; });
      // 批量保存排序
      try {
        for (const field of fields.value) {
          await updateField(currentEntity.value.entity_name, field.id, { sort_order: field.sort_order });
        }
        ElMessage.success('排序已保存');
      } catch (err) {
        ElMessage.error('排序保存失败: ' + err.message);
      }
    }
  });
}

async function saveEntity() {
  try {
    await updateEntity(currentEntity.value.entity_name, {
      display_name: currentEntity.value.display_name,
      description: currentEntity.value.description,
      enable_workflow: !!currentEntity.value.enable_workflow,
      enable_log: !!currentEntity.value.enable_log
    });
    ElMessage.success('保存成功');
    refresh();
  } catch (err) {
    ElMessage.error('保存失败: ' + err.message);
  }
}

async function createEntity() {
  try {
    await apiCreateEntity({
      entity_name: newEntity.value.entity_name,
      display_name: newEntity.value.display_name,
      description: newEntity.value.description,
      is_system: false,
      enable_workflow: false,
      enable_log: true
    });
    showCreateDialog.value = false;
    newEntity.value = { entity_name: '', display_name: '', description: '' };
    ElMessage.success('实体创建成功');
    refresh();
  } catch (err) {
    ElMessage.error('创建失败: ' + err.message);
  }
}

async function addField() {
  try {
    await apiAddField(currentEntity.value.entity_name, {
      field_name: newField.value.field_name,
      display_name: newField.value.display_name,
      data_type: newField.value.data_type,
      is_required: !!newField.value.is_required,
      is_list_visible: !!newField.value.is_list_visible,
      is_form_visible: !!newField.value.is_form_visible,
      is_searchable: true,
      sort_order: fields.value.length + 1
    });
    showAddField.value = false;
    newField.value = { field_name: '', display_name: '', data_type: 'string', is_required: false, is_list_visible: true, is_form_visible: true };
    ElMessage.success('字段添加成功');
    selectEntity(currentEntity.value);
  } catch (err) {
    ElMessage.error('添加失败: ' + err.message);
  }
}

async function deleteField(field) {
  try {
    await ElMessageBox.confirm(`确定要删除字段 "${field.display_name}" 吗？`, '提示', { type: 'warning' });
    await apiDeleteField(currentEntity.value.entity_name, field.id);
    ElMessage.success('删除成功');
    selectEntity(currentEntity.value);
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error('删除失败: ' + err.message);
    }
  }
}

async function saveAllFields() {
  try {
    for (const field of fields.value) {
      await updateField(currentEntity.value.entity_name, field.id, {
        display_name: field.display_name,
        data_type: field.data_type,
        is_required: !!field.is_required,
        is_list_visible: !!field.is_list_visible,
        is_form_visible: !!field.is_form_visible,
        is_searchable: !!field.is_searchable
      });
    }
    ElMessage.success('所有字段已保存');
  } catch (err) {
    ElMessage.error('保存失败: ' + err.message);
  }
}

async function handlePublish() {
  try {
    await publishEntity(currentEntity.value.entity_name);
    ElMessage.success('实体发布成功');
  } catch (err) {
    ElMessage.error('发布失败: ' + err.message);
  }
}
</script>

<style scoped>
.entity-designer {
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

.entity-sidebar {
  background: #fff;
  border-right: 1px solid #e8e8e8;
}

.sidebar-header {
  padding: 12px 16px;
  font-weight: bold;
  border-bottom: 1px solid #e8e8e8;
}

.search-input {
  padding: 8px;
}

.entity-list {
  height: calc(100% - 80px);
}

.entity-item {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  cursor: pointer;
  gap: 8px;
  border-bottom: 1px solid #f5f5f5;
}

.entity-item:hover {
  background: #e6f0ff;
}

.entity-item.active {
  background: #2979ff;
  color: #fff;
}

.entity-name {
  flex: 1;
  font-size: 13px;
}

.entity-code {
  font-size: 11px;
  color: #999;
}

.entity-item.active .entity-code {
  color: rgba(255,255,255,0.7);
}

.field-main {
  background: #f5f5f5;
  padding: 16px;
}

.field-container {
  background: #fff;
  border-radius: 4px;
  padding: 16px;
  min-height: 100%;
}

.entity-info-bar {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.field-toolbar {
  margin-bottom: 12px;
}

.property-panel {
  background: #fff;
  border-left: 1px solid #e8e8e8;
  padding: 16px;
}

.panel-title {
  font-weight: bold;
  margin-bottom: 16px;
  padding-bottom: 8px;
  border-bottom: 1px solid #e8e8e8;
}
</style>
