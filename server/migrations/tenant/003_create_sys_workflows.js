/**
 * 创建工作流相关表
 */
exports.up = async function(knex) {
  // 流程定义表
  await knex.schema.createTable('sys_workflow', (table) => {
    table.increments('id').primary();
    table.string('workflow_code', 50).notNullable().unique();
    table.string('workflow_name', 100).notNullable();
    table.string('entity_name', 50).notNullable();
    table.text('description');
    table.boolean('is_enabled').defaultTo(true);
    table.text('flow_config').notNullable(); // JSON
    table.timestamps(true, true);
  });
  
  // 流程实例表
  await knex.schema.createTable('sys_workflow_instance', (table) => {
    table.increments('id').primary();
    table.integer('workflow_id').notNullable();
    table.string('entity_name', 50).notNullable();
    table.integer('record_id').notNullable();
    table.string('current_node', 50).notNullable();
    table.string('status', 20).defaultTo('running'); // running/completed/cancelled
    table.integer('starter_id');
    table.dateTime('started_at').defaultTo(knex.fn.now());
    table.dateTime('completed_at');
    table.text('context_json'); // JSON
  });
  
  // 待办任务表
  await knex.schema.createTable('sys_workflow_task', (table) => {
    table.increments('id').primary();
    table.integer('instance_id').notNullable();
    table.string('node_id', 50).notNullable();
    table.integer('assignee_id');
    table.string('assignee_role', 50);
    table.string('action', 50);
    table.text('comment');
    table.string('status', 20).defaultTo('pending'); // pending/done
    table.dateTime('created_at').defaultTo(knex.fn.now());
    table.dateTime('handled_at');
    
    table.index('instance_id');
    table.index('assignee_id');
    table.index('status');
  });
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('sys_workflow_task');
  await knex.schema.dropTableIfExists('sys_workflow_instance');
  await knex.schema.dropTableIfExists('sys_workflow');
};
