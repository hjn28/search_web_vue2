/**
 * ============================================================================
 * 代表信息检索模块
 * ============================================================================
 *
 * 提供代表信息检索，AI推荐代表接口。
 * 所有接口均基于 @/utils/req 封装，自动处理 Token 注入和错误提示。
 *
 * @module api/dbxx
 */

import { httpPost, httpGet } from './req'
import API from './config'

/**
 * 获取代表数据接口
 * @param {Object} data { jcId, dbtId, dbName, offset, currentPage }
 */
export const queryDelegateInfo = (data) =>
  httpPost({
    url: API.delegate.query,
    data
  })

/**
 * 获取代表基本信息接口
 */
export const getDelegateBaseInfo = (data) =>
  httpPost({
    url: API.delegate.baseInfo,
    data
  })
// 获取代表全部信息
export const getAll = (data) =>
  httpPost({
    url: API.delegate.allInfo,
    data
  })
// 导出代表基本信息
export const exportBase = (data) =>
  httpPost({
    url: API.delegate.exportDbInfo,
    data,
    responseType: 'blob'
  })
// 导出代表全部信息
export const exportAll = (data) =>
  httpPost({
    url: API.delegate.exportAllInfo,
    data,
    responseType: 'blob'
  })
// 导出代表关注领域和AI画像
export const getDetaill = (data) =>
  httpPost({
    url: API.delegate.getDetail,
    data
  })
// AI 画像问题反馈
export const questionBack = (data) =>
  httpPost({
    url: API.delegate.feedback,
    data
  })
// AI 查看和扩展搜索条件
export const aiExtendedSearch = (data) =>
  httpPost({
    url: API.delegate.aiExtendedSearch,
    data
  })
// AI 检索推荐代表
export const aiSearchDb = (data) =>
  httpPost({
    url: API.delegate.aiSearchDb + `?terms=${data.terms}&content=${data.content}`,
    data: {}
  })
// 导出 AI 检索的代表
export const exportAiSearch = (data) =>
  httpPost({
    url: API.delegate.exportAiSearchDb,
    data,
    responseType: 'blob'
  })
// 维护代表关注问题标签
export const focusQuestion = (data) => 
  httpPost({
    url: API.delegate.focusQuestion,
    data
  })
// 删除ai推荐代表关注问题标签
export const delAiFocusQuestion = (data) => 
  httpPost({
    url: API.delegate.delAiFocusQuestion,
    data
  })
// 个人空间待办提醒
export const todoTip = (data) => 
  httpPost({
    url: API.delegate.todoTip,
    data
  })
// 个人空间待办提醒
export const getNotice = (data) => 
  httpPost({
    url: API.delegate.notice,
    data
  })