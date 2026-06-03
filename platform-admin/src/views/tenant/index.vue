<template>
  <div class="platform-admin">
    <el-header class="header">
      <div class="logo">lowERP 平台管理后台</div>
      <div class="user-info">
        <span>平台管理员</span>
        <el-button link @click="handleLogout">退出</el-button>
      </div>
    </el-header>

    <el-main class="main-content">
      <el-card>
        <template #header>
          <div class="card-header">
            <span>租户列表</span>
            <el-button type="primary" @click="openCreate">新增租户</el-button>
          </div>
        </template>

        <el-table :data="tenantList" v-loading="loading" stripe border>
          <el-table-column type="index" width="50" />
          <el-table-column prop="tenant_code" label="租户编码" width="120" />
          <el-table-column prop="tenant_name" label="租户名称" width="150" />
          <el-table-column prop="package_type" label="套餐" width="100">
            <template #default="scope">
              <el-tag :type="packageTypeTag(scope.row.package_type)" size="small">
                {{ packageTypeLabel(scope.row.package_type) }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="status" label="状态" width="90">
            <template #default="scope">
              <el-tag :type="scope.row.status === 'active' ? 'success' : 'info'" size="small">
                {{ scope.row.status === 'active' ? '启用' : '停用' }}
              </el-tag>
            </template>
          </el-table-column>
          <el-table-column prop="admin_email" label="管理员邮箱" min-width="160">
            <template #default="scope">{{ scope.row.admin_email || '-' }}</template>
          </el-table-column>
          <el-table-column prop="expire_date" label="到期日" width="120">
            <template #default="scope">{{ scope.row.expire_date || '-' }}</template>
          </el-table-column>
          <el-table-column prop="created_at" label="创建时间" width="160">
            <template #default="scope">{{ formatTime(scope.row.created_at) }}</template>
          </el-table-column>
          <el-table-column label="操作" width="220" fixed="right">
            <template #default="scope">
              <el-button link type="primary" @click="openEdit(scope.row)">编辑</el-button>
              <el-button link type="success" @click="handleBackup(scope.row)">备份</el-button>
              <el-button link :type="scope.row.status === 'active' ? 'danger' : 'success'" @click="toggleStatus(scope.row)">
                {{ scope.row.status === 'active' ? '停用' : '启用' }}
              </el-button>
            </template>
          </el-table-column>
        </el-table>

        <el-pagination
          v-if="pagination.total > 0"
          class="pagination"
          v-model:current-page="page"
          v-model:page-size="pageSize"
          :total="pagination.total"
          layout="total, prev, pager, next"
          @current-change="loadList"
        />
        <el-empty v-if="!loading && tenantList.length === 0" description="暂无租户数据" />
      </el-card>
    </el-main>

    <!-- 新增/编辑弹窗 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="500px">
      <el-form :model="form" :rules="rules" ref="formRef" label-width="100px">
        <el-form-item label="租户编码" prop="tenantCode">
          <el-input v-model="form.tenantCode" placeholder="仅限小写字母、数字和下划线" :disabled="isEdit" />
        </el-form-item>
        <el-form-item label="租户名称" prop="tenantName">
          <el-input v-model="form.tenantName" placeholder="请输入租户名称" />
        </el-form-item>
        <el-form-item label="套餐类型" prop="packageType">
          <el-select v-model="form.packageType" placeholder="请选择套餐" style="width: 100%">
            <el-option label="免费版" value="free" />
            <el-option label="标准版" value="standard" />
            <el-option label="专业版" value="pro" />
            <el-option label="企业版" value="enterprise" />
          </el-select>
        </el-form-item>
        <el-form-item label="到期日期" prop="expireDate">
          <el-date-picker v-model="form.expireDate" type="date" placeholder="选择到期日期" style="width: 100%" value-format="YYYY-MM-DD" />
        </el-form-item>
        <el-form-item label="管理员账号" prop="adminUsername" v-if="!isEdit">
          <el-input v-model="form.adminUsername" placeholder="默认 admin" />
        </el-form-item>
        <el-form-item label="初始密码" prop="adminPassword" v-if="!isEdit">
          <el-input v-model="form.adminPassword" placeholder="默认 123456" />
        </el-form-item>
        <el-form-item label="管理员账号" prop="adminUsername" v-if="isEdit">
          <el-input v-model="form.adminUsername" placeholder="管理员账号" />
        </el-form-item>
        <el-form-item label="修改密码" prop="adminPassword" v-if="isEdit">
          <el-input v-model="form.adminPassword" placeholder="留空则不修改密码" />
        </el-form-item>
        <el-form-item label="管理员邮箱" prop="adminEmail">
          <el-input v-model="form.adminEmail" placeholder="可选" />
        </el-form-item>
        <el-form-item label="管理员手机" prop="adminPhone">
          <el-input v-model="form.adminPhone" placeholder="可选" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitForm">确认</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage, ElMessageBox } from 'element-plus';
import { getTenantList, createTenant, updateTenant, backupTenant } from '../../api/tenant';

const router = useRouter();
const loading = ref(false);
const tenantList = ref([]);
const page = ref(1);
const pageSize = ref(10);
const pagination = ref({ total: 0, totalPages: 0 });

const dialogVisible = ref(false);
const dialogTitle = ref('');
const isEdit = ref(false);
const currentId = ref(null);
const formRef = ref(null);

const form = ref({
  tenantCode: '',
  tenantName: '',
  packageType: 'standard',
  expireDate: '',
  adminUsername: 'admin',
  adminEmail: '',
  adminPhone: '',
  adminPassword: '123456'
});

const rules = {
  tenantCode: [
    { required: true, message: '请输入租户编码', trigger: 'blur' },
    { pattern: /^[a-z0-9_]+$/, message: '仅限小写字母、数字和下划线', trigger: 'blur' },
    { min: 3, max: 30, message: '长度 3-30 位', trigger: 'blur' }
  ],
  tenantName: [
    { required: true, message: '请输入租户名称', trigger: 'blur' },
    { min: 2, max: 100, message: '长度 2-100 位', trigger: 'blur' }
  ],
  packageType: [{ required: true, message: '请选择套餐', trigger: 'change' }],
  adminEmail: [{ type: 'email', message: '邮箱格式不正确', trigger: 'blur' }]
};

onMounted(() => {
  loadList();
});

async function loadList() {
  loading.value = true;
  try {
    const result = await getTenantList(page.value, pageSize.value);
    tenantList.value = result.list || [];
    pagination.value = result.pagination || { total: 0 };
  } catch (err) {
    ElMessage.error('加载租户列表失败: ' + err.message);
  } finally {
    loading.value = false;
  }
}

function openCreate() {
  isEdit.value = false;
  currentId.value = null;
  dialogTitle.value = '新增租户';
  form.value = {
    tenantCode: '',
    tenantName: '',
    packageType: 'standard',
    expireDate: '',
    adminUsername: 'admin',
    adminEmail: '',
    adminPhone: '',
    adminPassword: '123456'
  };
  dialogVisible.value = true;
}

function openEdit(row) {
  isEdit.value = true;
  currentId.value = row.id;
  dialogTitle.value = '编辑租户';
  form.value = {
    tenantCode: row.tenant_code,
    tenantName: row.tenant_name,
    packageType: row.package_type,
    expireDate: row.expire_date,
    adminUsername: row.admin_username || 'admin',
    adminEmail: row.admin_email || '',
    adminPhone: row.admin_phone || '',
    adminPassword: ''
  };
  dialogVisible.value = true;
}

async function submitForm() {
  const valid = await formRef.value.validate().catch(() => false);
  if (!valid) return;

  try {
    if (isEdit.value) {
      const updateBody = {
        tenantName: form.value.tenantName,
        expireDate: form.value.expireDate || undefined
      };
      if (form.value.adminUsername) updateBody.adminUsername = form.value.adminUsername;
      if (form.value.adminPassword) updateBody.adminPassword = form.value.adminPassword;
      await updateTenant(currentId.value, updateBody);
      ElMessage.success('更新成功');
    } else {
      await createTenant(form.value);
      ElMessage.success('租户创建成功');
    }
    dialogVisible.value = false;
    loadList();
  } catch (err) {
    ElMessage.error((isEdit.value ? '更新' : '创建') + '失败: ' + err.message);
  }
}

async function toggleStatus(row) {
  const newStatus = row.status === 'active' ? 'inactive' : 'active';
  const actionText = newStatus === 'active' ? '启用' : '停用';
  try {
    await ElMessageBox.confirm(`确定要${actionText}租户 "${row.tenant_name}" 吗？`, '提示', { type: 'warning' });
    await updateTenant(row.id, { status: newStatus });
    ElMessage.success(`${actionText}成功`);
    loadList();
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error('操作失败: ' + err.message);
    }
  }
}

