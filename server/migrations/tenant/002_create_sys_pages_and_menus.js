/**
 * 创建页面定义表和菜单配置表
 */
exports.up = async function(knex) {
  // 页面定义表
  await knex.schema.createTable('sys_page', (table) => {
    table.increments('id').primary();
    table.string('page_code', 50).notNullable().unique();
    table.string('page_name', 100).notNullable();
    table.string('page_type', 20).notNullable(); // list/form/detail/report/dashboard
    table.string('entity_name', 50);
    table.string('icon', 50);
    table.text('description');
    table.text('list_config'); // JSON
    table.text('form_config'); // JSON
    table.text('detail_config'); // JSON
    table.text('style_config'); // JSON
    table.text('script_code');
    table.boolean('enable_mobile').defaultTo(true);
    table.boolean('enable_pc').defaultTo(true);
    table.timestamps(true, true);
  });
  
  // 菜单配置表
  await knex.schema.createTable('sys_menu', (table) => {
    table.increments('id').primary();
    table.integer('parent_id').defaultTo(0);
    table.string('menu_name', 50).notNullable();
    table.string('menu_code', 50).notNullable().unique();
    table.string('menu_type', 20).defaultTo('page'); // page/link/folder
    table.string('page_code', 50);
    table.string('icon', 50);
    table.integer('sort_order').defaultTo(0);
    table.string('permission_code', 100);
    table.boolean('is_visible').defaultTo(true);
    table.boolean('is_system').defaultTo(false);
    table.timestamps(true, true);
  });
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('sys_menu');
  await knex.schema.dropTableIfExists('sys_page');
};
