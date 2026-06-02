<template>
  <div class="approval-center">
    <el-container>
      <el-header class="header">
        <div class="logo">
          <el-button link @click="$router.push('/')">
            <el-icon><ArrowLeft /></el-icon>
          </el-button>
          <span>审批中心</span>
        </div>
      </el-header>

      <el-main class="main-content">
        <el-tabs v-model="activeTab" @tab-change="onTabChange">
          <el-tab-pane label="待办任务" name="todo">
            <el-alert
              v-if="todoCount > 0"
              :title="`您有 ${todoCount} 条待办任务`"
              type="warning"
              :closable="false"
              show-icon
              class="todo-alert"
            />
            <el-table :data="todoList" v-loading="loading" stripe border>
              <el-table-column type="index" width="50" />
              <el-table-column prop="workflow_name" label="流程名称" width="150" />
              <el-table-column prop="node_name" label="当前节点" width="120">
                <template #default="scope">
                  <el-tag size="small" type="warning">{{ scope.row.node_name }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="record_summary" label="记录摘要" min-width="200" />
              <el-table-column prop="entity_name" label="关联实体" width="120">
                <template #default="scope">
                  <el-tag size="small">{{ entityLabel(scope.row.entity_name) }}</el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="created_at" label="到达时间" width="160">
                <template #default="scope">
                  {{ formatTime(scope.row.created_at) }}
                </template>
              </el-table-column>
              <el-table-column label="操作" width="180" fixed="right">
                <template #default="scope">
                  <el-button type="success" size="small" @click="openApprove(scope.row, 'approve')">通过</el-button>
                  <el-button type="danger" size="small" @click="openApprove(scope.row, 'reject')">驳回</el-button>
                </template>
              </el-table-column>
            </el-table>
            <el-pagination
              v-if="todoPagination.total > 0"
              class="pagination"
              v-model:current-page="todoPage"
              v-model:page-size="pageSize"
              :total="todoPagination.total"
              layout="total, prev, pager, next"
              @current-change="loadTodo"
            />
            <el-empty v-if="!loading && todoList.length === 0" description="暂无待办任务" />
          </el-tab-pane>

          <el-tab-pane label="已办任务" name="done">
            <el-table :data="doneList" v-loading="loading" stripe border>
              <el-table-column type="index" width="50" />
              <el-table-column prop="workflow_name" label="流程名称" width="150" />
              <el-table-column prop="node_id" label="节点" width="120" />
              <el-table-column prop="action" label="操作" width="100">
                <template #default="scope">
                  <el-tag :type="scope.row.action === 'approve' ? 'success' : 'danger'" size="small">
                    {{ scope.row.action === 'approve' ? '通过' : scope.row.action === 'reject' ? '驳回' : scope.row.action }}
                  </el-tag>
                </template>
              </el-table-column>
              <el-table-column prop="comment" label="审批意见" min-width="200">
                <template #default="scope">
                  {{ scope.row.comment || '-' }}
                </template>
              </el-table-column>
              <el-table-column prop="handled_at" label="处理时间" width="160">
                <template #default="scope">
                  {{ formatTime(scope.row.handled_at) }}
                </template>
              </el-table-column>
            </el-table>
            <el-pagination
              v-if="donePagination.total > 0"
              class="pagination"
              v-model:current-page="donePage"
              v-model:page-size="pageSize"
              :total="donePagination.total"
              layout="total, prev, pager, next"
              @current-change="loadDone"
            />
            <el-empty v-if="!loading && doneList.length === 0" description="暂无已办任务" />
          </el-tab-pane>
        </el-tabs>
      </el-main>
    </el-container>

    <!-- 审批弹窗 -->
    <el-dialog v-model="approveVisible" :title="approveTitle" width="500px">
      <el-form :model="approveForm" label-width="80px">
        <el-form-item label="操作">
          <el-radio-group v-model="approveForm.action">
            <el-radio-button label="approve">通过</el-radio-button>
            <el-radio-button label="reject">驳回</el-radio-button>
          </el-radio-group>
        </el-form-item>
        <el-form-item label="审批意见">
          <el-input
            v-model="approveForm.comment"
            type="textarea"
            :rows="4"
            placeholder="请输入审批意见（可选）"
          />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="approveVisible = false">取消</el-button>
        <el-button type="primary" @click="submitApprove">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted, computed } from 'vue';
import { ArrowLeft } from '@element-plus/icons-vue';
import { ElMessage } from 'element-plus';
import { getTodoList, getDoneList, transition } from '../../api/workflow';

const activeTab = ref('todo');
const loading = ref(false);
const todoList = ref([]);
const doneList = ref([]);
const todoPage = ref(1);
const donePage = ref(1);
const pageSize = ref(10);
const todoPagination = ref({ total: 0, totalPages: 0 });
const donePagination = ref({ total: 0, totalPages: 0 });

const approveVisible = ref(false);
const approveForm = ref({ action: 'approve', comment: '' });
const currentTask = ref(null);

const todoCount = computed(() => todoPagination.value.total || 0);
const approveTitle = computed(() => approveForm.value.action === 'approve' ? '审批通过' : '审批驳回');

onMounted(() => {
  loadTodo();
});

function onTabChange(tab) {
  if (tab === 'todo') loadTodo();
  if (tab === 'done') loadDone();
}

async function loadTodo() {
  loading.value = true;
  try {
    const result = await getTodoList(todoPage.value, pageSize.value);
    todoList.value = result.list || [];
    todoPagination.value = result.pagination || { total: 0 };
  } catch (err) {
    ElMessage.error('加载待办失败: ' + err.message);
  } finally {
    loading.value = false;
  }
}

async function loadDone() {
  loading.value = true;
  try {
    const result = await getDoneList(donePage.value, pageSize.value);
    doneList.value = result.list || [];
    donePagination.value = result.pagination || { total: 0 };
  } catch (err) {
    ElMessage.error('加载已办失败: ' + err.message);
  } finally {
    loading.value = false;
  }
}

function openApprove(task, defaultAction) {
  currentTask.value = task;
  approveForm.value = { action: defaultAction, comment: '' };
  approveVisible.value = true;
}

async function submitApprove() {
  if (!currentTask.value) return;
  try {
    await transition({
      instanceId: currentTask.value.instance_id,
      action: approveForm.value.action,
      comment: approveForm.value.comment
    });
    approveVisible.value = false;
    ElMessage.success('审批操作成功');
    loadTodo();
    if (activeTab.value === 'done') loadDone();
  } catch (err) {
    ElMessage.error('审批失败: ' + err.message);
  }
}

function entityLabel(name) {
  const map = {
    purchase_order: '采购订单',
    sale_order: '销售订单',
    purchase_in: '采购入库',
    sale_out: '销售出库'
  };
  return map[name] || name;
}

function formatTime(str) {
  if (!str) return '-';
  const d = new Date(str);
  return d.toLocaleString('zh-CN');
}
</script>

<style scoped>
.approval-center {
  height: 100vh;
}

.header {
  background: #001529;
  color: #fff;
  display: flex;
  align-items: center;
}

.logo {
  display: flex;
  align-items: center;
  gap: 12px;
  font-size: 16px;
}

.main-content {
  background: #f5f5f5;
  padding: 16px;
}

.todo-alert {
  margin-bottom: 16px;
}

.pagination {
  margin-top: 16px;
  justify-content: flex-end;
}
</style>
