/**
 * 创建实体定义表和字段定义表
 */
exports.up = async function(knex) {
  // 实体定义表
  await knex.schema.createTable('sys_entity', (table) => {
    table.increments('id').primary();
    table.string('entity_name', 50).notNullable().unique();
    table.string('display_name', 100).notNullable();
    table.text('description');
    table.string('table_name', 50).defaultTo('biz_data');
    table.boolean('is_system').defaultTo(false);
    table.boolean('is_tree').defaultTo(false);
    table.string('tree_field', 50);
    table.string('status_field', 50);
    table.boolean('enable_workflow').defaultTo(false);
    table.boolean('enable_log').defaultTo(true);
    table.text('config_json'); // JSON
    table.timestamps(true, true);
  });
  
  // 字段定义表
  await knex.schema.createTable('sys_field', (table) => {
    table.increments('id').primary();
    table.string('entity_name', 50).notNullable();
    table.string('field_name', 50).notNullable();
    table.string('display_name', 100).notNullable();
    table.text('description');
    table.string('data_type', 30).notNullable();
    table.integer('data_length');
    table.integer('data_precision');
    table.boolean('is_required').defaultTo(false);
    table.boolean('is_unique').defaultTo(false);
    table.string('default_value', 200);
    table.string('regex_pattern', 200);
    table.float('min_value');
    table.float('max_value');
    table.string('ref_entity', 50);
    table.string('ref_field', 50).defaultTo('id');
    table.string('ref_display', 50);
    table.text('ref_filter'); // JSON
    table.text('enum_options'); // JSON
    table.integer('sort_order').defaultTo(0);
    table.boolean('is_searchable').defaultTo(true);
    table.boolean('is_list_visible').defaultTo(true);
    table.boolean('is_form_visible').defaultTo(true);
    table.integer('form_col_span').defaultTo(12);
    table.string('form_section', 50);
    table.integer('list_width');
    table.boolean('list_sortable').defaultTo(false);
    table.text('compute_script');
    table.string('placeholder', 200);
    table.string('help_text', 500);
    table.timestamps(true, true);
    
    table.unique(['entity_name', 'field_name']);
    table.index('entity_name');
  });
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('sys_field');
  await knex.schema.dropTableIfExists('sys_entity');
};
