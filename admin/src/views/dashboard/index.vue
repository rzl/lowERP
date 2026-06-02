<template>
  <div class="dashboard">
    <el-container>
      <el-header class="header">
        <div class="logo">lowERP 管理后台</div>
        <div class="user-info">
          <span>{{ userInfo?.realName || userInfo?.username }}</span>
          <el-button link @click="handleLogout">退出</el-button>
        </div>
      </el-header>
      
      <el-container>
        <el-aside width="220px" class="sidebar">
          <el-menu :default-active="String(activeMenuId)" class="el-menu-vertical">
            <menu-tree :menus="menus" @select="handleMenuSelect" />
            <el-menu-item index="approval" @click="$router.push('/approval')">
              <el-icon><DocumentChecked /></el-icon>
              <span>审批中心</span>
            </el-menu-item>
            <el-sub-menu index="platform">
              <template #title>
                <el-icon><Tools /></el-icon>
                <span>平台管理</span>
              </template>
              <el-menu-item index="p-1" @click="$router.push('/tenant')">租户管理</el-menu-item>
            </el-sub-menu>
            <el-sub-menu index="designer">
              <template #title>
                <el-icon><Setting /></el-icon>
                <span>低代码设计器</span>
              </template>
              <el-menu-item index="d-1" @click="$router.push('/designer/entity')">实体设计器</el-menu-item>
              <el-menu-item index="d-2" @click="$router.push('/designer/page')">页面设计器</el-menu-item>
              <el-menu-item index="d-3" @click="$router.push('/designer/workflow')">流程设计器</el-menu-item>
            </el-sub-menu>
          </el-menu>
        </el-aside>
        
        <el-main class="main-content">
          <!-- 统计卡片 -->
          <el-row :gutter="16" class="stats-row">
            <el-col :span="6">
              <el-card class="stat-card">
                <div class="stat-value">{{ stats.productCount }}</div>
                <div class="stat-label">商品数量</div>
              </el-card>
            </el-col>
            <el-col :span="6">
              <el-card class="stat-card">
                <div class="stat-value">{{ stats.supplierCount }}</div>
                <div class="stat-label">供应商</div>
              </el-card>
            </el-col>
            <el-col :span="6">
              <el-card class="stat-card">
                <div class="stat-value">{{ stats.customerCount }}</div>
                <div class="stat-label">客户</div>
              </el-card>
            </el-col>
            <el-col :span="6">
              <el-card class="stat-card">
                <div class="stat-value">{{ stats.warehouseCount }}</div>
                <div class="stat-label">仓库</div>
              </el-card>
            </el-col>
          </el-row>
          
          <!-- 实体数据表格 -->
          <el-card class="data-card" v-if="currentEntity">
            <template #header>
              <div class="card-header">
                <span>{{ currentEntityInfo?.display_name || currentEntity }}</span>
                <el-button type="primary" size="small" @click="handleAdd">新增</el-button>
              </div>
            </template>
            
            <el-table :data="tableData" v-loading="tableLoading" stripe>
              <el-table-column type="index" width="50" />
              <el-table-column 
                v-for="col in tableColumns" 
                :key="col.field"
                :prop="col.field"
                :label="col.title"
                :width="col.width"
              />
              <el-table-column label="操作" width="150" fixed="right">
                <template #default="scope">
                  <el-button link type="primary" @click="handleEdit(scope.row)">编辑</el-button>
                  <el-button link type="danger" @click="handleDelete(scope.row)">删除</el-button>
                </template>
              </el-table-column>
            </el-table>
            
            <el-pagination
              class="pagination"
              v-model:current-page="page"
              v-model:page-size="pageSize"
              :total="total"
              layout="total, prev, pager, next"
              @current-change="loadEntityData"
            />
          </el-card>
          
          <el-empty v-else description="请从左侧菜单选择一个模块" />
        </el-main>
      </el-container>
    </el-container>
    
    <!-- 新增/编辑对话框 -->
    <el-dialog v-model="dialogVisible" :title="dialogTitle" width="600px">
      <el-form :model="formData" label-width="100px">
        <el-form-item 
          v-for="field in formFields" 
          :key="field.name"
          :label="field.label"
          :required="field.required"
        >
          <el-input v-if="['string','phone','email','barcode'].includes(field.type)" v-model="formData[field.name]" />
          <el-input v-else-if="field.type === 'text'" v-model="formData[field.name]" type="textarea" :rows="3" />
          <el-input-number v-else-if="['integer','decimal'].includes(field.type)" v-model="formData[field.name]" />
          <el-switch v-else-if="field.type === 'boolean'" v-model="formData[field.name]" />
          <el-date-picker v-else-if="['date','datetime'].includes(field.type)" v-model="formData[field.name]" type="date" />
          <el-select v-else-if="field.type === 'enum'" v-model="formData[field.name]">
            <el-option v-for="opt in field.options" :key="opt.value" :label="opt.label" :value="opt.value" />
          </el-select>
          <el-input v-else v-model="formData[field.name]" />
        </el-form-item>
      </el-form>
      <template #footer>
        <el-button @click="dialogVisible = false">取消</el-button>
        <el-button type="primary" @click="submitForm">确定</el-button>
      </template>
    </el-dialog>
  </div>
