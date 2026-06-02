const { getCurrentDb, getCurrentUser } = require('./context');
const entityManager = require('./entity-manager');
const logger = require('../utils/logger');

/**
 * 工作流引擎（简化版状态机）
 * 支持审批流转、会签、条件分支
 */
class WorkflowEngine {
  /**
   * 启动流程实例
   */
  async startInstance(workflowCode, entityName, recordId) {
    const db = getCurrentDb();
    const user = getCurrentUser();
    
    const workflow = await db('sys_workflow')
      .where('workflow_code', workflowCode)
      .first();
    
    if (!workflow) {
      throw new Error(`流程定义不存在: ${workflowCode}`);
    }
    
    const flowConfig = JSON.parse(workflow.flow_config);
    const startNode = flowConfig.nodes.find(n => n.type === 'start');
    
    if (!startNode) {
      throw new Error('流程定义缺少开始节点');
    }
    
    // 创建流程实例
    const [instanceId] = await db('sys_workflow_instance').insert({
      workflow_id: workflow.id,
      entity_name: entityName,
      record_id: recordId,
      current_node: startNode.id,
      starter_id: user?.id,
      context_json: JSON.stringify({ starter: user?.id })
    });
    
    logger.info('流程实例启动', { workflowCode, instanceId, recordId });
    
    // 自动推进到第一个审批节点（如果存在submit动作）
    const submitTransition = flowConfig.transitions.find(
      t => t.from === startNode.id && t.action === 'submit'
    );
    
    if (submitTransition) {
      await this.transition(instanceId, 'submit');
    }
    
    return { instanceId, currentNode: startNode.id };
  }
  
  /**
   * 执行流程动作（审批/驳回/...）
   */
  async transition(instanceId, action, params = {}) {
    const db = getCurrentDb();
    const user = getCurrentUser();
    
    const instance = await db('sys_workflow_instance')
      .where('id', instanceId)
      .first();
    
    if (!instance) {
      throw new Error('流程实例不存在');
    }
    
    if (instance.status !== 'running') {
      throw new Error('流程已结束');
    }
    
    const workflow = await db('sys_workflow')
      .where('id', instance.workflow_id)
      .first();
    
    const flowConfig = JSON.parse(workflow.flow_config);
    
    // 查找有效转换
    const transition = flowConfig.transitions.find(
      t => t.from === instance.current_node && t.action === action
    );
    
    if (!transition) {
      throw new Error(`当前状态不允许执行动作: ${action}`);
    }
    
    // 关闭当前待办任务
    await db('sys_workflow_task')
      .where({
        instance_id: instanceId,
        status: 'pending'
      })
      .update({
        status: 'done',
        action,
        comment: params.comment || '',
        handled_at: new Date()
      });
    
    // 推进到目标节点
    await db('sys_workflow_instance')
      .where('id', instanceId)
      .update({ current_node: transition.to });
    
    const targetNode = flowConfig.nodes.find(n => n.id === transition.to);
    
    // 如果是结束节点
    if (targetNode.type === 'end') {
      await db('sys_workflow_instance')
        .where('id', instanceId)
        .update({
          status: 'completed',
          completed_at: new Date()
        });
      
      // 更新业务记录状态
      await entityManager.update(instance.entity_name, instance.record_id, {
        status: transition.to
      });
      
      logger.info('流程结束', { instanceId, node: targetNode.id });
      return { status: 'completed', node: targetNode.id };
    }
    
    // 创建新待办任务
    const task = {
      instance_id: instanceId,
      node_id: targetNode.id,
      status: 'pending'
    };
    
    // 确定任务分配人
    if (targetNode.assigneeType === 'user') {
      task.assignee_id = targetNode.assigneeValue;
    } else if (targetNode.assigneeType === 'role') {
      task.assignee_role = targetNode.assigneeValue;
    } else if (targetNode.assigneeType === 'starter') {
      task.assignee_id = instance.starter_id;
    }
    
    await db('sys_workflow_task').insert(task);
    
    // 更新业务记录状态
    await entityManager.update(instance.entity_name, instance.record_id, {
      status: transition.to
    });
    
    logger.info('流程推进', { instanceId, from: transition.from, to: transition.to, action });
    
    return { status: 'running', node: targetNode.id };
  }
  
  /**
   * 获取用户的待办任务列表
   */
  async getTodoList(userId, roleCodes = [], options = {}) {
    const db = getCurrentDb();
    
    const { page = 1, pageSize = 20 } = options;
    
    let query = db('sys_workflow_task')
      .where('sys_workflow_task.status', 'pending')
      .where(builder => {
        builder.where('assignee_id', userId);
        if (roleCodes.length > 0) {
          builder.orWhereIn('assignee_role', roleCodes);
        }
      })
      .leftJoin('sys_workflow_instance', 'sys_workflow_task.instance_id', 'sys_workflow_instance.id')
      .leftJoin('sys_workflow', 'sys_workflow_instance.workflow_id', 'sys_workflow.id')
      .select(
        'sys_workflow_task.id as task_id',
        'sys_workflow_task.instance_id',
        'sys_workflow_task.node_id',
        'sys_workflow_task.assignee_id',
        'sys_workflow_task.assignee_role',
        'sys_workflow_task.created_at',
        'sys_workflow_instance.entity_name',
        'sys_workflow_instance.record_id',
        'sys_workflow_instance.starter_id',
        'sys_workflow.workflow_name',
        'sys_workflow.flow_config'
      )
      .orderBy('sys_workflow_task.created_at', 'desc');
    
    // 统计总数
    const countResult = await query.clone().count('* as total').first();
    const total = countResult.total;
    
    // 分页
    const offset = (page - 1) * pageSize;
    const list = await query.limit(pageSize).offset(offset);
    
    // 获取记录摘要信息
    const enrichedList = await Promise.all(list.map(async item => {
      const record = await entityManager.findById(item.entity_name, item.record_id);
      const flowConfig = JSON.parse(item.flow_config);
      const node = flowConfig.nodes.find(n => n.id === item.node_id);
      
      return {
        ...item,
        node_name: node?.name || item.node_id,
        record_summary: record 
          ? this._buildSummary(item.entity_name, record)
          : '记录已删除'
      };
    }));
    
    return {
      list: enrichedList,
      pagination: {
        page,
        pageSize,
        total,
        totalPages: Math.ceil(total / pageSize)
      }
    };
  }
  
  /**
   * 获取流程实例历史
   */
  async getInstanceHistory(instanceId) {
    const db = getCurrentDb();
    
    const tasks = await db('sys_workflow_task')
      .where('instance_id', instanceId)
      .orderBy('created_at', 'asc')
      .select('*');
    
    return tasks;
  }
  
  /**
   * 构建记录摘要
   */
  _buildSummary(entityName, record) {
    // 根据不同实体构建摘要
    switch (entityName) {
      case 'purchase_order':
        return `${record.order_no || ''} - ${record.supplier_id || ''} - ¥${record.total_amount || 0}`;
      case 'sale_order':
        return `${record.order_no || ''} - ${record.customer_id || ''} - ¥${record.total_amount || 0}`;
      default:
        return `ID: ${record.id}`;
    }
  }
}

module.exports = new WorkflowEngine();
