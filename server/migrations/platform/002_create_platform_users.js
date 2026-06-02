/**
 * 创建平台超级管理员表
 */
exports.up = async function(knex) {
  await knex.schema.createTable('sys_platform_user', (table) => {
    table.increments('id').primary();
    table.string('username', 50).notNullable().unique();
    table.string('password_hash').notNullable();
    table.string('real_name', 50);
    table.string('email', 100);
    table.string('phone', 20);
    table.string('status', 20).defaultTo('active');
    table.dateTime('last_login_at');
    table.timestamps(true, true);
  });
  
  // 插入默认超级管理员 (密码: admin123)
  const bcrypt = require('bcryptjs');
  const hash = await bcrypt.hash('admin123', 10);
  
  await knex('sys_platform_user').insert({
    username: 'admin',
    password_hash: hash,
    real_name: '超级管理员',
    email: 'admin@lowerp.com',
    status: 'active'
  });
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('sys_platform_user');
};
