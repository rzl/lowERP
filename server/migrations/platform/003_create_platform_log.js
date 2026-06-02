/**
 * 创建平台操作日志表
 */
exports.up = async function(knex) {
  await knex.schema.createTable('sys_platform_log', (table) => {
    table.increments('id').primary();
    table.integer('tenant_id');
    table.integer('operator_id');
    table.string('operator_name', 50);
    table.string('action', 100).notNullable();
    table.text('detail'); // JSON
    table.string('ip_address', 50);
    table.timestamps(true, true);
  });
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('sys_platform_log');
};
