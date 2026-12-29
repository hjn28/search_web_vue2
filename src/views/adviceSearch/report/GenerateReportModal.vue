<template>
  <div class="gen-report-root">
    <div class="gen-report-mask" :class="{ show: visible }" @click="handleClose"></div>
    <div class="gen-report-modal" :class="{ show: visible }">
      <div class="gen-report-header">
        <div class="gen-report-title">{{ modalTitle }}</div>
        <button type="button" class="gen-report-close" aria-label="关闭" @click="handleClose">×</button>
      </div>

      <div class="gen-report-body">
        <div class="layout-left" :class="{ 'is-disabled': leftAreasDisabled }" :aria-disabled="leftAreasDisabled" :inert="leftAreasDisabled">
          <div class="upload-card">
            <input v-model="fileName" class="upload-file-name" type="text" readonly aria-label="已选文件" />
            <button type="button" class="upload-trigger" @click="handleUploadClick">文件上传</button>
            <input ref="fileInput" type="file" class="file-input" @change="handleFileChange" />
          </div>

          <div class="editor-card">
            <h3 class="card-title">目录编辑</h3>
            <label class="form-label" for="directory-name">目录名称：</label>
            <textarea id="directory-name" v-model="form.name" class="input" placeholder="请输入目录名称"></textarea>
          </div>
          <div class="btn-row">
            <button type="button" class="btn btn-success" @click="handleAddRoot">新增根目录</button>
            <button type="button" class="btn btn-success" @click="handleAdd">添加子目录</button>
            <button type="button" class="btn btn-danger" @click="handleDelete">删除目录</button>
            <button type="button" class="btn btn-primary" @click="handleSave">修改名称</button>
          </div>
        </div>

        <div class="layout-mid" :class="{ 'is-disabled': leftAreasDisabled }" :aria-disabled="leftAreasDisabled">
          <div class="tree-card">
            <h3 class="card-title">目录结构</h3>
            <ul class="tree-list">
              <li
                v-for="node in visibleNodesList"
                :key="node.id"
                class="tree-item"
                :class="{ active: activeId === node.id }"
                :style="{ paddingLeft: (12 + node.depth * 24) + 'px' }"
                @click="selectNode(node)"
              >
                <div class="tree-item-main">
                  <i :class="node.childrenCount ? 'el-icon-folder' : 'el-icon-document'" class="tree-icon"></i>
                  <span class="tree-label">{{ node.name }}</span>
                </div>
                <span class="tree-delete-btn" title="删除该目录" @click.stop="handleDeleteNode(node)">×</span>
              </li>
            </ul>
          </div>
        </div>

        <div class="layout-right">
          <div class="action-card">
            <div v-if="summaryOptionItems.length" class="summary-options">
              <h3 class="card-title">按分类汇总原文内容</h3>
              <div v-for="item in summaryOptionItems" :key="item.value" class="summary-option-item">
                <label class="option-item">
                  <input v-model="selectedOption" :disabled="!showSummaryOptions" type="radio" name="gen-report-mode" :value="item.value" />{{ item.label }}
                </label>
                <!-- 切分要点：「按当前分类体系输出」的子选项，显隐依赖父级选中状态 -->
                <div
                  v-if="item.value === optionValues.summaryCurrent && selectedOption === optionValues.summaryCurrent"
                  class="option-sub-item"
                >
                  <span class="option-sub-label">切分要点：</span>
                  <label class="option-sub-radio">
                    <input v-model="isQfyd" :disabled="!showSummaryOptions" type="radio" name="gen-report-is-qfyd" :value="true" />是
                  </label>
                  <label class="option-sub-radio">
                    <input v-model="isQfyd" :disabled="!showSummaryOptions" type="radio" name="gen-report-is-qfyd" :value="false" />否
                  </label>
                </div>
              </div>
            </div>
            <div class="report-options">
              <h3 class="card-title output-title">输出分析报告</h3>
              <div class="report-options-grid">
                <label v-for="item in reportGridItems" :key="item.value" class="option-item">
                  <input v-model="selectedOption" type="radio" name="gen-report-mode" :value="item.value" />{{ item.label }}
                </label>
              </div>
              <!-- 十五五报告：直接生成入口始终展示；汇总要点入口仅点击十五五汇总要点（zhaiyao_type='sww'）时展示 -->
              <label v-if="isFifteenFiveOptionVisible" class="option-item">
                <input v-model="selectedOption" type="radio" name="gen-report-mode" :value="optionValues.reportFifteenFive" />十五五报告
              </label>

              <label class="option-item">
                <input v-model="selectedOption" type="radio" name="gen-report-mode" :value="optionValues.reportDelegation" />代表团模板
              </label>

              <!-- 👈 修改：将原生的 select 替换为 el-select，与承办单位保持统一 -->
              <el-select
                v-model="selectedDelegationForReport"
                :disabled="selectedOption !== optionValues.reportDelegation"
                filterable
                clearable
                popper-append-to-body
                popper-class="optional-el-select-dropdown"
                class="searchable-template-select"
                placeholder="请选择代表团"
              >
                <el-option v-for="d in delegationList" :key="d.value" :label="d.label" :value="d.value" />
              </el-select>

              <label class="option-item">
                <input v-model="selectedOption" type="radio" name="gen-report-mode" :value="optionValues.reportUndertaker" />承办单位模板
              </label>
              <el-select
                v-model="selectedCbdwForReport"
                :disabled="selectedOption !== optionValues.reportUndertaker"
                filterable
                clearable
                popper-append-to-body
                popper-class="optional-el-select-dropdown"
                @filter-change="onCbdwFilter"
                class="searchable-template-select"
                placeholder="请选择承办单位"
              >
                <el-option v-for="d in cbdwList" :key="d.sysDeptId" :label="d.deptName" :value="d.deptName" />
              </el-select>
            </div>
          </div>
        </div>
      </div>

      <div class="gen-report-footer">
        <div class="btn-fotter">
          <button type="button" class="btn btn-primary" @click="handleSaveTemplate">保存</button>
          <button v-if="isReportMode" type="button" class="btn btn-primary" @click="handleGenerateReport">立即生成</button>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