</template>

<script setup>
import { ref, onMounted } from 'vue';
import { useRouter } from 'vue-router';
import axios from 'axios';
import { Document, Setting, DocumentChecked, Tools } from '@element-plus/icons-vue';
import MenuTree from '../../components/MenuTree.vue';

const router = useRouter();
const token = localStorage.getItem('token');
const tenantCode = localStorage.getItem('tenantCode') || 'default';

if (!token) {
  router.push('/login');
}

const axiosInstance = axios.create({
  baseURL: '/api',
  headers: {
    'Authorization': `Bearer ${token}`,
    'X-Tenant-Code': tenantCode
  }
});

const userInfo = ref({});
const stats = ref({ productCount: 0, supplierCount: 0, customerCount: 0, warehouseCount: 0 });
const currentEntity = ref('');
const currentEntityInfo = ref(null);
const tableData = ref([]);
const tableColumns = ref([]);
const tableLoading = ref(false);
const page = ref(1);
const pageSize = ref(10);
const total = ref(0);
const menus = ref([]);
const activeMenuId = ref(0);

const dialogVisible = ref(false);
const dialogTitle = ref('');
const dialogMode = ref('create');
const editId = ref(null);
const formData = ref({});
const formFields = ref([]);

onMounted(() => {
  loadUserInfo();
  loadStats();
  loadMenus();
});

async function loadUserInfo() {
  try {
    const res = await axiosInstance.get('/auth/me');
    userInfo.value = res.data.data;
  } catch (err) {
    console.error('获取用户信息失败', err);
  }
}

async function loadMenus() {
  try {
    const res = await axiosInstance.get('/metadata/menu');
    menus.value = res.data.data || [];
  } catch (err) {
    console.error('加载菜单失败', err);
  }
}

function handleMenuSelect(item) {
  activeMenuId.value = item.id;
  if (item.page_code) {
    // 如果菜单关联了页面，尝试加载对应的实体
    // 目前简化为：根据 page_code 提取实体名并加载
    const entityMap = {
      product_list: 'product',
      supplier_list: 'supplier',
      customer_list: 'customer',
      warehouse_list: 'warehouse'
    };
    const entityName = entityMap[item.page_code];
    if (entityName) {
      showEntity(entityName);
    }
  }
}

