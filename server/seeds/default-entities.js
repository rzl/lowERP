/**
 * 默认实体配置种子数据
 * 新租户创建时自动导入
 */
exports.seed = async function(knex) {
  // 1. 创建默认实体
  await knex('sys_entity').insert([
    {
      entity_name: 'product',
      display_name: '商品资料',
      description: '商品基础信息管理',
      is_system: true,
      enable_log: true
    },
    {
      entity_name: 'product_category',
      display_name: '商品分类',
      description: '商品分类树',
      is_system: true,
      is_tree: true,
      tree_field: 'parent_id'
    },
    {
      entity_name: 'supplier',
      display_name: '供应商',
      description: '供应商信息',
      is_system: true
    },
    {
      entity_name: 'customer',
      display_name: '客户',
      description: '客户信息',
      is_system: true
    },
    {
      entity_name: 'warehouse',
      display_name: '仓库',
      description: '仓库信息',
      is_system: true
    }
  ]);
  
  // 2. 商品资料字段
  await knex('sys_field').insert([
    { entity_name: 'product', field_name: 'product_code', display_name: '商品编码', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, is_searchable: true, sort_order: 1 },
    { entity_name: 'product', field_name: 'product_name', display_name: '商品名称', data_type: 'string', is_required: true, is_list_visible: true, is_searchable: true, sort_order: 2 },
    { entity_name: 'product', field_name: 'category_id', display_name: '商品分类', data_type: 'reference', ref_entity: 'product_category', ref_display: 'name', is_list_visible: true, is_searchable: true, sort_order: 3 },
    { entity_name: 'product', field_name: 'spec', display_name: '规格型号', data_type: 'string', is_list_visible: true, sort_order: 4 },
    { entity_name: 'product', field_name: 'unit', display_name: '计量单位', data_type: 'enum', enum_options: JSON.stringify([{label:'件',value:'件'},{label:'个',value:'个'},{label:'箱',value:'箱'},{label:'千克',value:'千克'},{label:'米',value:'米'}]), is_required: true, is_list_visible: true, sort_order: 5 },
    { entity_name: 'product', field_name: 'barcode', display_name: '条码', data_type: 'string', is_list_visible: true, is_searchable: true, sort_order: 6 },
    { entity_name: 'product', field_name: 'purchase_price', display_name: '采购单价', data_type: 'decimal', data_precision: 2, is_list_visible: true, sort_order: 7 },
    { entity_name: 'product', field_name: 'sale_price', display_name: '销售单价', data_type: 'decimal', data_precision: 2, is_list_visible: true, sort_order: 8 },
    { entity_name: 'product', field_name: 'status', display_name: '状态', data_type: 'enum', enum_options: JSON.stringify([{label:'启用',value:'active',color:'green'},{label:'停用',value:'inactive',color:'red'}]), default_value: 'active', is_required: true, is_list_visible: true, is_searchable: true, sort_order: 9 },
    { entity_name: 'product', field_name: 'remark', display_name: '备注', data_type: 'text', form_col_span: 24, sort_order: 10 }
  ]);
  
  // 3. 商品分类字段
  await knex('sys_field').insert([
    { entity_name: 'product_category', field_name: 'name', display_name: '分类名称', data_type: 'string', is_required: true, is_list_visible: true, sort_order: 1 },
    { entity_name: 'product_category', field_name: 'parent_id', display_name: '上级分类', data_type: 'reference', ref_entity: 'product_category', ref_display: 'name', sort_order: 2 },
    { entity_name: 'product_category', field_name: 'sort_order', display_name: '排序号', data_type: 'integer', default_value: '0', sort_order: 3 }
  ]);
  
  // 4. 供应商字段
  await knex('sys_field').insert([
    { entity_name: 'supplier', field_name: 'supplier_code', display_name: '供应商编码', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, sort_order: 1 },
    { entity_name: 'supplier', field_name: 'supplier_name', display_name: '供应商名称', data_type: 'string', is_required: true, is_list_visible: true, is_searchable: true, sort_order: 2 },
    { entity_name: 'supplier', field_name: 'contact', display_name: '联系人', data_type: 'string', is_list_visible: true, sort_order: 3 },
    { entity_name: 'supplier', field_name: 'phone', display_name: '联系电话', data_type: 'phone', is_list_visible: true, sort_order: 4 },
    { entity_name: 'supplier', field_name: 'email', display_name: '邮箱', data_type: 'email', is_list_visible: true, sort_order: 5 },
    { entity_name: 'supplier', field_name: 'address', display_name: '地址', data_type: 'text', form_col_span: 24, sort_order: 6 },
    { entity_name: 'supplier', field_name: 'status', display_name: '状态', data_type: 'enum', enum_options: JSON.stringify([{label:'启用',value:'active'},{label:'停用',value:'inactive'}]), default_value: 'active', is_required: true, is_list_visible: true, sort_order: 7 }
  ]);
  
  // 5. 客户字段
  await knex('sys_field').insert([
    { entity_name: 'customer', field_name: 'customer_code', display_name: '客户编码', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, sort_order: 1 },
    { entity_name: 'customer', field_name: 'customer_name', display_name: '客户名称', data_type: 'string', is_required: true, is_list_visible: true, is_searchable: true, sort_order: 2 },
    { entity_name: 'customer', field_name: 'customer_type', display_name: '客户类型', data_type: 'enum', enum_options: JSON.stringify([{label:'零售',value:'retail'},{label:'批发',value:'wholesale'},{label:'大客户',value:'vip'}]), is_required: true, is_list_visible: true, sort_order: 3 },
    { entity_name: 'customer', field_name: 'contact', display_name: '联系人', data_type: 'string', is_list_visible: true, sort_order: 4 },
    { entity_name: 'customer', field_name: 'phone', display_name: '联系电话', data_type: 'phone', is_list_visible: true, sort_order: 5 },
    { entity_name: 'customer', field_name: 'address', display_name: '地址', data_type: 'text', form_col_span: 24, sort_order: 6 },
    { entity_name: 'customer', field_name: 'status', display_name: '状态', data_type: 'enum', enum_options: JSON.stringify([{label:'启用',value:'active'},{label:'停用',value:'inactive'}]), default_value: 'active', is_required: true, is_list_visible: true, sort_order: 7 }
  ]);
  
  // 6. 仓库字段
  await knex('sys_field').insert([
    { entity_name: 'warehouse', field_name: 'warehouse_code', display_name: '仓库编码', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, sort_order: 1 },
    { entity_name: 'warehouse', field_name: 'warehouse_name', display_name: '仓库名称', data_type: 'string', is_required: true, is_list_visible: true, is_searchable: true, sort_order: 2 },
    { entity_name: 'warehouse', field_name: 'location', display_name: '所在位置', data_type: 'string', is_list_visible: true, sort_order: 3 },
    { entity_name: 'warehouse', field_name: 'status', display_name: '状态', data_type: 'enum', enum_options: JSON.stringify([{label:'启用',value:'active'},{label:'停用',value:'inactive'}]), default_value: 'active', is_required: true, is_list_visible: true, sort_order: 4 }
  ]);
  
  // 7. 创建默认页面配置
  await knex('sys_page').insert([
    {
      page_code: 'product_list',
      page_name: '商品列表',
      page_type: 'list',
      entity_name: 'product',
      list_config: JSON.stringify({ pageSize: 20, showSearch: true, columns: ['product_code','product_name','category_id','unit','sale_price','status'] })
    },
    {
      page_code: 'product_form',
      page_name: '商品表单',
      page_type: 'form',
      entity_name: 'product',
      form_config: JSON.stringify({ sections: [{ title: '基本信息', columns: 2 }] })
    }
  ]);
  
  // 8. 创建默认菜单
  await knex('sys_menu').insert([
    { parent_id: 0, menu_name: '基础数据', menu_code: 'master_data', menu_type: 'folder', icon: 'database', sort_order: 1 },
    { parent_id: 1, menu_name: '商品资料', menu_code: 'product', menu_type: 'page', page_code: 'product_list', icon: 'goods', sort_order: 1 },
    { parent_id: 1, menu_name: '商品分类', menu_code: 'product_category', menu_type: 'page', page_code: 'product_category_list', icon: 'folder', sort_order: 2 },
    { parent_id: 1, menu_name: '供应商', menu_code: 'supplier', menu_type: 'page', page_code: 'supplier_list', icon: 'shop', sort_order: 3 },
    { parent_id: 1, menu_name: '客户', menu_code: 'customer', menu_type: 'page', page_code: 'customer_list', icon: 'user', sort_order: 4 },
    { parent_id: 1, menu_name: '仓库', menu_code: 'warehouse', menu_type: 'page', page_code: 'warehouse_list', icon: 'home', sort_order: 5 }
  ]);
  
  // 9. 创建默认编码规则
  await knex('sys_sequence').insert([
    { seq_code: 'product', seq_name: '商品编码', prefix: 'SP', padding_length: 6 },
    { seq_code: 'supplier', seq_name: '供应商编码', prefix: 'SU', padding_length: 4 },
    { seq_code: 'customer', seq_name: '客户编码', prefix: 'CU', padding_length: 4 }
  ]);
  
  // 10. 创建默认权限
  await knex('sys_permission').insert([
    { perm_code: 'product:create', perm_name: '商品-创建', perm_type: 'entity', resource: 'product', action: 'create' },
    { perm_code: 'product:read', perm_name: '商品-查看', perm_type: 'entity', resource: 'product', action: 'read' },
    { perm_code: 'product:update', perm_name: '商品-编辑', perm_type: 'entity', resource: 'product', action: 'update' },
    { perm_code: 'product:delete', perm_name: '商品-删除', perm_type: 'entity', resource: 'product', action: 'delete' }
  ]);
  
  // 给超级管理员角色分配所有权限
  const superAdminRole = await knex('sys_role').where('role_code', 'super_admin').first();
  if (superAdminRole) {
    const perms = await knex('sys_permission').select('id');
    for (const perm of perms) {
      await knex('sys_role_permission').insert({
        role_id: superAdminRole.id,
        permission_id: perm.id
      }).onConflict(['role_id', 'permission_id']).ignore();
    }
  }
};
