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
            
            <el-tabs v-model="workflowActiveTab">
              <el-tab-pane label="设计" name="design">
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
              
              <div class="flow-canvas-area" ref="canvasRef">
                <h4>画布（拖拽节点调整位置，点击节点编辑属性）</h4>
                <div class="flow-canvas">
                  <svg class="connections-layer">
                    <defs>
                      <marker id="arrowhead" markerWidth="10" markerHeight="7" refX="9" refY="3.5" orient="auto">
                        <polygon points="0 0, 10 3.5, 0 7" fill="#999" />
                      </marker>
                    </defs>
                    <path
                      v-for="(conn, idx) in connections"
                      :key="idx"
                      :d="conn.path"
                      class="connection-line"
                      marker-end="url(#arrowhead)"
                    />
                  </svg>
                  <div
                    v-for="node in flowNodes"
                    :key="node.id"
                    class="flow-node-card"
                    :class="[node.type, { selected: selectedNode?.id === node.id }]"
                    :style="{ left: (node.x || 0) + 'px', top: (node.y || 0) + 'px' }"
                    @mousedown.stop="onNodeDragStart($event, node)"
                    @click.stop="selectNode(node)"
                  >
                    <div class="node-title">{{ node.name }}</div>
                    <div class="node-meta">{{ nodeTypeLabel(node.type) }}</div>
                    <div v-if="node.assigneeType && node.assigneeValue" class="node-assignee">
                      {{ node.assigneeType }}: {{ node.assigneeValue }}
                    </div>
                  </div>
                </div>
              </div>
              
                  <div v-if="selectedNode" class="node-property-panel">
                    <h4>节点属性: {{ selectedNode.name }}</h4>
                    <el-form :model="selectedNode" label-width="100px" size="small">
                      <el-form-item label="节点名称">
                        <el-input v-model="selectedNode.name" @change="onNodeChange" />
                      </el-form-item>
                      <el-form-item label="节点类型">
                        <el-select v-model="selectedNode.type" @change="onNodeChange">
                          <el-option label="开始" value="start" />
                          <el-option label="审批" value="approval" />
                          <el-option label="结束" value="end" />
                        </el-select>
                      </el-form-item>
                      <el-form-item v-if="selectedNode.type === 'approval'" label="审批类型">
                        <el-select v-model="selectedNode.assigneeType">
                          <el-option label="角色" value="role" />
                          <el-option label="用户" value="user" />
                        </el-select>
                      </el-form-item>
                      <el-form-item v-if="selectedNode.type === 'approval'" label="审批值">
                        <el-input v-model="selectedNode.assigneeValue" placeholder="如: manager" @change="onNodeChange" />
                      </el-form-item>
                      <el-form-item>
                        <el-button type="danger" size="small" @click="deleteSelectedNode">删除节点</el-button>
                      </el-form-item>
                    </el-form>
                  </div>
                </div>
              </el-tab-pane>
              
              <el-tab-pane label="版本历史" name="versions">
                <version-history
                  v-if="currentWorkflow"
                  object-type="workflow"
                  :object-code="currentWorkflow.workflow_code"
                  @rollback="onVersionRollback"
                />
              </el-tab-pane>
            </el-tabs>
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
import VersionHistory from '../../components/VersionHistory.vue';
import {
  getWorkflows, getWorkflow, createWorkflow as apiCreateWorkflow,
  updateWorkflow, deleteWorkflow as apiDeleteWorkflow, publishWorkflow
} from '../../api/designer';

const workflows = ref([]);
const currentWorkflow = ref(null);
const flowNodes = ref([]);
const flowTransitions = ref([]);
const showCreateDialog = ref(false);
const workflowActiveTab = ref('design');
const newWorkflow = ref({ workflow_code: '', workflow_name: '', entity_name: '', description: '' });

function onVersionRollback() {
  if (currentWorkflow.value) {
    selectWorkflow(currentWorkflow.value);
  }
}
const selectedNode = ref(null);
const canvasRef = ref(null);
const draggingNode = ref(null);
const dragOffset = ref({ x: 0, y: 0 });

// 节点尺寸常量
const NODE_W = 140;
const NODE_H = 80;

