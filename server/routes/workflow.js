const express = require('express');
const { authenticate } = require('../middleware/auth');
const workflowEngine = require('../core/workflow-engine');
const { getCurrentDb, getCurrentUser } = require('../core/context');
const response = require('../utils/response');

const router = express.Router();

router.use(authenticate);

/**
 * GET /api/workflow/:workflowCode
 * 获取流程定义
 */
router.get('/:workflowCode', async (req, res, next) => {
  try {
    const { workflowCode } = req.params;
    const db = getCurrentDb();
    
    const workflow = await db('sys_workflow')
      .where('workflow_code', workflowCode)
      .first();
    
    if (!workflow) {
      return res.status(404).json(response.notFound('流程不存在'));
    }
    
    res.json(response.success(workflow));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/workflow/start
 * 启动流程实例
 */
router.post('/start', async (req, res, next) => {
  try {
    const { workflowCode, entityName, recordId } = req.body;
    
    const result = await workflowEngine.startInstance(workflowCode, entityName, recordId);
    res.json(response.success(result, '流程启动成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * POST /api/workflow/transition
 * 执行流程动作
 */
router.post('/transition', async (req, res, next) => {
  try {
    const { instanceId, action, comment, params = {} } = req.body;
    
    const result = await workflowEngine.transition(instanceId, action, { comment, ...params });
    res.json(response.success(result, '操作成功'));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/workflow/instance/:instanceId
 * 获取流程实例状态
 */
router.get('/instance/:instanceId', async (req, res, next) => {
  try {
    const { instanceId } = req.params;
    const db = getCurrentDb();
    
    const instance = await db('sys_workflow_instance')
      .where('id', instanceId)
      .first();
    
    if (!instance) {
      return res.status(404).json(response.notFound('流程实例不存在'));
    }
    
    const history = await workflowEngine.getInstanceHistory(instanceId);
    
    res.json(response.success({
      ...instance,
      history
    }));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/workflow/todo
 * 获取待办列表
 */
router.get('/todo', async (req, res, next) => {
  try {
    const user = getCurrentUser();
    const { page = 1, pageSize = 20 } = req.query;
    
    // 获取用户的角色
    const db = getCurrentDb();
    const roles = await db('sys_role')
      .join('sys_user_role', 'sys_role.id', 'sys_user_role.role_id')
      .where('sys_user_role.user_id', user.id)
      .select('sys_role.role_code');
    
    const result = await workflowEngine.getTodoList(user.id, roles.map(r => r.role_code), {
      page: Number(page),
      pageSize: Number(pageSize)
    });
    
    res.json(response.success(result));
  } catch (err) {
    next(err);
  }
});

/**
 * GET /api/workflow/done
 * 获取已办列表
 */
router.get('/done', async (req, res, next) => {
  try {
    const user = getCurrentUser();
    const db = getCurrentDb();
    const { page = 1, pageSize = 20 } = req.query;
    
    const offset = (page - 1) * pageSize;
    
    const list = await db('sys_workflow_task')
      .where('assignee_id', user.id)
      .where('status', 'done')
      .orderBy('handled_at', 'desc')
      .limit(pageSize)
      .offset(offset);
    
    const countResult = await db('sys_workflow_task')
      .where('assignee_id', user.id)
      .where('status', 'done')
      .count('* as total')
      .first();
    
    res.json(response.success({
      list,
      pagination: {
        page: Number(page),
        pageSize: Number(pageSize),
        total: countResult.total,
        totalPages: Math.ceil(countResult.total / pageSize)
      }
    }));
  } catch (err) {
    next(err);
  }
});

module.exports = router;
