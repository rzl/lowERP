/**
 * 创建租户表
 */
exports.up = async function(knex) {
  await knex.schema.createTable('sys_tenant', (table) => {
    table.increments('id').primary();
    table.string('tenant_code', 50).notNullable().unique();
    table.string('tenant_name', 100).notNullable();
    table.string('status', 20).defaultTo('active'); // active/suspended/expired
    table.string('package_type', 20).defaultTo('standard'); // free/standard/pro/enterprise
    table.date('expire_date');
    table.string('admin_email', 100);
    table.string('admin_phone', 20);
    table.string('db_path').notNullable();
    table.string('storage_path').notNullable();
    table.text('config_json'); // JSON
    table.timestamps(true, true); // created_at, updated_at
  });
  
  // 插入默认租户
  await knex('sys_tenant').insert({
    tenant_code: 'default',
    tenant_name: '默认租户',
    status: 'active',
    package_type: 'enterprise',
    db_path: './data/tenants/default/erp.db',
    storage_path: './data/tenants/default/files'
  });
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('sys_tenant');
};
