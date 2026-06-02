<script setup>
import { onLaunch, onShow, onHide } from '@dcloudio/uni-app';
import { useUserStore } from './store/user';
import { useMetadataStore } from './store/metadata';

onLaunch(() => {
  console.log('App Launch');
  // 如果已登录，加载元数据
  const userStore = useUserStore();
  if (userStore.isLoggedIn) {
    const metadataStore = useMetadataStore();
    metadataStore.loadAll();
  }
});

onShow(() => {
  console.log('App Show');
});

onHide(() => {
  console.log('App Hide');
});
</script>

<style>
/* 全局样式 */
page {
  background-color: #f5f5f5;
  font-size: 14px;
  color: #333;
}

.card {
  background: #fff;
  border-radius: 8px;
  padding: 12px;
  margin: 8px;
}

.flex {
  display: flex;
}

.flex-1 {
  flex: 1;
}

.items-center {
  align-items: center;
}

.justify-between {
  justify-content: space-between;
}

.text-primary {
  color: #2979ff;
}

.text-danger {
  color: #e43d33;
}

.text-success {
  color: #18bc37;
}

.text-warning {
  color: #f3a73f;
}

.text-gray {
  color: #999;
}

.text-sm {
  font-size: 12px;
}

.text-lg {
  font-size: 16px;
}

.font-bold {
  font-weight: bold;
}

.mt-8 {
  margin-top: 8px;
}

.mb-8 {
  margin-bottom: 8px;
}

.p-12 {
  padding: 12px;
}

.border-bottom {
  border-bottom: 1px solid #eee;
}
</style>
