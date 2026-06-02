import { createRouter, createWebHistory } from 'vue-router';

const routes = [
  {
    path: '/login',
    name: 'Login',
    component: () => import('../views/login/index.vue')
  },
  {
    path: '/',
    name: 'Dashboard',
    component: () => import('../views/dashboard/index.vue')
  },
  {
    path: '/designer/entity',
    name: 'EntityDesigner',
    component: () => import('../views/entity-designer/index.vue'),
    meta: { title: '实体设计器' }
  },
  {
    path: '/designer/page',
    name: 'PageDesigner',
    component: () => import('../views/page-designer/index.vue'),
    meta: { title: '页面设计器' }
  },
  {
    path: '/designer/workflow',
    name: 'WorkflowDesigner',
    component: () => import('../views/workflow-designer/index.vue'),
    meta: { title: '流程设计器' }
  },
  {
    path: '/approval',
    name: 'Approval',
    component: () => import('../views/approval/index.vue'),
    meta: { title: '审批中心' }
  },
  {
    path: '/tenant',
    name: 'Tenant',
    component: () => import('../views/tenant/index.vue'),
    meta: { title: '租户管理' }
  }
];

const router = createRouter({
  history: createWebHistory(),
  routes
});

export default router;
