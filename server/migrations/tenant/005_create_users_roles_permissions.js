/**
 * 创建用户、角色、权限相关表
 */
exports.up = async function(knex) {
  // 角色表
  await knex.schema.createTable('sys_role', (table) => {
    table.increments('id').primary();
    table.string('role_code', 50).notNullable().unique();
    table.string('role_name', 50).notNullable();
    table.text('description');
    table.boolean('is_system').defaultTo(false);
    table.timestamps(true, true);
  });
  
  // 权限表
  await knex.schema.createTable('sys_permission', (table) => {
    table.increments('id').primary();
    table.string('perm_code', 100).notNullable().unique();
    table.string('perm_name', 100).notNullable();
    table.string('perm_type', 20); // entity/menu/action
    table.string('resource', 50);
    table.string('action', 30); // read/create/update/delete/audit
    table.timestamps(true, true);
  });
  
  // 角色权限关联表
  await knex.schema.createTable('sys_role_permission', (table) => {
    table.integer('role_id').notNullable();
    table.integer('permission_id').notNullable();
    table.primary(['role_id', 'permission_id']);
  });
  
  // 用户表
  await knex.schema.createTable('sys_user', (table) => {
    table.increments('id').primary();
    table.string('username', 50).notNullable().unique();
    table.string('password_hash').notNullable();
    table.string('real_name', 50);
    table.string('employee_no', 30);
    table.string('phone', 20);
    table.string('email', 100);
    table.string('avatar', 200);
    table.integer('department_id');
    table.string('status', 20).defaultTo('active'); // active/suspended/left
    table.dateTime('last_login_at');
    table.timestamps(true, true);
  });
  
  // 用户角色关联表
  await knex.schema.createTable('sys_user_role', (table) => {
    table.integer('user_id').notNullable();
    table.integer('role_id').notNullable();
    table.primary(['user_id', 'role_id']);
  });
  
  // 插入默认角色
  await knex('sys_role').insert([
    { role_code: 'super_admin', role_name: '超级管理员', is_system: true },
    { role_code: 'admin', role_name: '管理员', is_system: true },
    { role_code: 'user', role_name: '普通用户', is_system: true }
  ]);
  
  // 插入默认管理员用户 (密码: admin123)
  const bcrypt = require('bcryptjs');
  const hash = await bcrypt.hash('admin123', 10);
  
  const [adminUser] = await knex('sys_user').insert({
    username: 'admin',
    password_hash: hash,
    real_name: '系统管理员',
    status: 'active'
  }).returning('id');
  
  // 关联超级管理员角色
  const superAdminRole = await knex('sys_role').where('role_code', 'super_admin').first();
  if (superAdminRole && adminUser) {
    await knex('sys_user_role').insert({
      user_id: adminUser.id || 1,
      role_id: superAdminRole.id
    });
  }
};

exports.down = async function(knex) {
  await knex.schema.dropTableIfExists('sys_user_role');
  await knex.schema.dropTableIfExists('sys_user');
  await knex.schema.dropTableIfExists('sys_role_permission');
  await knex.schema.dropTableIfExists('sys_permission');
  await knex.schema.dropTableIfExists('sys_role');
};