/**
 * GenerateReportModal - 统一目录模板弹窗
 */
import axios from 'axios'
import { mapState } from 'vuex'
import TreeHelper from '@/utils/classes/TreeHelper'

/* ==================== 枚举 / 常量（供本文件与外部共享） ==================== */

/** 弹窗模式 */
export const ModalMode = {
  report: 'report',
  wordEdit: 'word-edit'
}

/** 生成方式取值 */
export const ReportOption = {
  /* 按分类汇总原文内容 */
  summaryCurrent: 'summary-current',
  summaryPlan: 'summary-plan',
  summaryRepresentative: 'summary-representative',
  /* 输出分析报告 */
  reportDefault: 'report-default',
  reportDigest: 'report-digest',
  reportFifteenFive: 'report-fifteen-five',
  reportDelegation: 'report-delegation',
  reportUndertaker: 'report-undertaker'
}

/** 全部合法生成方式 */
export const validReportOptions = new Set(Object.values(ReportOption))

/** 属于「按分类汇总原文内容」的生成方式 */
export const summaryOptions = new Set([
  ReportOption.summaryCurrent,
  ReportOption.summaryPlan,
  ReportOption.summaryRepresentative
])

/**
 * 汇总方式 → 提交接口时使用的 zhaiyao_type 参数。
 * 三个汇总选项依次对应：建议库 jianyi / 十五五 sww / 预算库 yusuan。
 */
export const summaryZhaiyaoTypeMap = {
  [ReportOption.summaryCurrent]: 'jianyi',
  [ReportOption.summaryPlan]: 'sww',
  [ReportOption.summaryRepresentative]: 'yusuan'
}

/** 生成方式 → 操作历史中展示的名称 */
export const reportLabels = {
  [ReportOption.reportDefault]: '默认',
  [ReportOption.reportDigest]: '摘报',
  [ReportOption.reportFifteenFive]: '十五五报告',
  [ReportOption.reportDelegation]: '代表团',
  [ReportOption.reportUndertaker]: '承办单位'
}

/** 默认生成方式：按当前分类体系输出 */
export const defaultReportOption = ReportOption.summaryCurrent

/**
 * 「切分要点」默认值（true=是，false=否）。
 * 仅「按当前分类体系输出」生效，提交时以布尔值 isQfyd 传给接口。
 */
export const defaultIsQfyd = true

/* ==================== 本文件内常用的短名（解构） ==================== */

const {
  summaryCurrent,
  summaryPlan,
  summaryRepresentative,
  reportDefault,
  reportDigest,
  reportFifteenFive,
  reportDelegation,
  reportUndertaker
} = ReportOption

/* ==================== 选项列表（用短名） ==================== */

/** 「按分类汇总原文内容」各项（实际展示哪些由来源库与权限决定） */
const summaryOptionCurrent = { value: summaryCurrent, label: '按当前分类体系输出' }
const summaryOptionPlan = { value: summaryPlan, label: '按照“十五五规划纲要”篇章节句归类输出内容' }
const summaryOptionRepresentative = { value: summaryRepresentative, label: '代表审议意见模板（预工委、代工委）' }

/** 预工委/代工委部门名称匹配（代表审议意见模板权限判断依据） */
const REPRESENTATIVE_DEPT_PATTERN = /预工委|代工委|预算工作委员会|代表工作委员会/

/** 「输出分析报告」中并排两列的选项 */
const reportGridItems = [
  { value: reportDefault, label: '默认模板输出' },
  { value: reportDigest, label: '摘报模板' }
]

/* ==================== 组件定义 ==================== */

