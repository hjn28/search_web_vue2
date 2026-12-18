/**
 * ============================================================================
 * 汇总要点生成任务队列 API 模块
 * ============================================================================
 *
 * 提供汇总要点生成任务的异步队列管理：
 *   1. 新增任务
 *   2. 查询用户任务列表
 *   3. 查看单任务结果
 *   4. 删除任务
 *
 * @module api/zytask
 */

import { httpPost, httpGet } from './req'
import API from './config'

/**
 * 新增汇总要点生成任务
 * @param {Object} data { userId, aiObj, type, qdNeedObj }
 */
export const searchZFZhaiyao = (data) =>
  httpPost({ url: API.task.add, data, loading: true })

/**
 * 根据用户 ID 查询当前所有任务
 * @param {string} userId
 * @returns {Promise<Object>} 任务列表（status: 0=未完成 1=已完成 2=失败）
 */
export const taskQuery = (userId) =>
  httpGet({ url: API.task.user, params: { userId } })

/**
 * 根据任务 ID 查询任务结果
 * @param {string} taskId
 */
export const taskIdQuery = (taskId) =>
  httpGet({ url: API.task.result, params: { taskId } })

/**
 * 上传重要文件（form-data）
 * @param {FormData} data { file, userId, fileName }
 */
export const saveVitalFile = (data) =>
  httpPost({ url: API.task.saveVitalFile, data })

/**
 * 查询用户的重要文件
 * @param {string} userId
 */
export const getVitalFile = (userId) =>
  httpGet({ url: API.task.getVitalFile, params: { userId } })
/**
 * 根据id获取任务树
 * @param {string} userId
 */
export const getTree = (fileId) =>
  httpGet({ url: API.task.getTree, params: { fileId } })
/**
 * 根据id获取任务文件
 * @param {string} id
 */
export const getFile = (id) =>
  httpGet({ url: API.task.file, params: { taskId: id } })

/**
 * 批量删除指定 ID 的任务
 * @param {string[]} data 任务 ID 数组
 */
export const deleteIds = (data) =>
  httpPost({ url: API.task.deleteTask, data })
export const updateVitalTask = (data) =>
  httpPost({ url: API.task.updateVitalTask, data })

/**
 * 更新任务结果
 * @param {Object} data { taskId, userId, resultData }
 */
export const updateResult = (data) =>
  httpPost({ url: API.task.updateResult, data, loading: true })

/**
 * 获取旧任务结果
 * @param {string} taskId
 */
export const getNewResult = (taskId) =>
  httpGet({ url: API.task.getNewResult, params: { taskId } })

/**
 * 按届次批量查询代表信息
 * @param {Array<{session: string, ids: string[]}>} data
 */
export const searchDbInformation = (data) =>
  httpPost({ url: API.task.searchDbInformation, data })

/**
 * 查询文档详情
 * @param {Object} data { data_base, es_id }
 */
export const getDocumentDetail = (data) =>
  httpPost({ url: API.task.documentDetail, data, loading: true })

/**
 * 保存标签任务
 * @param {Object} data { userName, treeData, list }
 */
export const tagTaskSave = (data) =>
  httpPost({ url: API.task.tagTaskSave, data, loading: true })

/**
 * 标签检索
 * @param {Object} data { tagAll, date, username, tag1, tag2, tag3 }
 */
export const tagTaskSearch = (data) =>
  httpPost({ url: API.task.tagTaskSearch, data, loading: true })

/**
 * 标签任务详情
 * @param {Object} data { taskId }
 */
export const tagTaskDetail = (data) =>
  httpPost({ url: API.task.tagTaskDetail, data, loading: true })
