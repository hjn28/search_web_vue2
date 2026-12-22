/**
 * ============================================================================
 * API 端点集中配置
 * ============================================================================
 *
 * 所有接口 URL 统一在此管理，按业务模块分组。
 *
 * 使用方式：
 *   import API from './config'
 *   httpGet({ url: API.auth.login })
 *   httpPost({ url: API.task.add, data })
 *
 * ⚠️ 命名规则：
 *   - 顶层 key：业务域（auth / meta / search / file / summary / cloud / bill / advice / law / task）
 *   - 二级 key：camelCase，语义清晰（zf2 = 二次检索，zf = 一次检索）
 *
 * @module api/config
 */

import { base64Encode } from '@/utils/index.js'

const API = {
  // ========== 鉴权 ==========
  auth: {
    login: '/login-info/login',
    openLogin: 'rest/2020/openlogin/bz',
    platLoginBz: (userId) => `rest/2020/user/platlogin/bz/${base64Encode(userId)}=`
  },

  // ========== 元数据（部门、届次、重点议题） ==========
  meta: {
    deptInfo: 'rest/2020/proposal/owner/myProposalPc/getDeptInfo',
    session: 'rest/2020/jc/getjc',
    keyProposal: 'rest/2020/proposal/keyproposaltopic/get/keyProposalSelect',
    proposalCategory: 'rest/2020/proposal/owner/proposalJyfxPC/getJyListZyfl',
    proposalCategoryTree: 'rest/2020/proposal/owner/proposalJyfxPC/getListTree',
    proposalJyfxByBm: 'rest/2020/proposal/owner/proposalJyfxPC/getJyfxByBm'
  },

  // ========== 检索 ==========
  search: {
    base: '/api/search',
    zf: '/searchZF/search',
    zf2: '/searchZF/search2',
    zhaiyao: '/searchZF/zhaiyao',
    tree: '/task/tree'
  },

  // ========== 文件处理 ==========
  file: {
    toHtml: '/voice/uploadFlieToHtml',
    uploadTask: '/task/uploadFile',
    uploadStudy: '/task/uploadStudyFile'
  },

  // ========== 汇总要点 / 摘要 ==========
  summary: {
    billId: '/proposal/pb/zy',
    del: '/motion/owner/motionCfd/redis/del',
    get: '/resource/proposal/summary',
    aiChat: '/v1/chat/completions/'
  },

  // ========== 议案云图 ==========
  cloud: {
    sessionInfo: '/session-time/list',
    data: '/bill/diagram/cloud',
    hotWords: '/bill/diagram/hots',
    wordRelation: '/bill/diagram/relate',
    classify: '/law/classify'
  },

  // ========== 议案 ==========
  bill: {
    list: '/proposal-info/selectProposalList',
    del: '/proposal-info/del',
    search: '/bill/search'
  },

  // ========== 建议 ==========
  advice: {
    list: '/advice-info/selectProposalList',
    del: '/advice-info/del'
  },

  // ========== 法规 ==========
  law: {
    search: '/law/search',
    recommendation: '/law/recommendation',
    searchBrief: '/law/searchBrief',
    recognition: '/law/recognition',
    detail: '/law/detail',
    relevant: '/relevant-law/relevant',
    classifyByContent: '/law/classifyByContent'
  },

  // ========== 异步任务队列 ==========
  task: {
    add: '/task/addTask',
    user: '/task/user',
    result: '/task/result',
    saveVitalFile: '/task/saveVitalFile',
    getVitalFile: '/task/getVitalFile',
    getTree: '/task/getTree',
    file: '/task/file',
    // 是 JS 保留字，但作为属性名访问是合法的（ES5+）
    deleteTask: '/task/deleteTask',
    updateResult: '/task/updateResult',
    getNewResult: '/task/getNewResult',
    getSource: '/task/getSource',
    saveDatabase: '/task/saveDatabase',
    searchDbInformation: '/task/searchDbInformation',
    updateVitalTask: '/task/updateVitalTask',
    documentDetail: '/task/documentDetail',
    tagTaskSave: '/task/tagTaskSave',
    tagTaskSearch: '/task/tagTaskSearch',
    tagTaskDetail: '/task/tagTaskDetail'
  },

  // ========== 代表信息检索 ===========
  delegate: {
    query: '/rest/2020/representative/collection',                          // 查询代表
    baseInfo: 'rest/2020/representative/getDbInformation',           // 暂时没用到
    allInfo: '/rest/2020/representative/getAllInformation',                 // 查询代表建议、议案、履职情况、相关报道等全部信息
    exportDbInfo: '/rest/2020/representative/exportDbInformation',          // 导出代表个人信息
    exportAllInfo: '/rest/2020/representative/exportAllInformation',        // 导出代表履职信息
    getDetail: '/rest/2020/representative/detail',                          // 获取代表关注领域和AI画像
    aiExtendedSearch: '/rest/2020/representative/understand',               // 获取代表关注领域和AI画像
    aiSearchDb: '/rest/2020/personal/recommend',
    exportAiSearchDb: '/rest/2020/representative/exportInformationList',
    feedback: '/feedback-info',
    focusQuestion: '/rest/2020/personal/custom',
    delAiFocusQuestion: '/rest/2020/personal/add',
    todoTip: '/rest/2020/personal/getPendingTasks',
    notice: '/rest/2020/personal/getNewDbInformation'                      // 关注的领域内容
  }
}

export default API
