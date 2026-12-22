/**
 * Vuex 模块 - adviceCluster
 *
 * 议案建议聚类页面的「跨面板共享状态」唯一数据源。
 *
 * 设计说明（为什么用 store 而不是 props/events）：
 *   AdviceClusterLeft 与 AdviceClusterRight 是兄弟组件，二者之间原本有
 *   十余项状态通过父组件 adviceCluster.vue 做「props 下行 + emit 上行」的中转，
 *   父组件还通过 $refs 直接调用子组件内部方法与数组，
 *   导致三个文件互相耦合、任何一项调整都要改三处。
 *   现将真正共享的状态收敛到本模块，父子三者都只与 store 交互：
 *
 *   - 左侧产生、右侧消费：tableData / pagination / selectedIds / hasSearched /
 *                          viewMode / leftKeywords / expandResults
 *   - 右侧产生、左侧消费：citationData + activeKeyId（引文整屏展示）
 *   - 双向：expandSelection（辅助分类的勾选结果，右侧操作、左侧做检索条件）
 *   - 页面级：templateModal（统一目录模板弹窗）、historyRecords（操作历史）
 *
 * 只被单一组件使用的状态（详情的 html、摘要数据、任务队列列表等）
 * 一律留在组件内部，不进 store，避免 store 变成组件的临时变量仓库。
 *
 * @module store/modules/adviceCluster
 */
import HistoryManager from '../../utils/classes/HistoryManager'
import { searchZFSearch2 } from '../../api/login'

/** 统一目录模板弹窗的模式，取值与 GenerateReportModal 的 mode prop 一致 */
export const TEMPLATE_MODAL_MODE = {
  /** 目录模板编辑：只编辑目录结构，不展示「生成方式」选项 */
  wordEdit: 'word-edit',
  /** 生成报告：展示「生成方式 / 输出分析报告」选项与单位选择 */
  report: 'report'
}

/** 右侧结果视图模式 */
export const VIEW_MODE = {
  table: 'table',
  summary: 'summary',
  expand: 'expand',
  detail: 'detail',
  importantFile: 'important-file',
  dailyProposals: 'daily-proposals'
}

const DEFAULT_PAGE_SIZE = 15

const createPagination = () => ({ page: 1, page_size: DEFAULT_PAGE_SIZE, total: 0 })
const createExpandSelection = () => ({
  selectedPrimary: [],
  selectedKeywords: [],
  selectedSegmentContents: [],
  highlightedPrimary: []
})

/**
 * 操作历史持久化管理器：模块级单例，
 * 页面刷新后由 HistoryManager 自行从 localStorage 回填。
 */
const history = new HistoryManager()

/** 聚类检索请求序号：分页快速切换时丢弃过期响应，避免旧请求覆盖新页数据 */
let clusterRequestToken = 0

/**
 * 从接口响应中提取列表数据，兼容多种包裹层级
 * @param {any} res - 接口响应
 * @param {string} key - 列表字段名
 * @returns {Array} 列表数据
 */
function pickList(res, key = 'items') {
  if (!res) return []
  if (Array.isArray(res)) return res
  if (res.data && Array.isArray(res.data[key])) return res.data[key]
  if (Array.isArray(res.data)) return res.data
  return []
}

/**
 * 从接口响应 res.data.total 中提取总条数；取不到时回退到 fallback
 * @param {any} res - 接口响应
 * @param {number} fallback - 回退值
 * @returns {number} 总条数
 */
function pickTotal(res, fallback) {
  const value = res && res.data ? res.data.total : undefined
  if (value === undefined || value === null || value === '') return fallback
  const num = Number(value)
  return Number.isNaN(num) ? fallback : num
}

/**
 * 从标签详情顶层 meta 中提取标签任务的分类体系树（tagTaskSave 提交的 treeData）
 * @param {Object} meta - 详情顶层信息
 * @returns {Array} 分类体系树
 */
function pickTagDetailTree(meta) {
  if (!meta || typeof meta !== 'object') return []
  const keys = ['treeData', 'tree_data', 'treeList', 'tree']
  for (const key of keys) {
    let value = meta[key]
    if (typeof value === 'string') {
      try {
        value = JSON.parse(value)
      } catch (e) {
        continue
      }
    }
    if (Array.isArray(value) && value.length) return value
  }
  return []
}

