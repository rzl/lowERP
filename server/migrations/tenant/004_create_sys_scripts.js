/**
 * 创建业务脚本表
 */
exports.up = async function(knex) {
  await knex.schema.createTable('sys_script', (table) => {
    table.increments('id').primary();
    table.string('script_name', 100).notNullable();
    table.string('script_code', 50).notNullable().unique();
    table.string('script_type', 30).notNullable(); // validation/compute/event/api/schedule
    table.string('entity_name', 50);
    table.string('event_trigger', 50); // before_insert/after_update/...
    table.text('script_content').notNullable();
    table.boolean('is_enabled').defaultTo(true);
    table.text('description');
    table.timestamps(true, true);
    
    table.index(['entity_name', 'event_trigger']);
    table.index('script_code');
  });
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('sys_script');
};
