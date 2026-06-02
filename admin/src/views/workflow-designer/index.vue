<template>
  <div class="workflow-designer">
    <el-container>
      <el-header class="header">
        <div class="logo">
          <el-button link @click="$router.push('/')">
            <el-icon><ArrowLeft /></el-icon>
          </el-button>
          <span>流程设计器</span>
        </div>
        <div class="actions">
          <el-button type="primary" @click="showCreateDialog = true">
            <el-icon><Plus /></el-icon>新建流程
          </el-button>
          <el-button type="primary" @click="saveWorkflow">
            <el-icon><Check /></el-icon>保存流程
          </el-button>
          <el-button type="success" @click="handlePublish">
            <el-icon><Refresh /></el-icon>发布
          </el-button>
          <el-button @click="refresh">
            <el-icon><Refresh /></el-icon>刷新
          </el-button>
        </div>
      </el-header>
      
      <el-container class="main-container">
        <!-- 左侧流程列表 -->
        <el-aside width="240px" class="workflow-sidebar">
          <div class="sidebar-header">流程列表</div>
          <el-scrollbar class="workflow-list">
            <div
              v-for="wf in workflows"
              :key="wf.workflow_code"
              class="workflow-item"
              :class="{ active: currentWorkflow?.workflow_code === wf.workflow_code }"
            >
              <div class="workflow-item-main" @click="selectWorkflow(wf)">
                <el-icon><Connection /></el-icon>
                <span class="workflow-name">{{ wf.workflow_name }}</span>
                <el-tag size="small" :type="wf.is_enabled ? 'success' : 'info'" class="workflow-status">
                  {{ wf.is_enabled ? '启用' : '停用' }}
                </el-tag>
              </div>
              <el-button link type="danger" size="small" @click.stop="handleDeleteWorkflow(wf)">删除</el-button>
            </div>
          </el-scrollbar>
        </el-aside>
        
        <!-- 中间画布区 -->
        <el-main class="canvas-main">
          <div v-if="currentWorkflow" class="canvas-container">
            <div class="workflow-info">
              <h3>{{ currentWorkflow.workflow_name }}</h3>
              <el-tag size="small">{{ currentWorkflow.entity_name }}</el-tag>
            </div>
            
            <div class="flow-editor">
              <div class="node-section">
                <h4>节点配置</h4>
                <el-table :data="flowNodes" border size="small">
                  <el-table-column prop="id" label="节点ID" width="100" />
                  <el-table-column prop="name" label="节点名称" width="120">
                    <template #default="scope">
                      <el-input v-model="scope.row.name" size="small" />
                    </template>
                  </el-table-column>
                  <el-table-column prop="type" label="类型" width="100">
                    <template #default="scope">
                      <el-select v-model="scope.row.type" size="small">
                        <el-option label="开始" value="start" />
                        <el-option label="审批" value="approval" />
                        <el-option label="结束" value="end" />
                      </el-select>
                    </template>
                  </el-table-column>
                  <el-table-column label="审批人" width="150">
                    <template #default="scope">
                      <el-select v-if="scope.row.type === 'approval'" v-model="scope.row.assigneeType" size="small" placeholder="类型">
                        <el-option label="角色" value="role" />
                        <el-option label="用户" value="user" />
                      </el-select>
                    </template>
                  </el-table-column>
                  <el-table-column label="值" width="120">
                    <template #default="scope">
                      <el-input v-if="scope.row.type === 'approval'" v-model="scope.row.assigneeValue" size="small" placeholder="如: manager" />
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="80">
                    <template #default="scope">
                      <el-button link type="danger" size="small" @click="deleteNode(scope.$index)">删除</el-button>
                    </template>
                  </el-table-column>
                </el-table>
                <el-button style="margin-top: 8px" size="small" @click="addNode">
                  <el-icon><Plus /></el-icon>添加节点
                </el-button>
              </div>
              
              <div class="transition-section">
                <h4>流转规则</h4>
                <el-table :data="flowTransitions" border size="small">
                  <el-table-column prop="from" label="从" width="120">
                    <template #default="scope">
                      <el-select v-model="scope.row.from" size="small">
                        <el-option v-for="n in flowNodes" :key="n.id" :label="n.name" :value="n.id" />
                      </el-select>
                    </template>
                  </el-table-column>
                  <el-table-column prop="to" label="到" width="120">
                    <template #default="scope">
                      <el-select v-model="scope.row.to" size="small">
                        <el-option v-for="n in flowNodes" :key="n.id" :label="n.name" :value="n.id" />
                      </el-select>
                    </template>
                  </el-table-column>
                  <el-table-column prop="action" label="动作" width="120">
                    <template #default="scope">
                      <el-input v-model="scope.row.action" size="small" />
                    </template>
                  </el-table-column>
                  <el-table-column prop="name" label="显示名" width="120">
                    <template #default="scope">
                      <el-input v-model="scope.row.name" size="small" />
                    </template>
                  </el-table-column>
                  <el-table-column label="操作" width="80">
                    <template #default="scope">
                      <el-button link type="danger" size="small" @click="deleteTransition(scope.$index)">删除</el-button>
                    </template>
                  </el-table-column>
                </el-table>
                <el-button style="margin-top: 8px" size="small" @click="addTransition">
                  <el-icon><Plus /></el-icon>添加流转
                </el-button>
              </div>
              
              <div class="flow-preview">
                <h4>流程预览</h4>
                <div class="flow-chart">
                  <div v-for="(node, index) in flowNodes" :key="node.id" class="flow-node" :class="node.type">
                    <div class="node-content">
                      <div class="node-name">{{ node.name }}</div>
                      <div class="node-type">{{ node.type === 'start' ? '开始' : node.type === 'approval' ? '审批' : '结束' }}</div>
                    </div>
                    <div v-if="index < flowNodes.length - 1" class="node-arrow">↓</div>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <el-empty v-else description="请从左侧选择一个流程" />
        </el-main>
      </el-container>
    </el-container>

    <!-- 新建流程对话框 -->
    <el-dialog v-model="showCreateDialog" title="新建流程" width="500px">
      <el-form :model="newWorkflow" label-width="100px">
        <el-form-item label="流程编码" required>
          <el-input v-model="newWorkflow.workflow_code" placeholder="如: purchase_approval" />
        </el-form-item>
        <el-form-item label="流程名称" required>
          <el-input v-model="newWorkflow.workflow_name" placeholder="如: 采购审批流程" />
        </el-form-item>
        <el-form-item label="关联实体" required>
          <el-input v-model="newWorkflow.entity_name" placeholder="如: purchase_order" />
        </el-form-item>
        <el-form-item label="描述">
          <el-input v-model="newWorkflow.description" type="textarea" :rows="3" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="showCreateDialog = false">取消</el-button>
        <el-button type="primary" @click="createWorkflow">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { Connection, ArrowLeft, Plus, Check, Refresh } from '@element-plus/icons-vue';