async function handleBackup(row) {
  try {
    await ElMessageBox.confirm(`确定要备份租户 "${row.tenant_name}" 的数据库吗？`, '提示', { type: 'info' });
    const result = await backupTenant(row.id);
    ElMessage.success('备份成功: ' + (result.backupPath || ''));
  } catch (err) {
    if (err !== 'cancel') {
      ElMessage.error('备份失败: ' + err.message);
    }
  }
}

function handleLogout() {
  localStorage.removeItem('platform_token');
  router.push('/login');
}

function packageTypeLabel(type) {
  const map = { free: '免费版', standard: '标准版', pro: '专业版', enterprise: '企业版' };
  return map[type] || type;
}

function packageTypeTag(type) {
  const map = { free: 'info', standard: '', pro: 'warning', enterprise: 'danger' };
  return map[type] || '';
}

function formatTime(str) {
  if (!str) return '-';
  return new Date(str).toLocaleString('zh-CN');
}
</script>

<style scoped>
.platform-admin {
  min-height: 100vh;
}

.header {
  background: #001529;
  color: #fff;
  height: 56px;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 0 24px;
}

.logo {
  font-size: 16px;
  font-weight: 500;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 16px;
}

.main-content {
  background: #f5f5f5;
  padding: 16px;
}

.card-header {
  display: flex;
  justify-content: space-between;
  align-items: center;
}

.pagination {
  margin-top: 16px;
  justify-content: flex-end;
}
</style>
