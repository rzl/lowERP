const { getCurrentDb } = require('./context');
const dayjs = require('dayjs');
const logger = require('../utils/logger');

/**
 * 编码序列号生成器
 * 根据配置自动生成业务编码
 */
class SequenceGenerator {
  /**
   * 生成编码
   * @param {string} seqCode - 序列编码
   * @param {Object} context - 上下文变量
   */
  async generate(seqCode, context = {}) {
    const db = getCurrentDb();
    
    if (!db) throw new Error('数据库连接未初始化');
    
    const seq = await db('sys_sequence')
      .where('seq_code', seqCode)
      .first();
    
    if (!seq) {
      throw new Error(`序列号规则不存在: ${seqCode}`);
    }
    
    // 检查是否需要重置
    const now = dayjs();
    let shouldReset = false;
    
    if (seq.reset_pattern && seq.last_reset_at) {
      const lastReset = dayjs(seq.last_reset_at);
      switch (seq.reset_pattern) {
        case 'daily':
          shouldReset = !lastReset.isSame(now, 'day');
          break;
        case 'monthly':
          shouldReset = !lastReset.isSame(now, 'month');
          break;
        case 'yearly':
          shouldReset = !lastReset.isSame(now, 'year');
          break;
      }
    }
    
    // 使用原子更新获取下一个序号
    let nextValue;
    
    if (shouldReset) {
      await db('sys_sequence')
        .where('id', seq.id)
        .update({
          current_value: seq.step,
          last_reset_at: now.toDate()
        });
      nextValue = seq.step;
    } else {
      await db('sys_sequence')
        .where('id', seq.id)
        .increment('current_value', seq.step);
      
      const updated = await db('sys_sequence')
        .where('id', seq.id)
        .first();
      nextValue = updated.current_value;
    }
    
    // 格式化编码
    const dateStr = seq.date_format ? now.format(seq.date_format) : '';
    const paddedNum = String(nextValue).padStart(seq.padding_length || 4, '0');
    
    return `${seq.prefix || ''}${dateStr}${paddedNum}${seq.suffix || ''}`;
  }
  
  /**
   * 创建默认序列号规则
   */
  async createDefaultSequences() {
    const db = getCurrentDb();
    
    const defaults = [
      { seq_code: 'product', seq_name: '商品编码', prefix: 'SP', padding_length: 6 },
      { seq_code: 'supplier', seq_name: '供应商编码', prefix: 'SU', padding_length: 4 },
      { seq_code: 'customer', seq_name: '客户编码', prefix: 'CU', padding_length: 4 },
      { seq_code: 'purchase_order', seq_name: '采购订单号', prefix: 'PO', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
      { seq_code: 'purchase_in', seq_name: '采购入库单号', prefix: 'PI', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
      { seq_code: 'sale_order', seq_name: '销售订单号', prefix: 'SO', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
      { seq_code: 'sale_out', seq_name: '销售出库单号', prefix: 'SOO', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
      { seq_code: 'stock_in', seq_name: '入库单号', prefix: 'SI', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
      { seq_code: 'stock_out', seq_name: '出库单号', prefix: 'SO', prefix: 'SO', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
      { seq_code: 'stock_transfer', seq_name: '调拨单号', prefix: 'ST', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
      { seq_code: 'receipt', seq_name: '收款单号', prefix: 'RE', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' },
      { seq_code: 'payment', seq_name: '付款单号', prefix: 'PA', date_format: 'YYYYMMDD', padding_length: 4, reset_pattern: 'daily' }
    ];
    
    for (const seq of defaults) {
      const exists = await db('sys_sequence').where('seq_code', seq.seq_code).first();
      if (!exists) {
        await db('sys_sequence').insert(seq);
      }
    }
    
    logger.info('默认序列号规则创建完成');
  }
}

module.exports = new SequenceGenerator();
