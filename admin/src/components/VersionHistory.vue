<template>
  <div class="version-history">
    <div class="version-toolbar">
      <el-button size="small" @click="loadVersions">
        <el-icon><Refresh /></el-icon>刷新
      </el-button>
      <el-button type="primary" size="small" @click="showSaveDialog = true">
        <el-icon><Plus /></el-icon>保存版本
      </el-button>
    </div>
    
    <el-timeline v-if="versions.length">
      <el-timeline-item
        v-for="v in versions"
        :key="v.id"
        :type="v.id === currentId ? 'primary' : ''"
        :timestamp="formatTime(v.created_at)"
      >
        <div class="version-item">
          <div class="version-header">
            <span class="version-name">{{ v.version_name }}</span>
            <el-tag size="small" type="info">#{{ v.version_no }}</el-tag>
          </div>
          <div v-if="v.change_summary" class="version-summary">{{ v.change_summary }}</div>
          <div class="version-actions">
            <el-button link size="small" @click="handleRollback(v)">回滚</el-button>
            <el-button link type="danger" size="small" @click="handleDelete(v)">删除</el-button>
          </div>
        </div>
      </el-timeline-item>
    </el-timeline>
    <el-empty v-else description="暂无历史版本" />
    
    <!-- 保存版本对话框 -->
    <el-dialog v-model="showSaveDialog" title="保存版本快照" width="400px">
      <el-form :model="saveForm" label-width="80px">
        <el-form-item label="版本名称">
          <el-input v-model="saveForm.versionName" placeholder="如: v1.0 初始版本" />
        </el-form-item>
        <el-form-item label="变更摘要">
          <el-input v-model="saveForm.changeSummary" type="textarea" :rows="3" placeholder="描述本次变更内容" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showSaveDialog = false">取消</el-button>
        <el-button type="primary" @click="handleSave">保存</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, watch } from 'vue';
import { Refresh, Plus } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  createSnapshot, getVersions, rollbackVersion, deleteVersion
} from '../api/designer';

const props = defineProps({
  objectType: { type: String, required: true },
  objectCode: { type: String, required: true }
});

const emit = defineEmits(['rollback']);

const versions = ref([]);
const showSaveDialog = ref(false);
const saveForm = ref({ versionName: '', changeSummary: '' });
const currentId = ref(0);

watch(() => props.objectCode, (code) => {
  if (code) loadVersions();
}, { immediate: true });

async function loadVersions() {
  try {
    versions.value = await getVersions(props.objectType, props.objectCode);
  } catch (err) {
    ElMessage.error('加载版本失败: ' + err.message);
  }
}

async function handleSave() {
  try {
    await createSnapshot({
      objectType: props.objectType,
      objectCode: props.objectCode,
      versionName: saveForm.value.versionName,
      changeSummary: saveForm.value.changeSummary
    });
    showSaveDialog.value = false;
    saveForm.value = { versionName: '', changeSummary: '' };
    ElMessage.success('版本保存成功');
    loadVersions();
  } catch (err) {
    ElMessage.error('保存失败: ' + err.message);
  }
}

async function handleRollback(v) {
  try {
    await ElMessageBox.confirm(
      `确定要回滚到 "${v.version_name}" 吗？当前数据将被覆盖。`,
      '确认回滚',
      { type: 'warning' }
    );
    await rollbackVersion(v.id);
    ElMessage.success('回滚成功');
    emit('rollback');
    loadVersions();
  } catch (err) {
    if (err !== 'cancel') ElMessage.error('回滚失败: ' + err.message);
  }
}

async function handleDelete(v) {
  try {
    await ElMessageBox.confirm(`确定删除版本 "${v.version_name}" 吗？`, '提示', { type: 'warning' });
    await deleteVersion(v.id);
    ElMessage.success('删除成功');
    loadVersions();
  } catch (err) {
    if (err !== 'cancel') ElMessage.error('删除失败: ' + err.message);
  }
}

function formatTime(str) {
  if (!str) return '';
  const d = new Date(str);
  return d.toLocaleString('zh-CN');
}
</script>

<style scoped>
.version-history {
  padding: 8px;
}
.version-toolbar {
  display: flex;
  gap: 8px;
  margin-bottom: 16px;
}
.version-item {
  background: #fff;
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  padding: 10px;
}
.version-header {
  display: flex;
  align-items: center;
  gap: 8px;
  margin-bottom: 4px;
}
.version-name {
  font-weight: bold;
  font-size: 14px;
}
.version-summary {
  font-size: 12px;
  color: #666;
  margin-bottom: 8px;
}
.version-actions {
  display: flex;
  gap: 8px;
}
</style>