/**
 * 为缺失 id 的行补齐唯一 id，避免 undefined id 造成勾选错乱
 * @param {Array} list - 原始列表
 * @returns {Array} 补充了 id、checked、disabled 的列表
 */
function normalizeRows(list) {
  return (Array.isArray(list) ? list : []).map((item, index) => {
    const row = item || {}
    return {
      checked: false,
      disabled: false,
      ...row,
      id: row.id != null ? row.id : `_row_${index + 1}`
    }
  })
}

export default {
  namespaced: true,
  state: {
    /* ---- 左侧检索条件 → 右侧结果列表 ---- */
    tableData: [],
    pagination: createPagination(),
    selectedIds: [],
    hasSearched: false,
    /**
     * 当前结果集的来源库（检索接口的 data_base）。
     * 与 taskAiParams.data_base 的区别：后者跟随左侧库类型选择即时变化，
     * 本字段只在检索返回后随结果一起更新，保证「结果列展示」与「来源库」始终一致。
     */
    resultDataBase: 'jianyi',
    /** 右侧「全选」开关值：开启表示当前检索结果全部视为选中，仅影响「生成报告」的选中集合（默认 false） */
    isAll: false,
    /** 「全选」开启时，用户分页手动取消选中的行 uniqueId 列表（生成报告时需从全量数据中筛除） */
    unselectedUniqueIds: [],
    /** 最近一次聚类检索的请求参数（不含 page/page_size），分页切换时复用 */
    lastClusterSearchParams: null,
    /** 已加载过的结果行缓存（按 id），服务端分页时用于还原跨页勾选的行数据 */
    clusterRowCache: {},
    /** 标签检索「查看」详情返回的分类体系树（打开标签弹框时用于渲染分类体系） */
    tagDetailTreeData: [],

    /* ---- 右侧视图模式与详情内容 ---- */
    viewMode: VIEW_MODE.table,
    detail: { visible: false, html: '', matchType: '' },

    /* ---- 重要文件在右侧展示 ---- */
    importantFile: null,
    importantFileHtml: '',

    /* ---- 左侧关键词（右侧生成报告时作为目录树兜底数据） ---- */
    leftKeywords: [],

    /* ---- 辅助分类：左侧发起请求，右侧展示，勾选结果回流为检索条件 ---- */
    expandResults: [],
    expandSelection: createExpandSelection(),

    /* ---- 引文：右侧点击 → 左侧整屏展示 ---- */
    citationData: [],
    activeKeyId: '',

    /* ---- 统一目录模板弹窗 ---- */
    templateModal: {
      visible: false,
      mode: TEMPLATE_MODAL_MODE.report,
      initialTree: [],
      initialFileName: '',
      /** 是否展示「按分类汇总原文内容」区块（从任务队列继续生成时置 false） */
      showSummaryOptions: true,
      /**
       * 任务队列查看任务时携带的 qdNeedObj（含 zhaiyao_type / tree / words）。
       * 生成报告弹窗据此判断任务类型（zhaiyao_type === 'sww' 时禁用弹窗左侧区域）。
       */
      qdNeedObj: {}
    },
    /**
     * 「立即生成」的待处理载荷。
     * 弹窗在父组件挂载、右侧面板是兄弟组件，二者不能直接通信；
     * 由父组件接住弹窗的 generate 事件写到这里，右侧面板消费后立即清空。
     */
    templateGenerate: null,

    /* ---- 操作历史 ---- */
    historyRecords: history.getRecords()
  },
  getters: {
    /** 是否有引文数据，决定左侧渲染引文视图还是主面板 */
    citationVisible: state => state.citationData.length > 0,

    /** 已勾选 id 的集合，把 O(n) 的 includes 降为 O(1) */
    selectedIdSet: state => new Set(state.selectedIds),

    /** 当前勾选的行数据（服务端分页时，非当前页的行从缓存中还原） */
    selectedRows: (state, getters) => {
      if (!state.selectedIds.length) return []
      const rows = []
      const seen = {}
      state.tableData.forEach(item => {
        if (item && item.id && getters.selectedIdSet.has(item.id)) {
          rows.push(item)
          seen[item.id] = true
        }
      })
      state.selectedIds.forEach(id => {
        if (seen[id]) return
        const cached = state.clusterRowCache[id]
        if (cached) {
          rows.push(cached)
          seen[id] = true
        }
      })
      return rows
    },

    /** 是否已全选（只统计可勾选且带 id 的行） */
    isAllChecked: (state, getters) => {
      const selectable = state.tableData.filter(item => !item.disabled && item.id)
      return selectable.length > 0 && selectable.every(item => getters.selectedIdSet.has(item.id))
    }
  },
  mutations: {
    /* ==================== 结果列表 ==================== */
    SET_TABLE_DATA(state, list) {
      state.tableData = Array.isArray(list) ? list : []
    },
    SET_PAGINATION(state, pagination) {
      state.pagination = { ...state.pagination, ...(pagination || {}) }
    },
    SET_SELECTED_IDS(state, ids) {
      state.selectedIds = Array.isArray(ids) ? ids : []
    },
    SET_HAS_SEARCHED(state, value) {
      state.hasSearched = !!value
    },
    /** 记录当前结果集的来源库（与结果列表同一次检索写入） */
    SET_RESULT_DATA_BASE(state, dataBase) {
      state.resultDataBase = Array.isArray(dataBase) ? dataBase.slice() : dataBase || ''
    },
    SET_VIEW_MODE(state, mode) {
      state.viewMode = mode || VIEW_MODE.table
    },
    SET_DETAIL(state, detail) {
      state.detail = { visible: false, html: '', matchType: '', ...(detail || {}) }
    },
    SET_IMPORTANT_FILE(state, file) {
      state.importantFile = file || null
      state.importantFileHtml = ''
    },
    SET_IMPORTANT_FILE_HTML(state, html) {
      state.importantFileHtml = html || ''
    },
    /** 清空检索结果（含分页、勾选与详情），辅助分类查询结果保留以便"查看结果"复用 */
    RESET_RESULTS(state) {
      state.tableData = []
      state.pagination = createPagination()
      state.selectedIds = []
      state.unselectedUniqueIds = []
      state.detail = { visible: false, html: '', matchType: '' }
      state.clusterRowCache = {}
      state.tagDetailTreeData = []
    },
    /** 记录标签详情返回的分类体系树（无数据时清空，避免残留上一次的树） */
    SET_TAG_DETAIL_TREE_DATA(state, tree) {
      state.tagDetailTreeData = Array.isArray(tree) ? tree : []
    },
    /** 记录「全选」模式下用户取消选中的行 uniqueId 列表 */
    SET_UNSELECTED_UNIQUE_IDS(state, ids) {
      state.unselectedUniqueIds = Array.isArray(ids) ? ids : []
    },
    /** 记录最近一次聚类检索的请求条件（分页切换时复用，保证外部查询的 session/bh 不丢失） */
    SET_LAST_CLUSTER_SEARCH_PARAMS(state, params) {
      state.lastClusterSearchParams = params && typeof params === 'object' ? params : null
    },
    /** 右侧全选开关：切换时重置「未选中」记录，重新回到全部选中语义 */
    SET_IS_ALL(state, value) {
      state.isAll = !!value
      state.unselectedUniqueIds = []
    },
    /** 缓存已加载过的结果行，供跨页勾选时还原整行数据 */
    CACHE_CLUSTER_ROWS(state, rows) {
      if (!Array.isArray(rows) || !rows.length) return
      const next = { ...state.clusterRowCache }
      rows.forEach(row => {
        if (row && row.id != null) next[row.id] = row
      })
      state.clusterRowCache = next
    },

    /* ==================== 左侧关键词 ==================== */
    SET_LEFT_KEYWORDS(state, keywords) {
      state.leftKeywords = Array.isArray(keywords) ? keywords : []
    },

    /* ==================== 辅助分类 ==================== */
    SET_EXPAND_RESULTS(state, list) {
      state.expandResults = Array.isArray(list) ? list : []
      state.expandSelection = createExpandSelection()
    },
    /**
     * 勾选/取消勾选整条拓展结果：
     * 勾选时带上其下全部关键词与片段，取消时反向剔除并清掉本条的高亮标记
     */
    TOGGLE_EXPAND_ITEM(state, item) {
      if (!item || item.title == null) return
      const selection = state.expandSelection
      const index = state.expandResults.indexOf(item)
      const keywords = Array.isArray(item.keywords) ? item.keywords : []
      const segments = Array.isArray(item.segments) ? item.segments : []
      const checked = !selection.selectedPrimary.includes(item.title)

      if (checked) {
        selection.selectedPrimary.push(item.title)
        keywords.forEach(kw => {
          if (!selection.selectedKeywords.includes(kw)) selection.selectedKeywords.push(kw)
        })
        segments.forEach(seg => {
          const content = seg && seg.content
          if (content && !selection.selectedSegmentContents.includes(content)) {
            selection.selectedSegmentContents.push(content)
          }
        })
        return
      }

      selection.selectedPrimary = selection.selectedPrimary.filter(title => title !== item.title)
      selection.selectedKeywords = selection.selectedKeywords.filter(kw => !keywords.includes(kw))
      selection.selectedSegmentContents = selection.selectedSegmentContents.filter(
        content => !segments.some(seg => seg && seg.content === content)
      )
      const prefix = `primary:${index}:`
      selection.highlightedPrimary = selection.highlightedPrimary.filter(key => !key.startsWith(prefix))
    },
    /** 点击关键词标签：切换高亮，并同步关键词与所属条目的选中态 */
    TOGGLE_EXPAND_KEYWORD(state, { keyword, title, index, keywordIndex }) {
      if (!keyword) return
      const selection = state.expandSelection
      const key = `primary:${index}:${keywordIndex}`
      const hit = selection.highlightedPrimary.indexOf(key)

      if (hit === -1) {
        selection.highlightedPrimary.push(key)
        if (!selection.selectedKeywords.includes(keyword)) selection.selectedKeywords.push(keyword)
        if (title && !selection.selectedPrimary.includes(title)) selection.selectedPrimary.push(title)
        return
      }

      selection.highlightedPrimary.splice(hit, 1)
      selection.selectedKeywords = selection.selectedKeywords.filter(kw => kw !== keyword)
    },
    /** 勾选/取消勾选片段 */
    SET_EXPAND_SEGMENT(state, { content, checked }) {
      if (!content) return
      const list = state.expandSelection.selectedSegmentContents
      const index = list.indexOf(content)
      if (checked && index === -1) list.push(content)
      if (!checked && index > -1) list.splice(index, 1)
    },
    CLEAR_EXPAND_SELECTION(state) {
      state.expandSelection = createExpandSelection()
    },

    /* ==================== 引文 ==================== */
    SET_CITATION(state, { data, keyId }) {
      state.citationData = Array.isArray(data) ? data : []
      state.activeKeyId = keyId || ''
    },
    CLEAR_CITATION(state) {
      state.citationData = []
      state.activeKeyId = ''
    },

    /* ==================== 统一目录模板弹窗 ==================== */
    OPEN_TEMPLATE_MODAL(state, { mode, initialTree, initialFileName, showSummaryOptions, qdNeedObj }) {
      state.templateModal = {
        visible: true,
        mode: mode || TEMPLATE_MODAL_MODE.report,
        initialTree: Array.isArray(initialTree) ? initialTree : [],
        initialFileName: initialFileName || '',
        showSummaryOptions: showSummaryOptions !== false,
        qdNeedObj: qdNeedObj && typeof qdNeedObj === 'object' ? qdNeedObj : {}
      }
    },
    /**
     * 关闭弹窗：只改 visible，其余字段保持原样。
     * 弹窗没有 v-if，关闭走的是 CSS 透明度过渡（0.2s），DOM 还会在屏幕上停留一会儿；
     * 若此刻把 mode 重置成 report，处于 word-edit 模式的弹窗会在淡出过程中
     * 瞬间变成「生成报告」标题并冒出「立即生成」按钮。重新打开时
     * OPEN_TEMPLATE_MODAL 会重设全部字段，这里无需兜底。
     */
    CLOSE_TEMPLATE_MODAL(state) {
      state.templateModal = { ...state.templateModal, visible: false }
    },
    /** 记录弹窗提交的「立即生成」请求，等待右侧面板消费 */
    REQUEST_TEMPLATE_GENERATE(state, payload) {
      state.templateGenerate = payload || null
    },
    CLEAR_TEMPLATE_GENERATE(state) {
      state.templateGenerate = null
    },

    /* ==================== 操作历史 ==================== */
    SET_HISTORY_RECORDS(state, records) {
      state.historyRecords = Array.isArray(records) ? records : []
    }
  },
  actions: {
    /* ==================== 操作历史 ==================== */
    /**
     * 追加一条操作历史
     * @param {Object} payload
     * @param {string} payload.action - 操作类型
     * @param {string} payload.content - 操作内容描述
     */
    addHistory({ commit }, { action, content }) {
      history.addRecord(action, content)
      commit('SET_HISTORY_RECORDS', history.getRecords())
    },
    /** 清空操作历史（含 localStorage 持久化数据） */
    clearHistory({ commit }) {
      history.clear()
      commit('SET_HISTORY_RECORDS', [])
    },

    /* ==================== 检索聚类（左侧发起 → 右侧列表） ==================== */
    /**
     * 按左侧检索条件拉取聚类结果并写入右侧列表
     * @param {Object} payload
     * @param {Object} payload.params - 接口检索参数
     * @param {string} payload.historyText - 写入操作历史的描述文本
     */
    fetchClusterResults({ commit, dispatch }, { params, historyText }) {
      commit('SET_VIEW_MODE', VIEW_MODE.table)
      commit('CLEAR_CITATION')
      commit('RESET_RESULTS')
      commit('SET_HAS_SEARCHED', true)
      dispatch('addHistory', { action: '检索聚类（接口）', content: historyText })

      const rawPage = Number(params && params.page)
      const rawPageSize = Number(params && params.page_size)
      const page = rawPage > 0 ? rawPage : 1
      const pageSize = rawPageSize > 0 ? rawPageSize : DEFAULT_PAGE_SIZE
      const baseParams = { ...(params || {}) }
      delete baseParams.page
      delete baseParams.page_size
      // 保存本次查询条件（含外部查询覆盖的 session/bh），供分页切换时复用
      commit('SET_LAST_CLUSTER_SEARCH_PARAMS', baseParams)

      const requestToken = ++clusterRequestToken
      return searchZFSearch2({ ...baseParams, page, page_size: pageSize })
        .then(res => {
          if (requestToken !== clusterRequestToken) return
          const rows = normalizeRows(pickList(res))
          commit('CACHE_CLUSTER_ROWS', rows)
          commit('SET_TABLE_DATA', rows)
          commit('SET_PAGINATION', {
            page,
            page_size: pageSize,
            total: pickTotal(res, rows.length)
          })
          // 来源库随结果一起落地：有结果才更新，避免仅切换库类型（未检索）就改变结果列展示
          if (rows.length) {
            const resultDataBase = res && res.data && res.data.data_base
            commit('SET_RESULT_DATA_BASE', resultDataBase || (params && params.data_base))
          }
        })
        .catch(() => {
          if (requestToken !== clusterRequestToken) return
          // 接口异常时清空列表，右侧以「暂无数据」呈现，hasSearched 已置位
          commit('SET_TABLE_DATA', [])
          commit('SET_PAGINATION', { page, page_size: pageSize, total: 0 })
        })
    },

    /**
     * 标签检索「查看」：将 task/tagTaskDetail 返回的 list 替换为右侧结果列表。
     * 行结构与检索结果一致（id/title/representative/delegation/session/cbxx/data_base 等），
     * 并清空上次检索条件，使右侧按钮（勾选、生成报告、输出列表、打入标签、分页等）均作用于本批数据。
     * 详情顶层 taskId 会补写到每一行，供后续修改标签保存（tagTaskSave）时携带。
     * @param {Object} payload
     * @param {Array} payload.list - 详情接口 data.list
     * @param {Object} [payload.meta] - 详情顶层信息（date/taskId/userName 等）
     * @param {string} [payload.taskId] - 当前查看行的 taskId
     */
    showTagDetailResults({ state, commit }, { list, meta, taskId } = {}) {
      console.log('[标签查看] 4. store 收到 showTagDetailResults，原始 list =', list, 'meta =', meta, 'taskId =', taskId)
      const rawList = Array.isArray(list) ? list : []
      const detailTaskId = taskId !== undefined && taskId !== null && taskId !== ''
        ? taskId
        : (meta && meta.taskId !== undefined && meta.taskId !== null ? meta.taskId : '')
      const usedIds = {}
      const rows = normalizeRows(rawList.map((item, index) => {
        const row = item || {}
        let id = row.id != null && row.id !== '' ? row.id : (row.adviceId || row.uniqueId || `_tag_${index + 1}`)
        id = String(id)
        if (usedIds[id]) id = `${id}_${index + 1}`
        usedIds[id] = true
        return {
          ...row,
          id,
          // 详情 list 项本身不带 taskId，缺少时用详情顶层的 taskId 补齐
          taskId: row.taskId !== undefined && row.taskId !== null && row.taskId !== ''
            ? row.taskId
            : detailTaskId,
          title: row.title || '未命名',
          representative: row.representative || '-',
          delegation: row.delegation || '-',
          session: row.session || '-',
          data_base: row.data_base || ''
        }
      }))
      console.log('[标签查看] 5. 整合后的表格行 rows（即将写入 tableData）=', rows)

      // 详情顶层可能带回标签任务保存时的分类体系树，优先用于标签弹框「分类体系」渲染
      let detailTree = pickTagDetailTree(meta)
      if (!detailTree.length) {
        for (let i = 0; i < rawList.length; i++) {
          const tree = pickTagDetailTree(rawList[i])
          if (tree.length) {
            detailTree = tree
            break
          }
        }
      }
      console.log('[标签查看] 5.1 详情返回的分类体系树 treeData =', detailTree)

      commit('SET_VIEW_MODE', VIEW_MODE.table)
      commit('CLEAR_CITATION')
      commit('RESET_RESULTS')
      commit('SET_TAG_DETAIL_TREE_DATA', detailTree)
      commit('SET_HAS_SEARCHED', true)
      // 详情数据为一次性完整列表，翻页不再回查检索接口（避免覆盖当前表格）
      commit('SET_LAST_CLUSTER_SEARCH_PARAMS', null)
      commit('CACHE_CLUSTER_ROWS', rows)
      commit('SET_TABLE_DATA', rows)
      commit('SET_PAGINATION', {
        page: 1,
        page_size: (state.pagination && state.pagination.page_size) || DEFAULT_PAGE_SIZE,
        total: rows.length
      })
      const dataBases = []
      rows.forEach(row => {
        const db = row && row.data_base
        if (db && !dataBases.includes(db)) dataBases.push(db)
      })
      const fallbackBase = (meta && meta.data_base) || 'jianyi'
      commit(
        'SET_RESULT_DATA_BASE',
        dataBases.length ? (dataBases.length === 1 ? dataBases[0] : dataBases) : fallbackBase
      )
      console.log('[标签查看] 6. 已写入 store：tableData 条数 =', rows.length,
        'pagination =', { page: 1, page_size: (state.pagination && state.pagination.page_size) || DEFAULT_PAGE_SIZE, total: rows.length },
        'resultDataBase =', dataBases.length ? (dataBases.length === 1 ? dataBases[0] : dataBases) : fallbackBase)
    },

    /**
     * 获取当前检索条件下的全量结果（不分页）：用于「全选」开关开启时，
     * 生成报告前拉取全量数据，再按未选中的 uniqueId 筛除得到最终选中的记录。
     * 无最近检索条件（例如标签检索「查看」数据）时直接返回当前 tableData。
     * @returns {Promise<Array>} 全量结果行
     */
    async fetchAllClusterResults({ state }) {
      const baseParams = state.lastClusterSearchParams
      if (!baseParams) return Array.isArray(state.tableData) ? state.tableData.slice() : []
      const pageSize = 400
      const allRows = []
      let total = 0
      let page = 1
      for (let i = 0; i < 500; i++) {
        const res = await searchZFSearch2({
          ...baseParams,
          return_all_ids: false,
          page,
          page_size: pageSize
        })
        const rows = normalizeRows(pickList(res))
        total = pickTotal(res, total || rows.length)
        allRows.push(...rows)
        if (!rows.length || rows.length < pageSize) break
        if (total > 0 && allRows.length >= total) break
        page += 1
      }
      return allRows
    },

    /**
     * 切换分页 / 每页条数：复用最近一次检索条件重新请求 search2（携带 page、page_size），
     * 原系统搜索查询的 session(jcId) 与 bh(jybh) 会在翻页时一直保留。
     * 分页总数 total 取接口返回值，用于计算页码数与「共多少条」展示。
     */
    fetchClusterPage({ state, commit }, { page, pageSize }) {
      const targetPage = page || 1
      const targetPageSize = pageSize || state.pagination.page_size || DEFAULT_PAGE_SIZE
      const prevPagination = { ...state.pagination }
      commit('SET_PAGINATION', { page: targetPage, page_size: targetPageSize })

      const baseParams = state.lastClusterSearchParams
      if (!baseParams) return Promise.resolve()

      const requestToken = ++clusterRequestToken
      return searchZFSearch2({ ...baseParams, page: targetPage, page_size: targetPageSize })
        .then(res => {
          if (requestToken !== clusterRequestToken) return
          const rows = normalizeRows(pickList(res))
          commit('CACHE_CLUSTER_ROWS', rows)
          commit('SET_TABLE_DATA', rows)
          commit('SET_PAGINATION', {
            page: targetPage,
            page_size: targetPageSize,
            total: pickTotal(res, prevPagination.total || rows.length)
          })
        })
        .catch(() => {
          if (requestToken !== clusterRequestToken) return
          commit('SET_PAGINATION', prevPagination)
        })
    },

    /**
     * 从左侧文件搜索把单条记录追加到右侧结果列表（按 id 去重）
     * @param {Object} item - 待追加的记录
     */
    addToCluster({ state, commit }, item) {
      if (!item) return
      if (item.id != null && state.tableData.some(row => row.id === item.id)) return

      commit('SET_TABLE_DATA', [
        ...state.tableData,
        {
          id: item.id != null ? item.id : `FS-${state.tableData.length + 1}`,
          title: item.title || '未命名',
          session: item.session || '-',
          representative: item.representative || '-',
          delegation: item.delegation || '-',
          content: item.content || ''
        }
      ])
      commit('SET_PAGINATION', { total: state.tableData.length })
    },

    /* ==================== 统一目录模板弹窗 ==================== */
    /**
     * 打开统一目录模板弹窗
     * @param {Object|string} payload - TEMPLATE_MODAL_MODE 字符串，或
     *   { mode, initialTree, initialFileName, showSummaryOptions }
     */
    openTemplateModal({ commit, rootState }, payload = {}) {
      const options = typeof payload === 'string' ? { mode: payload } : payload || {}
      const mode = options.mode || TEMPLATE_MODAL_MODE.report
      const isWordEdit = mode === TEMPLATE_MODAL_MODE.wordEdit
      // 调用方未显式给树时兜底：目录模板编辑复用模糊词模板；生成报告复用共享模板
      const source = (isWordEdit ? rootState.wordTemplate : rootState.template) || {}
      commit('OPEN_TEMPLATE_MODAL', {
        mode,
        initialTree: Array.isArray(options.initialTree) ? options.initialTree : source.tree,
        initialFileName:
          options.initialFileName != null
            ? options.initialFileName
            : isWordEdit
              ? source.wordFileName
              : '',
        showSummaryOptions: options.showSummaryOptions,
        qdNeedObj: options.qdNeedObj
      })
    },
    /**
     * 记录「立即生成」请求。
     * 生成接口需要右侧面板的任务数据与勾选行，故本模块只负责把载荷转交右侧，
     * 弹窗的关闭时机由右侧在参数校验通过后决定（校验不通过时保持打开）。
     */
    requestTemplateGenerate({ commit }, payload) {
      commit('REQUEST_TEMPLATE_GENERATE', payload)
    },
    clearTemplateGenerate({ commit }) {
      commit('CLEAR_TEMPLATE_GENERATE')
    },
    /**
     * 保存模板并关闭弹窗。
     * 按模式路由到对应模板 store：目录模板 → wordTemplate（独立，仅模糊词回显）；
     * 生成报告 → template（汇总要点/分析报告共用）。
     */
    saveTemplateModal({ state, commit, dispatch }, payload) {
      const isWordEdit = state.templateModal.mode === TEMPLATE_MODAL_MODE.wordEdit
      dispatch(
        isWordEdit ? 'wordTemplate/saveTemplate' : 'template/saveTemplate',
        isWordEdit ? { ...payload, source: 'template' } : payload,
        { root: true }
      )
      commit('CLOSE_TEMPLATE_MODAL')
    },
    closeTemplateModal({ commit }) {
      commit('CLOSE_TEMPLATE_MODAL')
    }
  }
}
