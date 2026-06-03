<template>
  <div class="login-page">
    <div class="login-box">
      <h2 class="login-title">lowERP 平台管理后台</h2>
      <el-form :model="form" ref="formRef" label-width="0">
        <el-form-item>
          <el-input v-model="form.username" placeholder="用户名" prefix-icon="User" />
        </el-form-item>
        <el-form-item>
          <el-input v-model="form.password" type="password" placeholder="密码" prefix-icon="Lock" @keyup.enter="handleLogin" />
        </el-form-item>
        <el-form-item>
          <el-button type="primary" :loading="loading" style="width: 100%" @click="handleLogin">登录</el-button>
        </el-form-item>
      </el-form>
      <p class="login-tips">平台管理员账号登录</p>
    </div>
  </div>
</template>

<script setup>
import { ref } from 'vue';
import { useRouter } from 'vue-router';
import { ElMessage } from 'element-plus';

const router = useRouter();
const loading = ref(false);
const form = ref({ username: 'admin', password: 'admin123' });

async function handleLogin() {
  if (!form.value.username || !form.value.password) {
    ElMessage.warning('请输入用户名和密码');
    return;
  }
  loading.value = true;
  try {
    const res = await fetch('/api/auth/login', {
      method: 'POST',
      headers: {
        'Content-Type': 'application/json',
        'X-Tenant-Code': 'default'
      },
      body: JSON.stringify({
        tenantCode: 'default',
        username: form.value.username,
        password: form.value.password
      })
    });
    const data = await res.json();
    if (data.code !== 200) {
      throw new Error(data.message || '登录失败');
    }
    localStorage.setItem('platform_token', data.data.token);
    ElMessage.success('登录成功');
    router.push('/');
  } catch (err) {
    ElMessage.error('登录失败: ' + err.message);
  } finally {
    loading.value = false;
  }
}
</script>

<style scoped>
.login-page {
  height: 100vh;
  display: flex;
  justify-content: center;
  align-items: center;
  background: linear-gradient(135deg, #001529 0%, #1890ff 100%);
}

.login-box {
  width: 400px;
  padding: 40px;
  background: #fff;
  border-radius: 8px;
  box-shadow: 0 8px 24px rgba(0, 0, 0, 0.15);
}

.login-title {
  text-align: center;
  margin-bottom: 30px;
  color: #001529;
}

.login-tips {
  text-align: center;
  color: #999;
  font-size: 12px;
  margin-top: 16px;
}
</style>
