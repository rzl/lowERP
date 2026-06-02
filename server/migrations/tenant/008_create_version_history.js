/**
 * 创建版本历史表，用于实体/页面/工作流/菜单的版本控制
 */
exports.up = async function(knex) {
  await knex.schema.createTable('sys_version_history', (table) => {
    table.increments('id').primary();
    table.string('object_type', 20).notNullable().comment('对象类型: entity/page/workflow/menu');
    table.string('object_code', 50).notNullable().comment('对象编码');
    table.integer('version_no').notNullable().defaultTo(1).comment('版本号');
    table.string('version_name', 100).comment('版本名称');
    table.text('snapshot_json').notNullable().comment('完整快照JSON');
    table.text('change_summary').comment('变更摘要');
    table.integer('created_by').comment('创建人ID');
    table.timestamps(true, true);
    
    table.index(['object_type', 'object_code']);
    table.index('version_no');
  });
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('sys_version_history');
};
