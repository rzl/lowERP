/**
 * 为 sys_user 表添加微信登录相关字段
 */
exports.up = async function(knex) {
  await knex.schema.table('sys_user', (table) => {
    table.string('wx_openid', 100).nullable().index();
    table.string('wx_unionid', 100).nullable();
    table.string('wx_nickname', 100).nullable();
    table.string('wx_avatar', 500).nullable();
  });
};

exports.down = async function(knex) {
  await knex.schema.table('sys_user', (table) => {
    table.dropColumn('wx_openid');
    table.dropColumn('wx_unionid');
    table.dropColumn('wx_nickname');
    table.dropColumn('wx_avatar');
  });
};