// 计算 SVG 连线
const connections = computed(() => {
  const list = [];
  for (const trans of flowTransitions.value) {
    const from = flowNodes.value.find(n => n.id === trans.from);
    const to = flowNodes.value.find(n => n.id === trans.to);
    if (!from || !to) continue;
    const fx = (from.x || 0) + NODE_W / 2;
    const fy = (from.y || 0) + NODE_H;
    const tx = (to.x || 0) + NODE_W / 2;
    const ty = (to.y || 0);
    // 贝塞尔曲线
    const path = `M ${fx} ${fy} C ${fx} ${fy + 40}, ${tx} ${ty - 40}, ${tx} ${ty}`;
    list.push({ from: trans.from, to: trans.to, path });
  }
  return list;
});

function nodeTypeLabel(type) {
  return type === 'start' ? '开始' : type === 'approval' ? '审批' : '结束';
}

function selectNode(node) {
  selectedNode.value = node;
}

function onNodeChange() {
  // 节点属性修改后同步到表格数据（flowNodes 已是响应式）
}

function deleteSelectedNode() {
  if (!selectedNode.value) return;
  const idx = flowNodes.value.findIndex(n => n.id === selectedNode.value.id);
  if (idx > -1) {
    flowNodes.value.splice(idx, 1);
    // 删除关联的流转
    flowTransitions.value = flowTransitions.value.filter(
      t => t.from !== selectedNode.value.id && t.to !== selectedNode.value.id
    );
    selectedNode.value = null;
  }
}

function onNodeDragStart(e, node) {
  draggingNode.value = node;
  dragOffset.value = {
    x: e.clientX - (node.x || 0),
    y: e.clientY - (node.y || 0)
  };
  document.addEventListener('mousemove', onNodeDrag);
  document.addEventListener('mouseup', onNodeDragEnd);
}

function onNodeDrag(e) {
  if (!draggingNode.value) return;
  draggingNode.value.x = e.clientX - dragOffset.value.x;
  draggingNode.value.y = e.clientY - dragOffset.value.y;
}

function onNodeDragEnd() {
  draggingNode.value = null;
  document.removeEventListener('mousemove', onNodeDrag);
  document.removeEventListener('mouseup', onNodeDragEnd);
}

function ensureNodePositions() {
  flowNodes.value.forEach((node, idx) => {
    if (node.x == null) {
      node.x = 40 + (idx % 3) * 200;
      node.y = 40 + Math.floor(idx / 3) * 140;
    }
  });
}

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
    selectedNode.value = null;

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
    ensureNodePositions();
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
  const idx = flowNodes.value.length;
  flowNodes.value.push({
    id: newId,
    name: '新节点',
    type: 'approval',
    assigneeType: 'role',
    assigneeValue: '',
    x: 40 + (idx % 3) * 200,
    y: 40 + Math.floor(idx / 3) * 140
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

.node-section h4, .transition-section h4, .flow-canvas-area h4 {
  margin-bottom: 12px;
  font-size: 14px;
  color: #333;
}

.flow-canvas-area {
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  padding: 12px;
}

.flow-canvas {
  position: relative;
  width: 100%;
  height: 420px;
  background: #fafafa;
  border: 1px dashed #ddd;
  border-radius: 4px;
  overflow: hidden;
}

.connections-layer {
  position: absolute;
  top: 0;
  left: 0;
  width: 100%;
  height: 100%;
  pointer-events: none;
  z-index: 1;
}

.connection-line {
  fill: none;
  stroke: #999;
  stroke-width: 2;
}

.flow-node-card {
  position: absolute;
  width: 140px;
  padding: 10px;
  border-radius: 8px;
  text-align: center;
  border: 2px solid #ddd;
  background: #fff;
  cursor: grab;
  user-select: none;
  z-index: 2;
  box-shadow: 0 2px 6px rgba(0,0,0,0.08);
}

.flow-node-card:active {
  cursor: grabbing;
}

.flow-node-card.selected {
  box-shadow: 0 0 0 3px #2979ff33, 0 4px 12px rgba(0,0,0,0.15);
}

.flow-node-card.start {
  background: #e6f0ff;
  border-color: #2979ff;
}

.flow-node-card.approval {
  background: #fff0e6;
  border-color: #f3a73f;
}

.flow-node-card.end {
  background: #e6fff0;
  border-color: #18bc37;
}

.node-title {
  font-weight: bold;
  font-size: 13px;
}

.node-meta {
  font-size: 11px;
  color: #666;
  margin-top: 4px;
}

.node-assignee {
  font-size: 10px;
  color: #999;
  margin-top: 4px;
}

.node-property-panel {
  border: 1px solid #e8e8e8;
  border-radius: 4px;
  padding: 12px;
  background: #fff;
}
</style>
