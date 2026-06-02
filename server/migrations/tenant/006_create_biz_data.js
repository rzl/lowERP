/**
 * 创建业务数据存储表（统一宽表）
 */
exports.up = async function(knex) {
  // 业务数据主表
  await knex.schema.createTable('biz_data', (table) => {
    table.increments('id').primary();
    table.string('entity_name', 50).notNullable();
    table.string('status', 30);
    table.integer('owner_id');
    table.text('data_json').notNullable(); // JSON格式存储所有业务字段
    table.timestamps(true, true);
    table.integer('created_by');
    table.integer('updated_by');
    table.dateTime('deleted_at'); // 软删除
    table.integer('deleted_by');
    table.integer('version').defaultTo(1);
    
    // 索引
    table.index('entity_name');
    table.index(['entity_name', 'status']);
    table.index(['entity_name', 'owner_id']);
    table.index(['entity_name', 'created_at']);
    table.index(['entity_name', 'deleted_at']);
  });
  
  // 数据变更历史表
  await knex.schema.createTable('biz_data_history', (table) => {
    table.increments('id').primary();
    table.integer('data_id').notNullable();
    table.string('entity_name', 50).notNullable();
    table.string('operation', 20).notNullable(); // create/update/delete
    table.text('old_data_json');
    table.text('new_data_json');
    table.integer('operator_id');
    table.string('operator_name', 50);
    table.dateTime('created_at').defaultTo(knex.fn.now());
    
    table.index('data_id');
    table.index('entity_name');
  });
  
  // 文件记录表
  await knex.schema.createTable('sys_file', (table) => {
    table.increments('id').primary();
    table.string('original_name', 200).notNullable();
    table.string('file_name', 100).notNullable();
    table.string('file_path', 500).notNullable();
    table.integer('file_size');
    table.string('mime_type', 100);
    table.string('ref_entity', 50);
    table.integer('ref_record_id');
    table.string('ref_field', 50);
    table.integer('uploaded_by');
    table.dateTime('uploaded_at').defaultTo(knex.fn.now());
  });
  
  // 操作日志表
  await knex.schema.createTable('sys_operation_log', (table) => {
    table.increments('id').primary();
    table.string('log_type', 20).defaultTo('operation'); // operation/login/error
    table.integer('user_id');
    table.string('user_name', 50);
    table.string('action', 100).notNullable();
    table.string('entity_name', 50);
    table.integer('record_id');
    table.text('detail'); // JSON
    table.string('ip_address', 50);
    table.text('user_agent');
    table.dateTime('created_at').defaultTo(knex.fn.now());
    
    table.index('user_id');
    table.index('entity_name');
    table.index('created_at');
  });
  
  // 编码序列号表
  await knex.schema.createTable('sys_sequence', (table) => {
    table.increments('id').primary();
    table.string('seq_code', 50).notNullable().unique();
    table.string('seq_name', 50);
    table.integer('current_value').defaultTo(0);
    table.integer('step').defaultTo(1);
    table.string('prefix', 20);
    table.string('suffix', 20);
    table.string('date_format', 20); // YYYYMM
    table.integer('padding_length').defaultTo(4);
    table.string('reset_pattern', 20); // daily/monthly/yearly
    table.dateTime('last_reset_at');
  });
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('sys_sequence');
  await knex.schema.dropTableIfExists('sys_operation_log');
  await knex.schema.dropTableIfExists('sys_file');
  await knex.schema.dropTableIfExists('biz_data_history');
  await knex.schema.dropTableIfExists('biz_data');
};