export default {
  name: 'GenerateReportModal',
  props: {
    visible: { type: Boolean, default: false },
    /** ModalMode 之一 */
    mode: { type: String, default: ModalMode.report },
    /** 打开时的初始目录树 */
    initialTree: { type: Array, default: () => [] },
    /** 打开时的初始文件名 */
    initialFileName: { type: String, default: '' },
    /** 是否展示「按分类汇总原文内容」区块（从汇总要点结果继续生成报告时置 false） */
    showSummaryOptions: { type: Boolean, default: true },
    /**
     * 任务队列查看任务时传入的 qdNeedObj（含 zhaiyao_type 等）。
     * 生成报告弹窗据此识别十五五任务（zhaiyao_type === 'sww'），禁用左侧区域。
     */
    qdNeedObj: { type: Object, default: () => ({}) }
  },
  data() {
    return {
      /* ---- 目录树会话数据 ---- */
      treeData: [],
      treeBeforePlan: [],
      activeId: null,
      activeNode: null,
      form: { name: '' },
      fileName: '',

      /* ---- 生成方式（弹窗会话状态） ---- */
      selectedOption: defaultReportOption,
      /** 切分要点：true=是，false=否（「按当前分类体系输出」的子选项） */
      isQfyd: defaultIsQfyd,
      selectedDelegationForReport: '',
      selectedCbdwForReport: '',
      userInfo: {}
    }
  },
  computed: {
    ...mapState('dict', {
      delegationList: 'allDelegations',
      dictCbdw: 'allCbdw',
      filterDelegation: 'delegationValue',
      filterCbdw: 'cbdwValue'
    }),
    /**
     * 左侧筛选的来源库（selectedCategory）。
     * FilterConditions 每次切换都会把对应的 data_base 写入 taskAiParams，
     * 弹窗与左侧是兄弟组件，直接从 store 读取，无需层层 props 传递。
     */
    ...mapState('taskAiParams', ['data_base']),
    delegationOptions() {
      const manageDepts = this.userInfo && this.userInfo.manageDepts
      if (manageDepts && manageDepts.length && manageDepts[0] && manageDepts[0].managePubDbtId !== undefined) {
        return this.delegationList.filter(
          item => String(manageDepts[0].managePubDbtId) === String(item.id)
        )
      }
      return this.delegationList
    },
    cbdwList() {
      const all = this.dictCbdw
      if (this.delegationOptions.length === 1) return all
      const userDeptInfo = this.userInfo && this.userInfo.sysDeptLevelCode
      if (!Array.isArray(userDeptInfo)) return all
      const filtered = all.filter(dept => userDeptInfo.includes(dept.sysDeptId))
      return filtered.length ? filtered : all
    },
    /**
     * 代表审议意见模板权限：预工委、代工委账号可见。
     * 优先用 userInfo 上的部门名称判断，部门名称缺失时用 sysDeptLevelCode
     * 到承办单位字典里反查名称；完全拿不到部门信息时放行，由后端做最终校验。
     * 若后端后续改为菜单权限（authURI），只需替换本计算属性。
     */
    hasRepresentativePermission() {
      const info = this.userInfo || {}
      const names = [info.deptName, info.shortName, info.deptShortName, info.sysDeptName]
        .filter(Boolean)
        .map(String)
      const deptIds = Array.isArray(info.sysDeptLevelCode) ? info.sysDeptLevelCode : []
      deptIds.forEach(id => {
        const dept = this.dictCbdw.find(item => String(item.sysDeptId) === String(id))
        if (dept && dept.deptName) names.push(String(dept.deptName))
      })
      if (!names.length) return true
      return names.some(name => REPRESENTATIVE_DEPT_PATTERN.test(name))
    },
    isReportMode() {
      return this.mode === ModalMode.report
    },
    isWordEditMode() {
      return this.mode === ModalMode.wordEdit
    },
    modalTitle() {
      return this.isWordEditMode ? '上传模板' : '生成报告'
    },
    /** 模板中引用的生成方式常量 */
    optionValues() {
      return ReportOption
    },
    /**
     * 「按分类汇总原文内容」可选项随来源库变化：
     *   预算库 → 只保留「代表审议意见模板（预工委、代工委）」，且需有权限；
     *   其他库 → 按当前分类体系输出 / 按十五五规划纲要归类。
     */
    summaryOptionItems() {
      if (this.data_base === 'yusuan') {
        return this.hasRepresentativePermission ? [summaryOptionRepresentative] : []
      }
      return [summaryOptionCurrent, summaryOptionPlan]
    },
    /**
     * 任务队列中的十五五任务（qdNeedObj.zhaiyao_type === 'sww'）：
     * 目录由规划纲要树决定，与弹窗左侧目录无关。
     */
    isSwwTask() {
      return this.isReportMode && String((this.qdNeedObj && this.qdNeedObj.zhaiyao_type) || '') === 'sww'
    },
    /**
     * 「十五五报告」选项展示条件：
     *   - 直接生成入口（showSummaryOptions=true）：展示；
     *   - 通过汇总要点生成入口（showSummaryOptions=false）：仅点击的汇总要点是十五五汇总要点时展示。
     */
    isFifteenFiveOptionVisible() {
      if (!this.isReportMode) return false
      if (this.showSummaryOptions) return true
      return this.isSwwTask
    },
    /**
     * 选中「按照十五五规划纲要归类」或「十五五报告」，或任务本身是十五五任务时，
     * 目录由规划纲要树决定，左侧的文件上传与目录编辑/目录结构两块区域禁用。
     */
    leftAreasDisabled() {
      return (
        this.isReportMode &&
        (this.selectedOption === summaryPlan || this.selectedOption === reportFifteenFive)
      ) || this.isSwwTask
    },
    reportGridItems() {
      return reportGridItems
    },
    /** 目录树拍平成一维列表（带层级，用于缩进渲染） */
    visibleNodesList() {
      const list = []
      const walk = (nodes, depth) => {
        if (!Array.isArray(nodes)) return
        nodes.forEach(item => {
          list.push({
            id: item.id,
            name: item.name,
            depth,
            childrenCount: Array.isArray(item.children) ? item.children.length : 0
          })
          walk(item.children, depth + 1)
        })
      }
      walk(this.treeData, 0)
      return list
    }
  },
  watch: {
    /** 不需要目录的选项（十五五汇总要点 / 十五五报告）暂存并清空目录；离开时恢复，单位模板之间清空另一侧 */
    selectedOption(val, oldVal) {
      if (this.isReportMode) {
        const noTreeOptions = [summaryPlan, reportFifteenFive]
        const oldNoTree = noTreeOptions.indexOf(oldVal) !== -1
        const newNoTree = noTreeOptions.indexOf(val) !== -1
        if (!oldNoTree && newNoTree) {
          this.treeBeforePlan = this.normalizeTree(this.treeData)
          this.treeData = []
          this.activeId = null
          this.activeNode = null
          this.form.name = ''
        } else if (oldNoTree && !newNoTree) {
          this.treeData = this.normalizeTree(this.treeBeforePlan)
          const first = this.visibleNodesList[0]
          if (first) {
            this.selectNode(first)
          } else {
            this.activeId = null
            this.activeNode = null
            this.form.name = ''
          }
        }
      }
      if (!this.isReportMode) return
      if (val === reportDelegation) {
        this.selectedCbdwForReport = ''
      } else if (val === reportUndertaker) {
        this.selectedDelegationForReport = ''
      }
    },
    /** 来源库（data_base）或权限变化后，保证当前选中项仍可用 */
    summaryOptionItems() {
      if (this.visible) this.ensureSelectedOption()
    },
    delegationList() {
      this.ensureUnitTargets()
    },
    cbdwList() {
      this.ensureUnitTargets()
    },
    /**
     * 只在弹窗「打开」这一刻初始化。
     */
    visible(val) {
      if (val) this.initOnOpen()
    }
  },
  created() {
    this.userInfo = this.getLocalStorageJSON('userInfo') || {}
    this.ensureUnitTargets()
  },
  methods: {
    getLocalStorageJSON(key) {
      try {
        const value = localStorage.getItem(key)
        return value ? JSON.parse(value) : null
      } catch (error) {
        console.error(`解析 localStorage[${key}] 失败`, error)
        return null
      }
    },
    onCbdwFilter(query) {
      if (query === '' && this.selectedCbdwForReport) {
        this.selectedCbdwForReport = ''
      }
    },
    /* ==================== 打开初始化 ==================== */
    initOnOpen() {
      // 每次打开都重新读取一次登录信息：开发环境下 bz 登录可能晚于组件挂载，
      // 权限判断（预工委/代工委）依赖最新的 userInfo。
      this.userInfo = this.getLocalStorageJSON('userInfo') || {}
      this.fileName = this.initialFileName || ''
      // 十五五任务的目录由规划纲要树决定：清空弹窗左侧目录并禁用
      this.treeData = this.isSwwTask ? [] : this.normalizeTree(this.initialTree)
      if (this.isSwwTask) this.fileName = ''
      this.treeBeforePlan = this.normalizeTree(this.treeData)
      const first = this.visibleNodesList[0]
      if (first) {
        this.selectNode(first)
      } else {
        this.activeId = null
        this.activeNode = null
        this.form.name = ''
      }
      this.ensureUnitTargets()
      // 打开时恢复「切分要点」默认值
      this.isQfyd = defaultIsQfyd
      // 打开时默认选中第一个可用项（正常场景即「按当前分类体系输出」）
      this.resetDefaultOption()
      this.$store.dispatch('dict/fetchAll')
    },

    /** 恢复默认选中：汇总方式取第一个可用项，无可用汇总项时回退到默认模板输出 */
    resetDefaultOption() {
      const summaryValues = this.summaryOptionItems.map(item => item.value)
      this.selectedOption = this.showSummaryOptions && summaryValues.length ? summaryValues[0] : reportDefault
    },

    /**
     * 保证当前选中的生成方式在可用列表内：
     * 来源库切换（如从建议库切到预算库）后，旧的汇总方式可能已不可用，回退到第一个可用项。
     */
    ensureSelectedOption() {
      const summaryValues = this.summaryOptionItems.map(item => item.value)
      const reportValues = Object.values(ReportOption).filter(value =>
        !summaryOptions.has(value) &&
        (value !== ReportOption.reportFifteenFive || this.isFifteenFiveOptionVisible)
      )
      const available = this.showSummaryOptions ? summaryValues.concat(reportValues) : reportValues
      if (available.indexOf(this.selectedOption) !== -1) return
      this.selectedOption = this.showSummaryOptions && summaryValues.length ? summaryValues[0] : reportDefault
    },

    /**
     * 保证代表团/承办单位有可用值：
     *   1. 用户已有选择 → 不覆盖
     *   2. 列表只有一个候选 → 自动选中
     *   3. 左侧筛选有值 → 兜底
     */
    ensureUnitTargets() {
      if (!this.selectedDelegationForReport) {
        if (this.delegationList.length === 1) {
          this.selectedDelegationForReport = this.delegationList[0].value
        } else if (this.filterDelegation) {
          this.selectedDelegationForReport = this.filterDelegation
        }
      }
      if (!this.selectedCbdwForReport) {
        if (this.cbdwList.length === 1) {
          this.selectedCbdwForReport = this.cbdwList[0].deptName
        } else if (this.filterCbdw) {
          this.selectedCbdwForReport = this.filterCbdw
        }
      }
    },

    /* ==================== 提交 ==================== */
    handleSaveTemplate() {
      this.$emit('save', {
        tree: this.treeData,
        words: TreeHelper.collectNodeNames(this.treeData),
        wordFileName: this.fileName,
        delegation: this.selectedDelegationForReport,
        cbdw: this.selectedCbdwForReport
      })
    },
    handleGenerateReport() {
      if (this.selectedOption === reportDelegation && !this.selectedDelegationForReport) {
        this.warn('请先选择代表团')
        return
      }
      if (this.selectedOption === reportUndertaker && !this.selectedCbdwForReport) {
        this.warn('请先选择承办单位')
        return
      }
      this.$emit('generate', {
        tree: this.treeData,
        selectedOption: this.selectedOption,
        /** 切分要点：布尔值，仅「按当前分类体系输出」使用 */
        isQfyd: Boolean(this.isQfyd),
        delegation: this.selectedDelegationForReport,
        cbdw: this.selectedCbdwForReport
      })
    },
    handleClose() {
      this.$emit('close')
    },

    /* ==================== 目录树工具 ==================== */
    normalizeTree(nodes, parentId) {
      if (!Array.isArray(nodes)) return []
      const hasParent = parentId != null
      return nodes.map((item, index) => {
        const fallbackId = hasParent
          ? String(parentId) + '-' + String(index + 1)
          : String(index + 1)
        const rawId = item && item.id != null ? String(item.id) : ''
        const normalizedId = this.isHierarchicalId(rawId) ? rawId : fallbackId
        return {
          id: normalizedId,
          name: item && item.name ? String(item.name) : '未命名目录',
          text: item && item.text ? String(item.text) : '',
          children: this.normalizeTree(item && item.children, normalizedId)
        }
      })
    },
    isHierarchicalId(id) {
      return /^\d+(?:-\d+)*$/.test(String(id || ''))
    },
    getNextTreeId(nodes, parentId) {
      const siblings = Array.isArray(nodes) ? nodes : []
      const hasParent = parentId != null
      const parentPrefix = hasParent ? String(parentId) + '-' : ''
      let maxIndex = 0

      siblings.forEach(item => {
        const id = item && item.id != null ? String(item.id) : ''
        if (!id || !this.isHierarchicalId(id)) return
        if (!hasParent) {
          const rootMatch = id.match(/^(\d+)$/)
          if (rootMatch) maxIndex = Math.max(maxIndex, parseInt(rootMatch[1], 10) || 0)
          return
        }
        if (id.indexOf(parentPrefix) === 0) {
          const suffix = id.slice(parentPrefix.length)
          if (/^\d+$/.test(suffix)) {
            maxIndex = Math.max(maxIndex, parseInt(suffix, 10) || 0)
          }
        }
      })
      return hasParent ? parentPrefix + String(maxIndex + 1) : String(maxIndex + 1)
    },
    findNodeById(nodes, id) {
      if (!Array.isArray(nodes)) return null
      const target = String(id)
      for (let i = 0; i < nodes.length; i++) {
        if (String(nodes[i].id) === target) return nodes[i]
        const child = this.findNodeById(nodes[i].children, id)
        if (child) return child
      }
      return null
    },
    deleteNodeById(nodes, id) {
      if (!Array.isArray(nodes)) return false
      const target = String(id)
      for (let i = 0; i < nodes.length; i++) {
        if (String(nodes[i].id) === target) {
          nodes.splice(i, 1)
          return true
        }
        if (this.deleteNodeById(nodes[i].children, id)) return true
      }
      return false
    },
    warn(message) {
      this.$message && this.$message.warning(message)
    },
    tip(message) {
      this.$message && this.$message.success(message)
    },

    /* ==================== 节点选择 ==================== */
    selectNode(item) {
      this.activeId = item.id
      this.form.name = item.name
      this.activeNode = this.findNodeById(this.treeData, item.id)
    },
    resetSelectionAfterRemove() {
      const first = this.visibleNodesList[0]
      if (first) {
        this.selectNode(first)
        return
      }
      this.activeId = null
      this.activeNode = null
      this.form.name = ''
    },
    takeDirectoryName() {
      const name = (this.form.name || '').trim()
      if (!name) this.warn('添加目录前请先填写目录名称')
      return name
    },

    /* ==================== 目录编辑 ==================== */
    handleAddRoot() {
      const name = this.takeDirectoryName()
      if (!name) return
      const node = { id: this.getNextTreeId(this.treeData, null), name, text: '', children: [] }
      this.treeData.push(node)
      this.selectNode(node)
      this.form.name = ''
      this.tip('新增根目录成功')
    },
    handleAdd() {
      if (!this.activeId) {
        this.warn('请先选择一个目录')
        return
      }
      const name = this.takeDirectoryName()
      if (!name) return
      const parent = this.findNodeById(this.treeData, this.activeId)
      if (!parent) {
        this.warn('未找到当前目录')
        return
      }
      if (!Array.isArray(parent.children)) {
        this.$set(parent, 'children', [])
      }
      parent.children.push({
        id: this.getNextTreeId(parent.children, parent.id),
        name,
        text: '',
        children: []
      })
      this.form.name = ''
      this.tip('添加子目录成功')
    },
    /** 统一删除入口 */
    removeNode(id) {
      if (id == null) return
      if (!this.deleteNodeById(this.treeData, id)) {
        this.warn('未找到可删除目录')
        return
      }
      if (String(this.activeId) === String(id)) this.resetSelectionAfterRemove()
      this.tip('删除目录成功')
    },
    handleDelete() {
      if (!this.activeId) {
        this.warn('请先选择目录')
        return
      }
      this.removeNode(this.activeId)
    },
    handleDeleteNode(node) {
      if (!node || node.id == null) return
      this.removeNode(node.id)
    },
    handleSave() {
      if (!this.activeId) {
        this.warn('请先选择目录')
        return
      }
      const name = (this.form.name || '').trim()
      if (!name) {
        this.warn('目录名称不能为空')
        return
      }
      const node = this.findNodeById(this.treeData, this.activeId)
      if (!node) {
        this.warn('未找到当前目录')
        return
      }
      node.name = name
      this.activeNode = node
      this.tip('保存修改成功')
    },

    /* ==================== 文件上传 ==================== */
    handleUploadClick() {
      this.$refs.fileInput && this.$refs.fileInput.click()
    },
    handleFileChange(e) {
      const file = e && e.target && e.target.files ? e.target.files[0] : null
      if (e && e.target) e.target.value = ''
      if (!file) {
        this.fileName = ''
        return
      }
      const name = String(file.name || '').toLowerCase()
      if (!name.endsWith('.doc') && !name.endsWith('.docx')) {
        this.warn('仅支持上传Word文件')
        return
      }
      this.fileName = file.name

      const formData = new FormData()
      formData.append('file', file)
      formData.append('max_level', 2)
      formData.append('body_delimiter', '、')

      axios
        .post('/task/upload', formData, { headers: { 'Content-Type': 'multipart/form-data' } })
        .then(res => {
          if (res.data.code !== 0) {
            this.$message && this.$message.error((res.data && res.data.message) || '文件上传失败，请重试')
            return
          }
          const sourceTree = res.data.data && Array.isArray(res.data.data.tree) ? res.data.data.tree : []
          this.treeData = this.normalizeTree(sourceTree)
          this.resetSelectionAfterRemove()
          this.tip('已按模板加载目录结构')
        })
        .catch(error => {
          console.error('[GenerateReportModal] 目录模板上传失败：', error)
          this.$message && this.$message.error('文件上传失败，请重试')
        })
    }
  }
}
</script>

