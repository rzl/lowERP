/**
 * Phase 2: 业务模块配置种子数据
 * 包含采购、销售、库存、财务模块的实体、字段、页面、菜单配置
 */
exports.seed = async function(knex) {
  
  // ==================== 1. 采购管理模块 ====================
  
  await knex('sys_entity').insert([
    { entity_name: 'purchase_order', display_name: '采购订单', description: '采购订单管理', is_system: true, enable_workflow: true, enable_log: true },
    { entity_name: 'purchase_in', display_name: '采购入库', description: '采购入库管理', is_system: true, enable_log: true },
    { entity_name: 'purchase_return', display_name: '采购退货', description: '采购退货管理', is_system: true, enable_log: true }
  ]);
  
  // 采购订单字段
  await knex('sys_field').insert([
    { entity_name: 'purchase_order', field_name: 'order_no', display_name: '订单编号', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 1 },
    { entity_name: 'purchase_order', field_name: 'supplier_id', display_name: '供应商', data_type: 'reference', ref_entity: 'supplier', ref_display: 'supplier_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 2 },
    { entity_name: 'purchase_order', field_name: 'order_date', display_name: '订单日期', data_type: 'date', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 3, default_value: 'today' },
    { entity_name: 'purchase_order', field_name: 'delivery_date', display_name: '预计到货日期', data_type: 'date', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 4 },
    { entity_name: 'purchase_order', field_name: 'total_amount', display_name: '订单金额', data_type: 'decimal', data_precision: 2, is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 5 },
    { entity_name: 'purchase_order', field_name: 'total_qty', display_name: '订单数量', data_type: 'integer', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 6 },
    { entity_name: 'purchase_order', field_name: 'status', display_name: '订单状态', data_type: 'enum', enum_options: JSON.stringify([{label:'草稿',value:'draft',color:'#999'},{label:'待审核',value:'pending',color:'#f3a73f'},{label:'已审核',value:'approved',color:'#2979ff'},{label:'部分入库',value:'partial_in',color:'#18bc37'},{label:'已入库',value:'completed',color:'#18bc37'},{label:'已取消',value:'cancelled',color:'#e43d33'}]), is_required: true, default_value: 'draft', is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 7 },
    { entity_name: 'purchase_order', field_name: 'items', display_name: '采购明细', data_type: 'json', is_form_visible: true, form_col_span: 24, sort_order: 8 },
    { entity_name: 'purchase_order', field_name: 'remark', display_name: '备注', data_type: 'text', is_list_visible: false, is_form_visible: true, form_col_span: 24, sort_order: 9 }
  ]);
  
  // 采购入库字段
  await knex('sys_field').insert([
    { entity_name: 'purchase_in', field_name: 'in_no', display_name: '入库单号', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 1 },
    { entity_name: 'purchase_in', field_name: 'purchase_order_id', display_name: '采购订单', data_type: 'reference', ref_entity: 'purchase_order', ref_display: 'order_no', is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 2 },
    { entity_name: 'purchase_in', field_name: 'supplier_id', display_name: '供应商', data_type: 'reference', ref_entity: 'supplier', ref_display: 'supplier_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 3 },
    { entity_name: 'purchase_in', field_name: 'warehouse_id', display_name: '入库仓库', data_type: 'reference', ref_entity: 'warehouse', ref_display: 'warehouse_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 4 },
    { entity_name: 'purchase_in', field_name: 'in_date', display_name: '入库日期', data_type: 'date', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 5, default_value: 'today' },
    { entity_name: 'purchase_in', field_name: 'total_qty', display_name: '入库数量', data_type: 'integer', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 6 },
    { entity_name: 'purchase_in', field_name: 'total_amount', display_name: '入库金额', data_type: 'decimal', data_precision: 2, is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 7 },
    { entity_name: 'purchase_in', field_name: 'status', display_name: '状态', data_type: 'enum', enum_options: JSON.stringify([{label:'草稿',value:'draft'},{label:'已完成',value:'completed'}]), default_value: 'draft', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 8 },
    { entity_name: 'purchase_in', field_name: 'items', display_name: '入库明细', data_type: 'json', is_form_visible: true, form_col_span: 24, sort_order: 9 },
    { entity_name: 'purchase_in', field_name: 'remark', display_name: '备注', data_type: 'text', is_list_visible: false, is_form_visible: true, form_col_span: 24, sort_order: 10 }
  ]);
  
  // 采购退货字段
  await knex('sys_field').insert([
    { entity_name: 'purchase_return', field_name: 'return_no', display_name: '退货单号', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 1 },
    { entity_name: 'purchase_return', field_name: 'supplier_id', display_name: '供应商', data_type: 'reference', ref_entity: 'supplier', ref_display: 'supplier_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 2 },
    { entity_name: 'purchase_return', field_name: 'warehouse_id', display_name: '退货仓库', data_type: 'reference', ref_entity: 'warehouse', ref_display: 'warehouse_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 3 },
    { entity_name: 'purchase_return', field_name: 'return_date', display_name: '退货日期', data_type: 'date', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 4, default_value: 'today' },
    { entity_name: 'purchase_return', field_name: 'total_qty', display_name: '退货数量', data_type: 'integer', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 5 },
    { entity_name: 'purchase_return', field_name: 'total_amount', display_name: '退货金额', data_type: 'decimal', data_precision: 2, is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 6 },
    { entity_name: 'purchase_return', field_name: 'status', display_name: '状态', data_type: 'enum', enum_options: JSON.stringify([{label:'草稿',value:'draft'},{label:'已完成',value:'completed'}]), default_value: 'draft', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 7 },
    { entity_name: 'purchase_return', field_name: 'items', display_name: '退货明细', data_type: 'json', is_form_visible: true, form_col_span: 24, sort_order: 8 },
    { entity_name: 'purchase_return', field_name: 'remark', display_name: '备注', data_type: 'text', is_list_visible: false, is_form_visible: true, form_col_span: 24, sort_order: 9 }
  ]);
  
  // ==================== 2. 销售管理模块 ====================
  
  await knex('sys_entity').insert([
    { entity_name: 'sale_order', display_name: '销售订单', description: '销售订单管理', is_system: true, enable_workflow: true, enable_log: true },
    { entity_name: 'sale_out', display_name: '销售出库', description: '销售出库管理', is_system: true, enable_log: true },
    { entity_name: 'sale_return', display_name: '销售退货', description: '销售退货管理', is_system: true, enable_log: true }
  ]);
  
  // 销售订单字段
  await knex('sys_field').insert([
    { entity_name: 'sale_order', field_name: 'order_no', display_name: '订单编号', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 1 },
    { entity_name: 'sale_order', field_name: 'customer_id', display_name: '客户', data_type: 'reference', ref_entity: 'customer', ref_display: 'customer_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 2 },
    { entity_name: 'sale_order', field_name: 'order_date', display_name: '订单日期', data_type: 'date', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 3, default_value: 'today' },
    { entity_name: 'sale_order', field_name: 'delivery_date', display_name: '预计交货日期', data_type: 'date', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 4 },
    { entity_name: 'sale_order', field_name: 'total_amount', display_name: '订单金额', data_type: 'decimal', data_precision: 2, is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 5 },
    { entity_name: 'sale_order', field_name: 'total_qty', display_name: '订单数量', data_type: 'integer', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 6 },
    { entity_name: 'sale_order', field_name: 'status', display_name: '订单状态', data_type: 'enum', enum_options: JSON.stringify([{label:'草稿',value:'draft',color:'#999'},{label:'待审核',value:'pending',color:'#f3a73f'},{label:'已审核',value:'approved',color:'#2979ff'},{label:'部分出库',value:'partial_out',color:'#18bc37'},{label:'已出库',value:'completed',color:'#18bc37'},{label:'已取消',value:'cancelled',color:'#e43d33'}]), is_required: true, default_value: 'draft', is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 7 },
    { entity_name: 'sale_order', field_name: 'items', display_name: '销售明细', data_type: 'json', is_form_visible: true, form_col_span: 24, sort_order: 8 },
    { entity_name: 'sale_order', field_name: 'remark', display_name: '备注', data_type: 'text', is_list_visible: false, is_form_visible: true, form_col_span: 24, sort_order: 9 }
  ]);
  
  // 销售出库字段
  await knex('sys_field').insert([
    { entity_name: 'sale_out', field_name: 'out_no', display_name: '出库单号', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 1 },
    { entity_name: 'sale_out', field_name: 'sale_order_id', display_name: '销售订单', data_type: 'reference', ref_entity: 'sale_order', ref_display: 'order_no', is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 2 },
    { entity_name: 'sale_out', field_name: 'customer_id', display_name: '客户', data_type: 'reference', ref_entity: 'customer', ref_display: 'customer_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 3 },
    { entity_name: 'sale_out', field_name: 'warehouse_id', display_name: '出库仓库', data_type: 'reference', ref_entity: 'warehouse', ref_display: 'warehouse_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 4 },
    { entity_name: 'sale_out', field_name: 'out_date', display_name: '出库日期', data_type: 'date', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 5, default_value: 'today' },
    { entity_name: 'sale_out', field_name: 'total_qty', display_name: '出库数量', data_type: 'integer', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 6 },
    { entity_name: 'sale_out', field_name: 'total_amount', display_name: '出库金额', data_type: 'decimal', data_precision: 2, is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 7 },
    { entity_name: 'sale_out', field_name: 'status', display_name: '状态', data_type: 'enum', enum_options: JSON.stringify([{label:'草稿',value:'draft'},{label:'已完成',value:'completed'}]), default_value: 'draft', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 8 },
    { entity_name: 'sale_out', field_name: 'items', display_name: '出库明细', data_type: 'json', is_form_visible: true, form_col_span: 24, sort_order: 9 },
    { entity_name: 'sale_out', field_name: 'remark', display_name: '备注', data_type: 'text', is_list_visible: false, is_form_visible: true, form_col_span: 24, sort_order: 10 }
  ]);
  
  // 销售退货字段
  await knex('sys_field').insert([
    { entity_name: 'sale_return', field_name: 'return_no', display_name: '退货单号', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 1 },
    { entity_name: 'sale_return', field_name: 'customer_id', display_name: '客户', data_type: 'reference', ref_entity: 'customer', ref_display: 'customer_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 2 },
    { entity_name: 'sale_return', field_name: 'warehouse_id', display_name: '退货仓库', data_type: 'reference', ref_entity: 'warehouse', ref_display: 'warehouse_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 3 },
    { entity_name: 'sale_return', field_name: 'return_date', display_name: '退货日期', data_type: 'date', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 4, default_value: 'today' },
    { entity_name: 'sale_return', field_name: 'total_qty', display_name: '退货数量', data_type: 'integer', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 5 },
    { entity_name: 'sale_return', field_name: 'total_amount', display_name: '退货金额', data_type: 'decimal', data_precision: 2, is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 6 },
    { entity_name: 'sale_return', field_name: 'status', display_name: '状态', data_type: 'enum', enum_options: JSON.stringify([{label:'草稿',value:'draft'},{label:'已完成',value:'completed'}]), default_value: 'draft', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 7 },
    { entity_name: 'sale_return', field_name: 'items', display_name: '退货明细', data_type: 'json', is_form_visible: true, form_col_span: 24, sort_order: 8 },
    { entity_name: 'sale_return', field_name: 'remark', display_name: '备注', data_type: 'text', is_list_visible: false, is_form_visible: true, form_col_span: 24, sort_order: 9 }
  ]);
  
  // ==================== 3. 库存管理模块 ====================
  
  await knex('sys_entity').insert([
    { entity_name: 'inventory', display_name: '库存台账', description: '库存实时数量管理', is_system: true, enable_log: true },
    { entity_name: 'stock_in', display_name: '入库单', description: '通用入库管理', is_system: true, enable_log: true },
    { entity_name: 'stock_out', display_name: '出库单', description: '通用出库管理', is_system: true, enable_log: true },
    { entity_name: 'stock_transfer', display_name: '调拨单', description: '仓库调拨管理', is_system: true, enable_log: true },
    { entity_name: 'stock_check', display_name: '库存盘点', description: '库存盘点管理', is_system: true, enable_log: true }
  ]);
  
  // 库存台账字段
  await knex('sys_field').insert([
    { entity_name: 'inventory', field_name: 'product_id', display_name: '商品', data_type: 'reference', ref_entity: 'product', ref_display: 'product_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 1 },
    { entity_name: 'inventory', field_name: 'warehouse_id', display_name: '仓库', data_type: 'reference', ref_entity: 'warehouse', ref_display: 'warehouse_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 2 },
    { entity_name: 'inventory', field_name: 'qty', display_name: '库存数量', data_type: 'integer', is_required: true, is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 3 },
    { entity_name: 'inventory', field_name: 'min_stock', display_name: '安全库存', data_type: 'integer', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 4 },
    { entity_name: 'inventory', field_name: 'max_stock', display_name: '最大库存', data_type: 'integer', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 5 },
    { entity_name: 'inventory', field_name: 'last_in_date', display_name: '最后入库日期', data_type: 'date', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 6 },
    { entity_name: 'inventory', field_name: 'last_out_date', display_name: '最后出库日期', data_type: 'date', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 7 }
  ]);
  
  // 入库单字段
  await knex('sys_field').insert([
    { entity_name: 'stock_in', field_name: 'in_no', display_name: '入库单号', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 1 },
    { entity_name: 'stock_in', field_name: 'warehouse_id', display_name: '入库仓库', data_type: 'reference', ref_entity: 'warehouse', ref_display: 'warehouse_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 2 },
    { entity_name: 'stock_in', field_name: 'in_type', display_name: '入库类型', data_type: 'enum', enum_options: JSON.stringify([{label:'采购入库',value:'purchase'},{label:'退货入库',value:'return'},{label:'调拨入库',value:'transfer'},{label:'盘盈',value:'profit'},{label:'其他',value:'other'}]), is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 3 },
    { entity_name: 'stock_in', field_name: 'in_date', display_name: '入库日期', data_type: 'date', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 4, default_value: 'today' },
    { entity_name: 'stock_in', field_name: 'total_qty', display_name: '入库数量', data_type: 'integer', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 5 },
    { entity_name: 'stock_in', field_name: 'status', display_name: '状态', data_type: 'enum', enum_options: JSON.stringify([{label:'草稿',value:'draft'},{label:'已完成',value:'completed'}]), default_value: 'draft', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 6 },
    { entity_name: 'stock_in', field_name: 'items', display_name: '入库明细', data_type: 'json', is_form_visible: true, form_col_span: 24, sort_order: 7 },
    { entity_name: 'stock_in', field_name: 'remark', display_name: '备注', data_type: 'text', is_list_visible: false, is_form_visible: true, form_col_span: 24, sort_order: 8 }
  ]);
  
  // 出库单字段
  await knex('sys_field').insert([
    { entity_name: 'stock_out', field_name: 'out_no', display_name: '出库单号', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 1 },
    { entity_name: 'stock_out', field_name: 'warehouse_id', display_name: '出库仓库', data_type: 'reference', ref_entity: 'warehouse', ref_display: 'warehouse_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 2 },
    { entity_name: 'stock_out', field_name: 'out_type', display_name: '出库类型', data_type: 'enum', enum_options: JSON.stringify([{label:'销售出库',value:'sale'},{label:'采购退货',value:'purchase_return'},{label:'调拨出库',value:'transfer'},{label:'盘亏',value:'loss'},{label:'其他',value:'other'}]), is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 3 },
    { entity_name: 'stock_out', field_name: 'out_date', display_name: '出库日期', data_type: 'date', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 4, default_value: 'today' },
    { entity_name: 'stock_out', field_name: 'total_qty', display_name: '出库数量', data_type: 'integer', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 5 },
    { entity_name: 'stock_out', field_name: 'status', display_name: '状态', data_type: 'enum', enum_options: JSON.stringify([{label:'草稿',value:'draft'},{label:'已完成',value:'completed'}]), default_value: 'draft', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 6 },
    { entity_name: 'stock_out', field_name: 'items', display_name: '出库明细', data_type: 'json', is_form_visible: true, form_col_span: 24, sort_order: 7 },
    { entity_name: 'stock_out', field_name: 'remark', display_name: '备注', data_type: 'text', is_list_visible: false, is_form_visible: true, form_col_span: 24, sort_order: 8 }
  ]);
  
  // 调拨单字段
  await knex('sys_field').insert([
    { entity_name: 'stock_transfer', field_name: 'transfer_no', display_name: '调拨单号', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 1 },
    { entity_name: 'stock_transfer', field_name: 'from_warehouse_id', display_name: '调出仓库', data_type: 'reference', ref_entity: 'warehouse', ref_display: 'warehouse_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 2 },
    { entity_name: 'stock_transfer', field_name: 'to_warehouse_id', display_name: '调入仓库', data_type: 'reference', ref_entity: 'warehouse', ref_display: 'warehouse_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 3 },
    { entity_name: 'stock_transfer', field_name: 'transfer_date', display_name: '调拨日期', data_type: 'date', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 4, default_value: 'today' },
    { entity_name: 'stock_transfer', field_name: 'status', display_name: '状态', data_type: 'enum', enum_options: JSON.stringify([{label:'草稿',value:'draft'},{label:'已完成',value:'completed'}]), default_value: 'draft', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 5 },
    { entity_name: 'stock_transfer', field_name: 'items', display_name: '调拨明细', data_type: 'json', is_form_visible: true, form_col_span: 24, sort_order: 6 },
    { entity_name: 'stock_transfer', field_name: 'remark', display_name: '备注', data_type: 'text', is_list_visible: false, is_form_visible: true, form_col_span: 24, sort_order: 7 }
  ]);
  
  // 库存盘点字段
  await knex('sys_field').insert([
    { entity_name: 'stock_check', field_name: 'check_no', display_name: '盘点单号', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 1 },
    { entity_name: 'stock_check', field_name: 'warehouse_id', display_name: '盘点仓库', data_type: 'reference', ref_entity: 'warehouse', ref_display: 'warehouse_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 2 },
    { entity_name: 'stock_check', field_name: 'check_date', display_name: '盘点日期', data_type: 'date', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 3, default_value: 'today' },
    { entity_name: 'stock_check', field_name: 'status', display_name: '状态', data_type: 'enum', enum_options: JSON.stringify([{label:'草稿',value:'draft'},{label:'盘点中',value:'checking'},{label:'已完成',value:'completed'}]), default_value: 'draft', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 4 },
    { entity_name: 'stock_check', field_name: 'items', display_name: '盘点明细', data_type: 'json', is_form_visible: true, form_col_span: 24, sort_order: 5 },
    { entity_name: 'stock_check', field_name: 'remark', display_name: '备注', data_type: 'text', is_list_visible: false, is_form_visible: true, form_col_span: 24, sort_order: 6 }
  ]);
  
  // ==================== 4. 财务管理模块 ====================
  
  await knex('sys_entity').insert([
    { entity_name: 'account', display_name: '账户', description: '资金账户管理', is_system: true, enable_log: true },
    { entity_name: 'receipt', display_name: '收款单', description: '收款管理', is_system: true, enable_log: true },
    { entity_name: 'payment', display_name: '付款单', description: '付款管理', is_system: true, enable_log: true }
  ]);
  
  // 账户字段
  await knex('sys_field').insert([
    { entity_name: 'account', field_name: 'account_name', display_name: '账户名称', data_type: 'string', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 1 },
    { entity_name: 'account', field_name: 'account_type', display_name: '账户类型', data_type: 'enum', enum_options: JSON.stringify([{label:'现金',value:'cash'},{label:'银行',value:'bank'},{label:'微信',value:'wechat'},{label:'支付宝',value:'alipay'},{label:'其他',value:'other'}]), is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 2 },
    { entity_name: 'account', field_name: 'bank_name', display_name: '开户行', data_type: 'string', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 3 },
    { entity_name: 'account', field_name: 'account_no', display_name: '账号', data_type: 'string', is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 4 },
    { entity_name: 'account', field_name: 'initial_balance', display_name: '期初余额', data_type: 'decimal', data_precision: 2, is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 5 },
    { entity_name: 'account', field_name: 'current_balance', display_name: '当前余额', data_type: 'decimal', data_precision: 2, is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 6 },
    { entity_name: 'account', field_name: 'status', display_name: '状态', data_type: 'enum', enum_options: JSON.stringify([{label:'启用',value:'active'},{label:'停用',value:'inactive'}]), default_value: 'active', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 7 }
  ]);
  
  // 收款单字段
  await knex('sys_field').insert([
    { entity_name: 'receipt', field_name: 'receipt_no', display_name: '收款单号', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 1 },
    { entity_name: 'receipt', field_name: 'customer_id', display_name: '客户', data_type: 'reference', ref_entity: 'customer', ref_display: 'customer_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 2 },
    { entity_name: 'receipt', field_name: 'account_id', display_name: '收款账户', data_type: 'reference', ref_entity: 'account', ref_display: 'account_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 3 },
    { entity_name: 'receipt', field_name: 'receipt_date', display_name: '收款日期', data_type: 'date', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 4, default_value: 'today' },
    { entity_name: 'receipt', field_name: 'amount', display_name: '收款金额', data_type: 'decimal', data_precision: 2, is_required: true, is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 5 },
    { entity_name: 'receipt', field_name: 'receipt_type', display_name: '收款类型', data_type: 'enum', enum_options: JSON.stringify([{label:'销售收款',value:'sale'},{label:'预收款',value:'advance'},{label:'其他',value:'other'}]), is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 6 },
    { entity_name: 'receipt', field_name: 'status', display_name: '状态', data_type: 'enum', enum_options: JSON.stringify([{label:'草稿',value:'draft'},{label:'已确认',value:'confirmed'}]), default_value: 'draft', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 7 },
    { entity_name: 'receipt', field_name: 'remark', display_name: '备注', data_type: 'text', is_list_visible: false, is_form_visible: true, form_col_span: 24, sort_order: 8 }
  ]);
  
  // 付款单字段
  await knex('sys_field').insert([
    { entity_name: 'payment', field_name: 'payment_no', display_name: '付款单号', data_type: 'string', is_required: true, is_unique: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 1 },
    { entity_name: 'payment', field_name: 'supplier_id', display_name: '供应商', data_type: 'reference', ref_entity: 'supplier', ref_display: 'supplier_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 2 },
    { entity_name: 'payment', field_name: 'account_id', display_name: '付款账户', data_type: 'reference', ref_entity: 'account', ref_display: 'account_name', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 3 },
    { entity_name: 'payment', field_name: 'payment_date', display_name: '付款日期', data_type: 'date', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 4, default_value: 'today' },
    { entity_name: 'payment', field_name: 'amount', display_name: '付款金额', data_type: 'decimal', data_precision: 2, is_required: true, is_list_visible: true, is_form_visible: true, form_col_span: 12, sort_order: 5 },
    { entity_name: 'payment', field_name: 'payment_type', display_name: '付款类型', data_type: 'enum', enum_options: JSON.stringify([{label:'采购付款',value:'purchase'},{label:'预付款',value:'advance'},{label:'其他',value:'other'}]), is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 6 },
    { entity_name: 'payment', field_name: 'status', display_name: '状态', data_type: 'enum', enum_options: JSON.stringify([{label:'草稿',value:'draft'},{label:'已确认',value:'confirmed'}]), default_value: 'draft', is_required: true, is_list_visible: true, is_searchable: true, is_form_visible: true, form_col_span: 12, sort_order: 7 },
    { entity_name: 'payment', field_name: 'remark', display_name: '备注', data_type: 'text', is_list_visible: false, is_form_visible: true, form_col_span: 24, sort_order: 8 }
  ]);
  
  // ==================== 5. 创建页面配置 ====================
  
  const businessEntities = [
    'purchase_order', 'purchase_in', 'purchase_return',
    'sale_order', 'sale_out', 'sale_return',
    'inventory', 'stock_in', 'stock_out', 'stock_transfer', 'stock_check',
    'account', 'receipt', 'payment'
  ];
  
  for (const entity of businessEntities) {
    await knex('sys_page').insert([
      {
        page_code: `${entity}_list`,
        page_name: `${entity}列表`,
        page_type: 'list',
        entity_name: entity
      },
      {
        page_code: `${entity}_form`,
        page_name: `${entity}表单`,
        page_type: 'form',
        entity_name: entity
      }
    ]);
  }
  
  // ==================== 6. 创建菜单配置 ====================
  
  // 获取当前最大菜单ID
  const maxMenu = await knex('sys_menu').max('id as maxId').first();
  let nextMenuId = (maxMenu.maxId || 0) + 1;
  
  const menus = [
    { id: nextMenuId++, parent_id: 0, menu_name: '采购管理', menu_code: 'purchase', menu_type: 'folder', icon: 'cart', sort_order: 2 },
    { id: nextMenuId++, parent_id: maxMenu.maxId + 1, menu_name: '采购订单', menu_code: 'purchase_order', menu_type: 'page', page_code: 'purchase_order_list', icon: 'document', sort_order: 1 },
    { id: nextMenuId++, parent_id: maxMenu.maxId + 1, menu_name: '采购入库', menu_code: 'purchase_in', menu_type: 'page', page_code: 'purchase_in_list', icon: 'document-checked', sort_order: 2 },
    { id: nextMenuId++, parent_id: maxMenu.maxId + 1, menu_name: '采购退货', menu_code: 'purchase_return', menu_type: 'page', page_code: 'purchase_return_list', icon: 'document-delete', sort_order: 3 },
    
    { id: nextMenuId++, parent_id: 0, menu_name: '销售管理', menu_code: 'sale', menu_type: 'folder', icon: 'sell', sort_order: 3 },
    { id: nextMenuId++, parent_id: maxMenu.maxId + 5, menu_name: '销售订单', menu_code: 'sale_order', menu_type: 'page', page_code: 'sale_order_list', icon: 'document', sort_order: 1 },
    { id: nextMenuId++, parent_id: maxMenu.maxId + 5, menu_name: '销售出库', menu_code: 'sale_out', menu_type: 'page', page_code: 'sale_out_list', icon: 'document-checked', sort_order: 2 },
    { id: nextMenuId++, parent_id: maxMenu.maxId + 5, menu_name: '销售退货', menu_code: 'sale_return', menu_type: 'page', page_code: 'sale_return_list', icon: 'document-delete', sort_order: 3 },
    
    { id: nextMenuId++, parent_id: 0, menu_name: '库存管理', menu_code: 'inventory', menu_type: 'folder', icon: 'box', sort_order: 4 },
    { id: nextMenuId++, parent_id: maxMenu.maxId + 9, menu_name: '库存台账', menu_code: 'inventory_list', menu_type: 'page', page_code: 'inventory_list', icon: 'data-line', sort_order: 1 },
    { id: nextMenuId++, parent_id: maxMenu.maxId + 9, menu_name: '入库单', menu_code: 'stock_in', menu_type: 'page', page_code: 'stock_in_list', icon: 'bottom', sort_order: 2 },
    { id: nextMenuId++, parent_id: maxMenu.maxId + 9, menu_name: '出库单', menu_code: 'stock_out', menu_type: 'page', page_code: 'stock_out_list', icon: 'top', sort_order: 3 },
    { id: nextMenuId++, parent_id: maxMenu.maxId + 9, menu_name: '调拨单', menu_code: 'stock_transfer', menu_type: 'page', page_code: 'stock_transfer_list', icon: 'refresh', sort_order: 4 },
    { id: nextMenuId++, parent_id: maxMenu.maxId + 9, menu_name: '库存盘点', menu_code: 'stock_check', menu_type: 'page', page_code: 'stock_check_list', icon: 'search', sort_order: 5 },
    
    { id: nextMenuId++, parent_id: 0, menu_name: '财务管理', menu_code: 'finance', menu_type: 'folder', icon: 'money', sort_order: 5 },
    { id: nextMenuId++, parent_id: maxMenu.maxId + 15, menu_name: '账户管理', menu_code: 'account', menu_type: 'page', page_code: 'account_list', icon: 'wallet', sort_order: 1 },
    { id: nextMenuId++, parent_id: maxMenu.maxId + 15, menu_name: '收款单', menu_code: 'receipt', menu_type: 'page', page_code: 'receipt_list', icon: 'plus', sort_order: 2 },
    { id: nextMenuId++, parent_id: maxMenu.maxId + 15, menu_name: '付款单', menu_code: 'payment', menu_type: 'page', page_code: 'payment_list', icon: 'minus', sort_order: 3 }
  ];
  
  for (const menu of menus) {
    await knex('sys_menu').insert(menu).onConflict('menu_code').ignore();
  }
  
  // ==================== 7. 创建编码规则 ====================
  
  await knex('sys_sequence').insert([
    { seq_code: 'purchase_order', seq_name: '采购订单号', prefix: 'PO', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
    { seq_code: 'purchase_in', seq_name: '采购入库单号', prefix: 'PI', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
    { seq_code: 'purchase_return', seq_name: '采购退货单号', prefix: 'PR', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
    { seq_code: 'sale_order', seq_name: '销售订单号', prefix: 'SO', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
    { seq_code: 'sale_out', seq_name: '销售出库单号', prefix: 'SOO', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
    { seq_code: 'sale_return', seq_name: '销售退货单号', prefix: 'SR', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
    { seq_code: 'stock_in', seq_name: '入库单号', prefix: 'SI', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
    { seq_code: 'stock_out', seq_name: '出库单号', prefix: 'SO', prefix: 'SO', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
    { seq_code: 'stock_transfer', seq_name: '调拨单号', prefix: 'ST', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
    { seq_code: 'stock_check', seq_name: '盘点单号', prefix: 'SC', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
    { seq_code: 'receipt', seq_name: '收款单号', prefix: 'RE', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
    { seq_code: 'payment', seq_name: '付款单号', prefix: 'PA', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' }
  ]).onConflict('seq_code').ignore();
  
  // ==================== 8. 创建权限项 ====================
  
  const permissionEntities = [
    'purchase_order', 'purchase_in', 'purchase_return',
    'sale_order', 'sale_out', 'sale_return',
    'inventory', 'stock_in', 'stock_out', 'stock_transfer', 'stock_check',
    'account', 'receipt', 'payment'
  ];
  
  const actions = ['create', 'read', 'update', 'delete'];
  const permissions = [];
  
  for (const entity of permissionEntities) {
    for (const action of actions) {
      permissions.push({
        perm_code: `${entity}:${action}`,
        perm_name: `${entity}-${action === 'create' ? '创建' : action === 'read' ? '查看' : action === 'update' ? '编辑' : '删除'}`,
        perm_type: 'entity',
        resource: entity,
        action: action
      });
    }
  }
  
  for (const perm of permissions) {
    await knex('sys_permission').insert(perm).onConflict('perm_code').ignore();
  }
  
  // 给超级管理员角色分配所有新权限
  const superAdminRole = await knex('sys_role').where('role_code', 'super_admin').first();
  if (superAdminRole) {
    const newPerms = await knex('sys_permission').select('id');
    for (const perm of newPerms) {
      await knex('sys_role_permission').insert({
        role_id: superAdminRole.id,
        permission_id: perm.id
      }).onConflict(['role_id', 'permission_id']).ignore();
    }
  }
  
  // ==================== 9. 创建审批流程 ====================
  
  await knex('sys_workflow').insert([
    {
      workflow_code: 'purchase_approval',
      workflow_name: '采购审批',
      entity_name: 'purchase_order',
      flow_config: JSON.stringify({
        nodes: [
          { id: 'draft', name: '草稿', type: 'start' },
          { id: 'pending', name: '待审核', type: 'approval', assigneeType: 'role', assigneeValue: 'manager' },
          { id: 'approved', name: '已审核', type: 'end' },
          { id: 'rejected', name: '已驳回', type: 'end' }
        ],
        transitions: [
          { from: 'draft', to: 'pending', action: 'submit', name: '提交审核' },
          { from: 'pending', to: 'approved', action: 'approve', name: '通过' },
          { from: 'pending', to: 'rejected', action: 'reject', name: '驳回' },
          { from: 'rejected', to: 'draft', action: 'reedit', name: '重新编辑' }
        ]
      })
    },
    {
      workflow_code: 'sale_approval',
      workflow_name: '销售审批',
      entity_name: 'sale_order',
      flow_config: JSON.stringify({
        nodes: [
          { id: 'draft', name: '草稿', type: 'start' },
          { id: 'pending', name: '待审核', type: 'approval', assigneeType: 'role', assigneeValue: 'manager' },
          { id: 'approved', name: '已审核', type: 'end' },
          { id: 'rejected', name: '已驳回', type: 'end' }
        ],
        transitions: [
          { from: 'draft', to: 'pending', action: 'submit', name: '提交审核' },
          { from: 'pending', to: 'approved', action: 'approve', name: '通过' },
          { from: 'pending', to: 'rejected', action: 'reject', name: '驳回' },
          { from: 'rejected', to: 'draft', action: 'reedit', name: '重新编辑' }
        ]
      })
    }
  ]).onConflict('workflow_code').ignore();
  
  console.log('Phase 2 业务模块配置完成');
};