import { ElMessage, ElMessageBox } from 'element-plus';
import {
  getWorkflows, getWorkflow, createWorkflow as apiCreateWorkflow,
  updateWorkflow, deleteWorkflow as apiDeleteWorkflow, publishWorkflow
} from '../../api/designer';

const workflows = ref([]);
const currentWorkflow = ref(null);
const flowNodes = ref([]);
const flowTransitions = ref([]);
const showCreateDialog = ref(false);
const newWorkflow = ref({ workflow_code: '', workflow_name: '', entity_name: '', description: '' });

onMounted(() => {
  refresh();
});

async function refresh() {
  try {
    workflows.value = await getWorkflows();
  } catch (err) {
    ElMessage.error('加载流程失败: ' + err.message);
  }
}

async function selectWorkflow(wf) {
  try {
    const data = await getWorkflow(wf.id);
    currentWorkflow.value = { ...data };

    const flowConfig = data.flow_config || {};
    if (typeof flowConfig === 'string') {
      try {
        const parsed = JSON.parse(flowConfig);
        flowNodes.value = parsed.nodes || [];
        flowTransitions.value = parsed.transitions || [];
      } catch {
        flowNodes.value = [];
        flowTransitions.value = [];
      }
    } else {
      flowNodes.value = flowConfig.nodes || [];
      flowTransitions.value = flowConfig.transitions || [];
    }
  } catch (err) {
    ElMessage.error('加载流程详情失败: ' + err.message);
    flowNodes.value = [];
    flowTransitions.value = [];
  }
}

function addNode() {
  const ids = flowNodes.value.map(n => n.id);
  let newId = 'node_' + (flowNodes.value.length + 1);
  while (ids.includes(newId)) {
    newId = 'node_' + (Math.floor(Math.random() * 1000));
  }

  flowNodes.value.push({
    id: newId,
    name: '新节点',
    type: 'approval',
    assigneeType: 'role',
    assigneeValue: ''
  });
}

function deleteNode(index) {
  flowNodes.value.splice(index, 1);
}