<style scoped>
  /* ===== 遮罩与弹框 ===== */
  .gen-report-mask {
    position: fixed;
    inset: 0;
    background: rgba(0, 0, 0, 0.35);
    z-index: 1300;
    opacity: 0;
    pointer-events: none;
    transition: opacity 0.2s;
  }
  .gen-report-mask.show {
    opacity: 1;
    pointer-events: auto;
  }

  .gen-report-modal {
    position: fixed;
    top: 18%;
    left: 50%;
    width: min(970px, calc(100vw - 40px));
    height: min(440px, calc(100vh - 80px));
    transform: translateX(-50%);
    background: #fff;
    border: 1px solid #d8dde4;
    border-radius: 7px;
    box-shadow: 0 3px 16px rgba(0, 0, 0, 0.24);
    z-index: 1301;
    opacity: 0;
    pointer-events: none;
    display: flex;
    flex-direction: column;
    overflow: hidden;
    transition: opacity 0.2s;
  }
  .gen-report-modal.show {
    opacity: 1;
    pointer-events: auto;
  }

  .gen-report-header {
    display: flex;
    align-items: center;
    justify-content: space-between;
    flex-shrink: 0;
    height: 38px;
    padding: 0 14px;
    box-sizing: border-box;
    border-bottom: 1px solid #d8dde4;
  }
  .gen-report-title {
    font-size: 14px;
    font-weight: 700;
    color: #3d3d3d;
  }
  .gen-report-close {
    padding: 0;
    border: 0;
    background: transparent;
    color: #6c7480;
    font-size: 28px;
    font-weight: 200;
    line-height: 1;
    cursor: pointer;
  }
  .gen-report-close:hover {
    color: #c9190b;
  }

  /* ===== 三栏主体 ===== */
  /* 选中「十五五规划纲要」归类时，左侧两栏（上传/目录编辑、目录结构）不可操作 */
  .layout-left.is-disabled,
  .layout-mid.is-disabled {
    pointer-events: none;
    user-select: none;
    opacity: 0.5;
  }
  .gen-report-body {
    flex: 1;
    display: grid;
    grid-template-columns: 35.5% 39% 25.5%;
    overflow: hidden;
    padding: 0;
    background: #fff;
    box-sizing: border-box;
  }
  /* 列间隙：三栏各自留出右侧空白，右边界线因此左移 20px */
  .gen-report-body > * {
    margin-right: 20px;
  }
  .gen-report-body > *:last-child {
    margin-right: 0;
  }
  /* 栅格子项会忽略 flex-* 属性，这里只保留节点内部真正生效的 flex 布局 */
  .layout-left {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
  .layout-mid {
    display: flex;
    min-width: 0;
    min-height: 0;
    overflow-y: auto;
  }
  .layout-right {
    display: flex;
    flex-direction: column;
    min-width: 0;
    min-height: 0;
  }
  .layout-left,
  .layout-mid {
    border-right: 1px solid #d8dde4;
  }

  /* ===== 左栏：文件上传 ===== */
  .upload-card {
    display: flex;
    flex: 0 0 60px;
    flex-direction: row;
    align-items: center;
    padding: 0 14px;
    border-bottom: 1px dashed #d8dde4;
    box-sizing: border-box;
  }
  .upload-file-name {
    flex: 1;
    min-width: 0;
    height: 26px;
    margin: 0 12px 0 0;
    padding: 0 12px;
    border: 1px solid #d7dce3;
    border-radius: 3px;
    box-sizing: border-box;
    color: #555;
    font-size: 12px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .upload-trigger {
    display: inline-block;
    height: 26px;
    padding: 0 9px;
    border: 1px solid #dc0606;
    border-radius: 4px;
    background: #fff;
    color: #d90000;
    font-size: 12px;
    white-space: nowrap;
    cursor: pointer;
  }
  .file-input {
    display: none;
  }

  /* ===== 左栏：目录编辑 ===== */
  .editor-card {
    padding: 10px 24px 0;
  }
  .card-title {
    margin: 0 0 16px 0;
    flex-shrink: 0;
    font-size: 15px;
    font-weight: 700;
    color: #d60000;
  }
  .editor-card .card-title {
    align-self: center;
    margin-bottom: 16px;
  }
  .form-label {
    display: block;
    margin-bottom: 9px;
    color: #444;
    font-size: 14px;
  }
  .input {
    flex: 1;
    width: 100%;
    height: auto;
    min-height: 150px;
    padding: 8px 10px;
    border: 1px solid #e5999d;
    border-radius: 3px;
    box-sizing: border-box;
    color: #1f2d3d;
    resize: none;
    font: 13px/1.45 'Microsoft YaHei', sans-serif;
  }
  .input:focus {
    outline: none;
    border-color: #c9190b;
    box-shadow: 0 0 0 2px rgba(201, 25, 11, 0.1);
  }

  /* ===== 通用按钮 ===== */
  .btn {
    height: 34px;
    width: 70px;
    padding: 0 12px;
    border: 1px solid #c9190b;
    border-radius: 4px;
    background: #c9190b;
    color: #fff;
    font-size: 11px;
    line-height: 32px;
    cursor: pointer;
    transition: all 0.2s ease;
  }
  .btn-primary,
  .btn-success {
    background: #c9190b;
    border-color: #c9190b;
  }
  .btn-danger {
    background: #fff;
    color: #c9190b;
    border-color: #c9190b;
  }
  .btn-primary:hover,
  .btn-success:hover {
    background: #a81609;
    border-color: #a81609;
  }
  .btn-danger:hover {
    background: #f8e8e6;
  }
  .btn-row {
    display: grid;
    grid-template-columns: repeat(4, minmax(0, 1fr));
    margin: 10px 0 0 10px;
  }
  .btn-row .btn {
    height: 25px;
    padding: 0 3px;
    border-radius: 5px;
    font-size: 11px;
    line-height: 23px;
  }

  /* ===== 中栏：目录结构 ===== */
  .tree-card {
    flex: 1;
    padding: 12px 14px;
  }
  .tree-card .card-title {
    margin-bottom: 6px;
  }
  .tree-list {
    flex: 1;
    min-height: 0;
    margin: 0;
    padding: 0;
    list-style: none;
    overflow-x: hidden;
    overflow-y: auto;
    scrollbar-width: thin;
    scrollbar-color: #d48f89 #f8e8e6;
  }
  .tree-list::-webkit-scrollbar {
    width: 8px;
  }
  .tree-list::-webkit-scrollbar-track {
    background: #f8e8e6;
    border-radius: 8px;
  }
  .tree-list::-webkit-scrollbar-thumb {
    background: #d48f89;
    border-radius: 8px;
  }
  .tree-list::-webkit-scrollbar-thumb:hover {
    background: #c9190b;
  }
  .tree-item {
    display: flex;
    align-items: center;
    justify-content: space-between;
    min-height: 27px;
    /* 左内边距由行内 style 按层级计算 */
    padding: 1px 8px 1px 0;
    margin-bottom: 0;
    border-radius: 0;
    box-sizing: border-box;
    cursor: pointer;
    transition: background-color 0.2s ease;
  }
  .tree-item:hover,
  .tree-item.active {
    background: #fff4f4;
  }
  .tree-item-main {
    display: flex;
    align-items: center;
    flex: 1;
    min-width: 0;
  }
  .tree-icon {
    margin-right: 7px;
    color: #ffad00;
    font-size: 18px;
  }
  .tree-item.active .tree-icon {
    color: #2779e9;
  }
  .tree-label {
    color: #4b4b4b;
    font-size: 14px;
    overflow: hidden;
    text-overflow: ellipsis;
    white-space: nowrap;
  }
  .tree-delete-btn {
    display: none;
    flex-shrink: 0;
    width: 16px;
    height: 16px;
    margin-left: 8px;
    border: 1px solid #e23232;
    border-radius: 50%;
    background: #fff;
    color: #e23232;
    font-size: 12px;
    line-height: 14px;
    text-align: center;
    cursor: pointer;
    user-select: none;
  }
  .tree-item:hover .tree-delete-btn {
    display: inline-block;
  }
  .tree-delete-btn:hover {
    background: #a81609;
  }

  /* ===== 右栏：生成选项 ===== */
  .action-card {
    position: relative;
    flex: 1.18;
    padding: 12px 14px 52px;
  }
  .action-card .card-title {
    margin-bottom: 10px;
  }
  .action-card .output-title {
    margin-top: 18px;
  }
  .option-item {
    display: block;
    margin: 0 0 11px;
    color: #4d4d4d;
    font-size: 12px;
    line-height: 1.35;
  }
  .option-item input {
    width: 13px;
    height: 13px;
    margin: 0 5px 0 0;
    vertical-align: -2px;
  }
  /* 「按当前分类体系输出」的子选项：切分要点 */
  .option-sub-item {
    display: flex;
    align-items: center;
    margin: -6px 0 11px 18px;
    color: #4d4d4d;
    font-size: 12px;
    line-height: 1.35;
    white-space: nowrap;
  }
  .option-sub-label {
    margin-right: 4px;
  }
  .option-sub-radio {
    display: inline-flex;
    align-items: center;
    margin-right: 12px;
    cursor: pointer;
  }
  .option-sub-radio:last-child {
    margin-right: 0;
  }
  .option-sub-radio input {
    width: 13px;
    height: 13px;
    margin: 0 4px 0 0;
    vertical-align: -2px;
  }
  /* 默认/摘报左右两列，代表团/承办单位上下排列 */
  .report-options-grid {
    display: grid;
    grid-template-columns: 1fr 1fr;
  }
  .report-options-grid .option-item {
    margin-bottom: 11px;
  }
  .report-options-grid .option-item:first-child {
    margin-right: 14px;
  }

  /* 统一两个 el-select 的样式 */
  .searchable-template-select {
    display: block;
    width: calc(100% - 18px);
    margin: -5px 0 9px 18px;
    font-size: 11px;
  }
  :deep(.searchable-template-select .el-input__inner) {
    height: 25px;
    border: 1px solid #d8dce2;
    background: #fff;
    color: #555;
    font-size: 11px;
    line-height: 25px;
  }
  :deep(.searchable-template-select .el-select__caret) {
    display: none;
  }

  /* ===== 底部 ===== */
  .gen-report-footer {
    flex-shrink: 0;
    display: flex;
    align-items: center;
    justify-content: space-between;
    padding: 6px;
    border-top: 1px solid #d8dde4;
    background: #fff;
  }
  .gen-report-footer .btn-fotter {
    margin-left: auto;
  }
  .btn-fotter .btn {
    margin-left: 12px;
  }

  @media (max-width: 1100px) {
    .gen-report-body {
      min-width: 900px;
      overflow: hidden;
    }
  }
</style>