async function loadStats() {
  try {
    const [productRes, supplierRes, customerRes, warehouseRes] = await Promise.all([
      axiosInstance.get('/entity/product?page=1&pageSize=1'),
      axiosInstance.get('/entity/supplier?page=1&pageSize=1'),
      axiosInstance.get('/entity/customer?page=1&pageSize=1'),
      axiosInstance.get('/entity/warehouse?page=1&pageSize=1')
    ]);
    stats.value.productCount = productRes.data.data.pagination.total;
    stats.value.supplierCount = supplierRes.data.data.pagination.total;
    stats.value.customerCount = customerRes.data.data.pagination.total;
    stats.value.warehouseCount = warehouseRes.data.data.pagination.total;
  } catch (err) {
    console.error('加载统计失败', err);
  }
}

async function showEntity(entityName) {
  currentEntity.value = entityName;
  page.value = 1;
  
  // 加载实体元数据
  try {
    const res = await axiosInstance.get(`/metadata/entity/${entityName}`);
    currentEntityInfo.value = res.data.data;
    tableColumns.value = res.data.data.fields
      .filter(f => f.is_list_visible)
      .map(f => ({
        field: f.field_name,
        title: f.display_name,
        type: f.data_type,
        width: f.list_width || undefined
      }));
    
    formFields.value = res.data.data.fields
      .filter(f => f.is_form_visible)
      .map(f => ({
        name: f.field_name,
        label: f.display_name,
        type: f.data_type,
        required: f.is_required,
        options: f.enum_options ? JSON.parse(f.enum_options) : null
      }));
  } catch (err) {
    console.error('加载实体元数据失败', err);
  }
  
  loadEntityData();
}

async function loadEntityData() {
  tableLoading.value = true;
  try {
    const res = await axiosInstance.get(`/entity/${currentEntity.value}?page=${page.value}&pageSize=${pageSize.value}`);
    tableData.value = res.data.data.list;
    total.value = res.data.data.pagination.total;
  } catch (err) {
    console.error('加载数据失败', err);
  } finally {
    tableLoading.value = false;
  }
}

function handleAdd() {
  dialogMode.value = 'create';
  dialogTitle.value = `新增${currentEntityInfo.value?.display_name || currentEntity.value}`;
  editId.value = null;
  formData.value = {};
  dialogVisible.value = true;
}

function handleEdit(row) {
  dialogMode.value = 'edit';
  dialogTitle.value = `编辑${currentEntityInfo.value?.display_name || currentEntity.value}`;
  editId.value = row.id;
  formData.value = { ...row };
  dialogVisible.value = true;
}

async function handleDelete(row) {
  if (!confirm('确定要删除这条记录吗？')) return;
  try {
    await axiosInstance.delete(`/entity/${currentEntity.value}/${row.id}`);
    loadEntityData();
    loadStats();
  } catch (err) {
    alert('删除失败: ' + (err.response?.data?.message || err.message));
  }
}

async function submitForm() {
  try {
    if (dialogMode.value === 'create') {
      await axiosInstance.post(`/entity/${currentEntity.value}`, formData.value);
    } else {
      await axiosInstance.patch(`/entity/${currentEntity.value}/${editId.value}`, formData.value);
    }
    dialogVisible.value = false;
    loadEntityData();
    loadStats();
  } catch (err) {
    alert('保存失败: ' + (err.response?.data?.message || err.message));
  }
}

function showEntityDesigner() {
  alert('实体设计器功能开发中');
}

function handleLogout() {
  localStorage.removeItem('token');
  localStorage.removeItem('tenantCode');
  router.push('/login');
}
</script>

<style scoped>
.dashboard {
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
  font-size: 18px;
  font-weight: bold;
}

.user-info {
  display: flex;
  align-items: center;
  gap: 16px;
  color: rgba(255, 255, 255, 0.85);
}

.sidebar {
  background: #fff;
  border-right: 1px solid #e8e8e8;
}

.main-content {
  padding: 20px;
}

.stats-row {
  margin-bottom: 20px;
}

.stat-card {
  text-align: center;
}

.stat-value {
  font-size: 28px;
  font-weight: bold;
  color: #2979ff;
}

.stat-label {
  font-size: 14px;
  color: #666;
  margin-top: 4px;
}

.data-card {
  margin-top: 16px;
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