function addTransition() {
  flowTransitions.value.push({
    from: flowNodes.value[0]?.id || '',
    to: flowNodes.value[1]?.id || '',
    action: 'submit',
    name: '提交'
  });
}

function deleteTransition(index) {
  flowTransitions.value.splice(index, 1);
}

async function saveWorkflow() {
  if (!currentWorkflow.value) return;

  try {
    await updateWorkflow(currentWorkflow.value.id, {
      workflow_name: currentWorkflow.value.workflow_name,
      flow_config: { nodes: flowNodes.value, transitions: flowTransitions.value },
      is_enabled: !!currentWorkflow.value.is_enabled
    });

    ElMessage.success('流程保存成功');
    refresh();
  } catch (err) {
    ElMessage.error('保存失败: ' + err.message);
  }
}

async function handlePublish() {
  try {
    await publishWorkflow(currentWorkflow.value.id);
    ElMessage.success('流程发布成功');
    refresh();
  } catch (err) {
    ElMessage.error('发布失败: ' + err.message);
  }
}

async function createWorkflow() {
  try {
    await apiCreateWorkflow({
      workflow_code: newWorkflow.value.workflow_code,
      workflow_name: newWorkflow.value.workflow_name,
      entity_name: newWorkflow.value.entity_name,
      description: newWorkflow.value.description,
      flow_config: { nodes: [], transitions: [] }
    });
    showCreateDialog.value = false;
    newWorkflow.value = { workflow_code: '', workflow_name: '', entity_name: '', description: '' };
    ElMessage.success('流程创建成功');
    refresh();
  } catch (err) {
    ElMessage.error('创建失败: ' + err.message);
  }
}

async function handleDeleteWorkflow(wf) {
  try {
    await ElMessageBox.confirm(`确定删除流程 "${wf.workflow_name}" 吗？`, '提示', { type: 'warning' });
    await apiDeleteWorkflow(wf.id);
    ElMessage.success('删除成功');
    if (currentWorkflow.value?.id === wf.id) currentWorkflow.value = null;
    refresh();
  } catch (err) {
    if (err !== 'cancel') ElMessage.error('删除失败: ' + err.message);
  }
}
</script>

<style scoped>
.workflow-designer {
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

.workflow-sidebar {
  background: #fff;
  border-right: 1px solid #e8e8e8;
}

.sidebar-header {
  padding: 12px 16px;
  font-weight: bold;
  border-bottom: 1px solid #e8e8e8;
}

.workflow-list {
  height: calc(100% - 40px);
}

.workflow-item {
  display: flex;
  align-items: center;
  padding: 10px 16px;
  border-bottom: 1px solid #f5f5f5;
  gap: 4px;
}

.workflow-item-main {
  display: flex;
  align-items: center;
  flex: 1;
  gap: 8px;
  cursor: pointer;
}

.workflow-item:hover {
  background: #e6f0ff;
}

.workflow-item.active {
  background: #2979ff;
  color: #fff;
}

.workflow-name {
  flex: 1;
  font-size: 13px;
}

.workflow-status {
  transform: scale(0.85);
}

.canvas-main {
  background: #f5f5f5;
  padding: 16px;
}

.canvas-container {
  background: #fff;
  border-radius: 4px;
  padding: 16px;
  min-height: 100%;
}

.workflow-info {
  display: flex;
  align-items: center;
  gap: 12px;
  margin-bottom: 16px;
}

.flow-editor {
  display: flex;
  flex-direction: column;
  gap: 24px;
}

.node-section, .transition-section {
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  padding: 12px;
}

.node-section h4, .transition-section h4, .flow-preview h4 {
  margin-bottom: 12px;
  font-size: 14px;
  color: #333;
}

.flow-preview {
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  padding: 12px;
}

.flow-chart {
  display: flex;
  flex-direction: column;
  align-items: center;
  gap: 8px;
}

.flow-node {
  width: 160px;
  padding: 12px;
  border-radius: 8px;
  text-align: center;
  border: 2px solid #ddd;
}

.flow-node.start {
  background: #e6f0ff;
  border-color: #2979ff;
}

.flow-node.approval {
  background: #fff0e6;
  border-color: #f3a73f;
}

.flow-node.end {
  background: #e6fff0;
  border-color: #18bc37;
}

.node-name {
  font-weight: bold;
  font-size: 14px;
}

.node-type {
  font-size: 12px;
  color: #666;
  margin-top: 4px;
}

.node-arrow {
  font-size: 20px;
  color: #999;
}
</style>
