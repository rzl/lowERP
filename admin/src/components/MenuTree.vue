<template>
  <template v-for="item in menus" :key="item.id">
    <el-sub-menu v-if="item.children?.length" :index="String(item.id)">
      <template #title>
        <el-icon v-if="item.icon"><component :is="iconMap[item.icon] || Document" /></el-icon>
        <span>{{ item.menu_name }}</span>
      </template>
      <menu-tree :menus="item.children" @select="$emit('select', $event)" />
    </el-sub-menu>
    <el-menu-item v-else :index="String(item.id)" @click="$emit('select', item)">
      <el-icon v-if="item.icon"><component :is="iconMap[item.icon] || Document" /></el-icon>
      <span>{{ item.menu_name }}</span>
    </el-menu-item>
  </template>
</template>

<script setup>
import {
  Document, Setting, Goods, Box, OfficeBuilding, Money,
  ShoppingCart, TrendCharts, User, Lock, DataLine,
  List, Grid, Search, Files, ArrowRight
} from '@element-plus/icons-vue';

defineProps({
  menus: { type: Array, default: () => [] }
});

defineEmits(['select']);

const iconMap = {
  Document, Setting, Goods, Box, OfficeBuilding, Money,
  ShoppingCart, TrendCharts, User, Lock, DataLine,
  List, Grid, Search, Files, ArrowRight, database: DataLine
};
</script>
