<template>
  <div class="right-container" ref="rightContainer">
    <!-- ---- 任务队列弹窗 ---- -->
    <TaskQueueModal
      :visible="taskQueueVisible"
      :items="taskQueueItems"
      :refreshing="refreshing"
      :deleting-task-ids="deletingTaskIds"
      :detail-loading="detailLoading"
      :exporting-task-id="exportingTaskId"
      @close="closeTaskQueue"
      @refresh="rwdlQuery"
      @delete-task="zyDel"
      @view-detail="onTaskViewDetail"
      @export-task="onTaskExport"
    />

    <!-- ---- 每日建议情况 任务弹窗（沿用重要文件弹窗风格） ---- -->
    <div v-if="dailyProposalDialogVisible" class="daily-proposal-mask" @click="closeDailyProposalDialog"></div>
    <div
      v-if="dailyProposalDialogVisible"
      class="daily-proposal-modal"
      role="dialog"
      aria-modal="true"
      aria-label="每日建议情况"
    >
      <div class="daily-proposal-header">
        <div class="daily-proposal-title">每日建议情况</div>
        <button class="daily-proposal-close" title="关闭" @click="closeDailyProposalDialog">×</button>
      </div>
      <div class="daily-proposal-body">
        <div class="daily-proposal-row">
          <label class="daily-proposal-label">届次：</label>
          <el-select
            v-model="dailyProposalSession"
            class="daily-proposal-control"
            placeholder="请选择届次"
            :loading="dailyProposalSessionsLoading"
            @change="onDailyProposalSessionChange"
          >
            <el-option
              v-for="session in dailyProposalSessions"
              :key="session.value"
              :label="session.label"
              :value="session.value"
            />
          </el-select>
        </div>
        <div class="daily-proposal-row">
          <label class="daily-proposal-label">日期：</label>
          <el-date-picker
            v-model="dailyProposalDate"
            class="daily-proposal-control"
            type="date"
            format="MM-dd"
            placeholder="请选择月日"
            :disabled="!dailyProposalSession || dailyProposalSessionsLoading"
            :picker-options="dailyProposalDatePickerOptions"
          />
        </div>
      </div>
      <div class="daily-proposal-footer">
        <button type="button" class="btn btn-outline btn-sm" @click="closeDailyProposalDialog">取消</button>
        <button
          type="button"
          class="btn btn-sm"
          :disabled="dailyProposalSubmitting"
          @click="submitDailyProposalTask"
        >{{ dailyProposalSubmitting ? '提交中...' : '提交' }}</button>
      </div>
    </div>

    <!-- ---- 流程图 / 使用手册预览 ---- -->
    <div class="preview-mask" :class="{ show: previewVisible }" @click="closePreview"></div>
    <div class="preview-modal" :class="{ show: previewVisible }">
      <div class="preview-header">
        <div class="preview-title">{{ previewTitle }}</div>
        <div class="preview-header-actions">
          <button
            v-if="previewVisible && previewType === 'docx'"
            class="preview-download"
            type="button"
            @click="downloadCurrentDocx"
          >
            下载
          </button>
          <span class="preview-close" @click="closePreview">×</span>
        </div>
      </div>
      <div class="preview-body">
        <div v-if="previewVisible && previewType === 'pdf'" style="height: 100%;overflow-y:auto;text-align:center;">
          <img src="@/assets/img/流程图.png" />
        </div>
        <vue-office-docx v-else-if="previewVisible && previewType === 'docx'" :src="docxSrc" style="height: 100%;overflow-y:auto;" />
      </div>
    </div>

    <!-- ---- 标签树弹窗（与任务队列弹窗保持同样尺寸与区域） ---- -->
    <div class="task-queue-mask" :class="{ show: bqTreeVisible }" @click="closeBqTreeModal"></div>
    <div class="task-queue-modal bq-tree-modal" :class="{ show: bqTreeVisible }">
      <div class="task-queue-header">
        <div class="task-queue-header-left">
          <div class="task-queue-title">标签结构</div>
        </div>
        <span class="task-queue-close" @click="closeBqTreeModal">×</span>
      </div>
    </div>

    <!-- ---- 打入标签弹框（打入标签 / 行标签 共用，仅建议库可用） ---- -->
    <TagAssignModal
      :visible="tagAssignVisible"
      :tree-data="tagTreeData"
      :initial-tag="tagTargetInitial"
      :session="tagTargetSession"
      :jy-bh="tagTargetJyBh"
      @close="closeTagAssign"
      @save="onTagSave"
    />

    <!-- ---- 主面板 ---- -->
    <div class="panel result-panel">
      <div class="result-header">
        <button class="btn btn-outline btn-sm" @click="dailyProposals">每日建议情况</button>
        <button class="btn btn-outline btn-sm" @click="previewFlowChart">流程图预览</button>
        <button class="btn btn-outline btn-sm" @click="previewManual">使用手册预览</button>
      </div>

      <!-- ---- 操作栏 ---- -->
      <div class="action-bar">
        <div v-if="actionBarViewMode === viewModeEnum.table" class="action-row">
          <div class="select-all-switch">
            <span class="select-all-label">全选：</span>
            <button
              type="button"
              class="switch-toggle"
              :class="{ 'is-open': isAll }"
              role="switch"
              :aria-checked="isAll ? 'true' : 'false'"
              @click="toggleIsAll"
            >
              <span class="switch-track"><span class="switch-thumb"></span></span>
              <span class="switch-text">{{ isAll ? '打开' : '关闭' }}</span>
            </button>
          </div>
          <button class="btn btn-outline btn-sm" :disabled="!isAll && !selectedIds.length" @click="openGenerateReportModal()">生成报告</button>
          <!-- 字体设置为楷体 -->
          <div style="font-family: 'KaiTi', 'STKaiti', '楷体', serif !important;font-size: 12px;margin-right:10px;">
            <div style="color: red; float:left; height:28px;font-family: inherit;">#</div>
            <div style="height:16px;line-height: 16px; float:left; margin-left: 5px;font-family: inherit;">
              <span style="font-family: inherit;">按分类汇总原文内容</span><br />
              <span style="font-family: inherit;">按模板生成分析报告</span>
            </div>
          </div>
          <button class="btn btn-outline btn-sm" :disabled="!selectedIds.length" @click="outputRepresentatives">输出列表</button>
          <button class="btn btn-outline btn-sm" @click="rwdlQuery">任务队列</button>
          <button class="btn btn-outline btn-sm" @click="resetTableSelection">重置</button>
          <!-- 打入标签：仅建议库显示，提交已保存的标签数据 -->
          <button
            v-if="isSuggestionDatabase"
            class="btn btn-outline btn-sm"
            :disabled="tagSaving"
            @click="submitTagTask()"
          >
            打入标签
          </button>
          <!-- 批量标签：仅建议库显示，勾选多条数据后统一打标签 -->
          <button
            v-if="isSuggestionDatabase"
            class="btn btn-outline btn-sm"
            :disabled="tagSaving || !selectedIds.length"
            @click="openBatchTagAssign"
          >
            批量标签
          </button>
        </div>

        <div v-else-if="actionBarViewMode === viewModeEnum.summary" class="detail-header-actions">
          <button class="btn btn-outline btn-sm" @click="backToTable">返回列表</button>
          <button class="btn btn-outline btn-sm" @click="rwdlQuery">任务队列</button>
          <template v-if="actionBarSummaryType === summaryType.digest">
            <button class="btn btn-outline btn-sm" @click="exportSummary">导出汇总要点</button>
            <button
              class="btn btn-outline btn-sm"
              @click="openGenerateReportModal({ hideSummaryOptions: true, fromTaskQueue: generateReportFromTaskQueue })"
            >
              生成报告
            </button>
          </template>
          <template v-else>
            <button class="btn btn-outline btn-sm" @click="exportOverview">导出分析报告</button>
            <button class="btn btn-outline btn-sm" @click="toggleZsbgEditMode">{{ zsbgEditMode ? '关闭编辑' : '开始编辑' }}</button>
            <button class="btn btn-outline btn-sm" @click="saveLocalZsbgEdits">保存编辑</button>
            <button class="btn btn-outline btn-sm" @click="resetLocalZsbgEdits">重置编辑</button>
          </template>
        </div>

        <div v-else-if="actionBarViewMode === viewModeEnum.importantFile" class="detail-header-actions">
          <button class="btn btn-outline btn-sm" @click="backToTable">返回</button>
        </div>
        <div v-else-if="actionBarViewMode === viewModeEnum.dailyProposals" class="detail-header-actions">
          <button class="btn btn-outline btn-sm" @click="backToTable">返回列表</button>
          <button class="btn btn-outline btn-sm" @click="rwdlQuery">任务队列</button>
          <button class="btn btn-outline btn-sm" @click="exportDailyProposals">导出每日建议情况</button>
        </div>
        <div v-else class="detail-header-actions">
          <button class="btn btn-outline btn-sm" @click="backToTable">返回列表</button>
        </div>
      </div>

      <!-- ---- 可滚动内容区域 ---- -->
      <div class="result-content" :class="{ 'task-export-rendering': !!exportingTaskId }" ref="resultContent">
        <ClusterResultTable v-if="viewMode === viewModeEnum.table"
          :table-data="tableData"
          :data-base="resultDataBase"
          :pagination="pagination"
          :selected-ids="selectedIds"
          :has-searched="hasSearched"
          :show-cbxx="showCbxx"
          :is-all="isAll"
          :unselected-unique-ids="unselectedUniqueIds"
          @update:selected-ids="onUpdateSelectedIds"
          @update:unselected-unique-ids="onUpdateUnselectedUniqueIds"
          @update:pagination="onUpdatePagination"
          @view-detail="onViewDetail"
          @open-bq="openTagSearch"
        />
        <template v-else-if="viewMode === viewModeEnum.summary">
          <!-- 分析报告 -->
          <OverviewReportView v-if="currentSummaryType === summaryType.report"
            :zsbg-render-nodes="zsbgRenderNodes"
            :active-key-id="activeKeyId"
            :zsbg-edit-mode="zsbgEditMode"
            :jljgzs-data="jljgzsData"
            @citation-click="onCitationClick"
            @field-blur="handleZsbgFieldBlur"
          />
          <!-- 汇总要点 -->
          <SummaryReportView v-else :zhaiyao-data="zhaiyaoData" />
        </template>
        <!-- 辅助分类查询结果 -->
        <ExpandResultsView v-else-if="viewMode === viewModeEnum.expand"
          :expand-results="expandResults"
          :expand-selection="expandSelection"
          @expand-title-click="onExpandTitleClick"
          @expand-keyword-click="onExpandKeywordClick"
          @expand-segment-change="onExpandSegmentChange"
        />
        <div v-else-if="viewMode === viewModeEnum.importantFile" class="important-file-right-view">
          <div class="important-file-right-title">{{ importantFile && importantFile.name }}</div>
          <div v-loading="importantContentLoading" class="important-file-right-content" v-html="importantFileHtml"></div>
        </div>
        <!-- 每日建议情况（建议专报）：数据来自任务队列查看（type=4） -->
        <DailyProposals
          v-else-if="viewMode === viewModeEnum.dailyProposals"
          ref="dailyProposals"
          :data="dailyProposalsResult"
        />
        <DetailView v-else :detail="detail" @back="backToTable" />
      </div>
    </div>

    <button v-if="showBackTop" class="back-top-btn" @click="scrollRightToTop">↑ 回到顶部</button>
  </div>
</template>

<script>
/**
 * AdviceClusterRight - 右侧面板组件（视图调度壳）
 *
 * 职责：管理操作栏、弹窗及视图切换，具体视图渲染委托给子组件。
 *
 * 数据边界：
 *   - 与左侧面板共享的状态（结果列表、分页、勾选、视图模式、详情、引文、
 *     辅助分类查询结果与勾选）全部读写 adviceCluster store，组件自身不做中转；
 *   - 仅本组件使用的状态（汇总要点/分析报告数据、任务队列列表、预览弹窗等）
 *     留在 data 中；
 *   - 「生成报告」弹窗全页只有一个，挂在父组件上由 adviceCluster.templateModal
 *     驱动。本组件不自行实例化弹窗，只负责：
 *     ① 按入口准备初始目录树后 dispatch openTemplateModal 打开它；
 *     ② 监听 store 转交的「立即生成」载荷并调用对应接口。
 *
 * 生成方式枚举（ReportOption / validReportOptions 等）统一从
 * report/GenerateReportModal.vue 导入，避免多份定义不同步。
 */
import VueOfficeDocx from '@vue-office/docx'
import { saveAs } from 'file-saver'
import '@vue-office/docx/lib/index.css'
import { searchZFZhaiyao, taskQuery, taskIdQuery, deleteIds, updateResult, getNewResult, searchDbInformation, getFile, getDocumentDetail, tagTaskSave } from '../../../api/zytask'
import ClusterResultTable from './ClusterResultTable.vue'
import TagAssignModal from './TagAssignModal.vue'
import ExpandResultsView from './ExpandResultsView.vue'
import SummaryReportView from '../report/SummaryReportView.vue'
import OverviewReportView from '../report/OverviewReportView.vue'
import DailyProposals from '../report/dailyProposals.vue'
import DetailView from './DetailView.vue'
import TaskQueueModal from './TaskQueueModal.vue'
import SummaryFormatter from '../../../utils/classes/SummaryFormatter'
import DataExporter from '../../../utils/classes/DataExporter'
import * as echarts from 'echarts'
import ReportBuilder from '../../../utils/classes/ReportBuilder'
import TreeHelper from '../../../utils/classes/TreeHelper'
import EditableReportStore from '../utils/EditableReportStore'
import { consumePendingLocalTestPayload } from '../utils/localTestPayload'
import { mapState, mapGetters } from 'vuex'
import { TEMPLATE_MODAL_MODE, VIEW_MODE } from '../../../store/modules/adviceCluster'
import '../../../utils/congressSession'
import {
  ReportOption,
  validReportOptions,
  summaryOptions,
  summaryZhaiyaoTypeMap,
  reportLabels
} from '../report/GenerateReportModal.vue'

/** 结果类型：'1' 汇总要点，'2' 分析报告 */
const summaryType = { digest: '1', report: '2' }

/**
 * 分析报告（type '2'/'3'）aiObj.type 取值：
 *   摘报 → zhaibao；十五五报告 → sww；默认/代表团/承办单位 → minzheng。
 * 分析报告模板区分全部走这里的 aiObj.type。
 */
const reportAiTypeMap = {
  [ReportOption.reportDigest]: 'zhaibao',
  [ReportOption.reportFifteenFive]: 'sww'
}
const defaultReportAiType = 'minzheng'

/** 任务状态：'0' 执行中 */
const taskStatus = { running: '0' }

/** 接口返回码 */
const apiCode = { ok: 0, conflict: 999 }

/** 单次任务最多支持处理的记录数 */
const maxTaskRecordCount = 3000

/** 预览弹窗的文档类型 */
const previewType = { pdf: 'pdf', docx: 'docx' }

export default {
  name: 'AdviceClusterRight',
  components: {
    ClusterResultTable,
    TagAssignModal,
    ExpandResultsView,
    SummaryReportView,
    OverviewReportView,
    DailyProposals,
    DetailView,
    TaskQueueModal,
    VueOfficeDocx
  },
  data() {
    return {
      showBackTop: false,
      userId: '',
      importantContentLoading: false,

      /* ---- 汇总要点 / 分析报告结果（仅本组件消费） ---- */
      currentSummaryType: summaryType.digest,
      zhaiyaoData: [],
      summaryContent: '',

      /* ---- 分析报告 ---- */
      zsbgRenderNodes: [],
      zsbgEditableTree: [],
      zsbgEditMode: false,
      zsbgLocalEdits: {},
      currentTaskId: '',
      /** 任务详情的请求序号，用于丢弃乱序返回的旧响应 */
      detailRequestSeq: 0,
      detailLoading: false,
      exportingTaskId: '',
      exportPreviousViewMode: null,
      exportPreviousSummaryType: null,
      jljgzsData: [],

      /* ---- 任务队列 ---- */
      taskQueueVisible: false,
      taskQueueItems: [],
      refreshing: false,
      deletingTaskIds: [],
      dailyProposalDialogVisible: false,
      dailyProposalSessions: [],
      dailyProposalSessionsLoading: false,
      dailyProposalSession: '',
      dailyProposalDate: '',
      dailyProposalSubmitting: false,
      /** 任务队列 type=4 查看时返回的每日建议情况数据（null 表示未从任务进入） */
      dailyProposalsResult: null,
      /** 当前是否从任务队列进入生成报告流程 */
      generateReportFromTaskQueue: false,
      taskQueueReportTree: [],
      /** 最近一次从任务队列查看的任务 qdNeedObj（透传给生成报告弹窗） */
      taskQueueQdNeedObj: {},
      /** 任务返回的词数组（无 tree 时作为生成报告的目录兜底） */
      lastReportWords: [],
      expandDetailOrigin: false,
      expandScrollTop: 0,

      /* ---- 当前页面内预览 ---- */
      previewVisible: false,
      previewType: previewType.pdf,
      previewTitle: '',
      docxSrc: 'static/综合分析功能说明手册.docx',

      /* ---- 标签树弹窗 ---- */
      bqTreeVisible: false,
      /** 标签弹框（行内「标签」按钮入口） */
      tagAssignVisible: false,
      /** 行「标签」按钮对应的当前行数据 */
      tagTargetRow: null,
      /** 标签弹框是否为批量模式（勾选多条数据后点击「批量标签」） */
      tagAssignBatch: false,
      /** 已保存的标签数据（行 id → { rowId, taskId, adviceId, type, tag1, tag2, tag3, date }） */
      tagSaveMap: {},
      /** 分类体系树数据（随标签保存记录，供打入标签接口提交） */
      tagCategoryTree: [],
      /** 打入标签提交中 */
      tagSaving: false
    }
  },
  computed: {
    ...mapState('dict', {
      cbdwList: 'allCbdw',
      delegationList: 'allDelegations'
    }),
    ...mapState('taskAiParams', {
      taskAiParams: state => ({
        database: state.data_base,
        theme: state.theme,
        term_theme: state.term_theme
      })
    }),
    ...mapState('adviceCluster', [
      'tableData',
      'resultDataBase',
      'isAll',
      'pagination',
      'selectedIds',
      'unselectedUniqueIds',
      'hasSearched',
      'viewMode',
      'detail',
      'importantFile',
      'importantFileHtml',
      'leftKeywords',
      'expandResults',
      'expandSelection',
      'activeKeyId',
      'templateGenerate'
    ]),
    ...mapGetters('adviceCluster', ['selectedRows', 'isAllChecked']),

    /* ---- 模板中直接引用的常量（避免魔法字符串） ---- */
    viewModeEnum() { return VIEW_MODE },
    summaryType() { return summaryType },
    SummaryFormatter() { return SummaryFormatter },
    actionBarViewMode() {
      return this.exportingTaskId ? this.exportPreviousViewMode : this.viewMode
    },
    actionBarSummaryType() {
      return this.exportingTaskId ? this.exportPreviousSummaryType : this.currentSummaryType
    },

    /**
     * 当前结果集是否为建议库（来源库 jianyi）。
     * 用于承办信息、标签等仅建议库可见的功能，取检索返回时写入的来源库。
     */
    isSuggestionDatabase() {
      return Array.isArray(this.resultDataBase)
        ? this.resultDataBase.includes('jianyi')
        : this.resultDataBase === 'jianyi'
    },
    showCbxx() {
      return this.isSuggestionDatabase
    },
    /**
     * 打入标签弹框「分类体系」树：
     * 关键词数据（一级节点） + 构建分析的分类体系数据（树）拼接而成。
     */
    tagTreeData() {
      const storeState = this.$store.state
      // 分类体系树节点 id 统一按路径加前缀，避免与关键词节点/其他节点冲突
      const normalizeNodes = (nodes, prefix) => {
        return (Array.isArray(nodes) ? nodes : [])
          .map((node, index) => {
            const rawName = node && node.name !== undefined && node.name !== null ? node.name : (node && node.label)
            const name = String(rawName === undefined || rawName === null ? '' : rawName).trim()
            if (!name) return null
            const id = `${prefix}-${index + 1}`
            return {
              id,
              name,
              children: normalizeNodes(node && node.children, id)
            }
          })
          .filter(Boolean)
      }

      // 标签检索「查看」详情返回了分类体系树时，直接使用该树渲染分类体系 tab
      const detailTreeData = storeState.adviceCluster && Array.isArray(storeState.adviceCluster.tagDetailTreeData)
        ? storeState.adviceCluster.tagDetailTreeData
        : []
      if (detailTreeData.length) {
        return normalizeNodes(detailTreeData, 'dt')
      }

      const wordTemplate = storeState.wordTemplate || {}
      const savedTemplate = storeState.template || {}
      let categoryTree = []
      if (wordTemplate.hasData && Array.isArray(wordTemplate.tree) && wordTemplate.tree.length) {
        categoryTree = wordTemplate.tree
      } else if (savedTemplate.hasData && Array.isArray(savedTemplate.tree) && savedTemplate.tree.length) {
        categoryTree = savedTemplate.tree
      }
      // 无模板树时，使用左侧分类体系/关键词文本构造一级节点
      if (!categoryTree.length) {
        const themes = Array.isArray(this.taskAiParams && this.taskAiParams.theme)
          ? this.taskAiParams.theme
          : []
        categoryTree = TreeHelper.buildTreeFromWords(themes)
      }

      const treeNames = new Set()
      const collectTreeNames = nodes => {
        (Array.isArray(nodes) ? nodes : []).forEach(node => {
          if (!node) return
          const name = String(node.name || '').trim()
          if (name) treeNames.add(name)
          collectTreeNames(node.children)
        })
      }
      collectTreeNames(categoryTree)

      // 关键词作为独立一级节点（已存在于分类体系树中的名称不重复添加）
      const keywordNodes = []
      const existingNames = new Set(treeNames)
      const keywordWords = Array.isArray(this.leftKeywords) ? this.leftKeywords : []
      keywordWords.forEach((word, index) => {
        const name = String(word || '').trim()
        if (!name || existingNames.has(name)) return
        existingNames.add(name)
        keywordNodes.push({ id: `kw-${index + 1}`, name, children: [] })
      })

      return keywordNodes.concat(normalizeNodes(categoryTree, 'cls'))
    },
    dailyProposalDatePickerOptions() {
      const year = window.getCongressSessionYear(this.dailyProposalSession)
      return {
        disabledDate: date => !year || date.getFullYear() !== year
      }
    },
    /**
     * 标签弹框来源行：单行标签取点击行；批量标签取第一个勾选行
     * （「建议分类」接口 getJyfxByBm 按单条建议查询，批量时以第一条为准）。
     */
    tagAssignSourceRow() {
      if (this.tagAssignBatch) return this.selectedRows[0] || null
      return this.tagTargetRow
    },
    /**
     * 标签弹框回显数据：优先本次会话已保存的标签（tagSaveMap），
     * 否则取当前行详情带回的 tag1/tag2/tag3（兼容 taglist 数组）。
     * 批量标签不做回显。
     */
    tagTargetInitial() {
      if (this.tagAssignBatch) return null
      const row = this.tagTargetRow
      if (!row) return null
      const saved = this.tagSaveMap[row.id]
      if (saved) return saved
      const taglist = Array.isArray(row.taglist) ? row.taglist : []
      return {
        type: row.type,
        tag1: row.tag1 || taglist[0] || '',
        tag2: row.tag2 || taglist[1] || '',
        tag3: row.tag3 || taglist[2] || ''
      }
    },
    /** 当前行届次：打开标签弹框调用 getJyfxByBm 的 jcId（string） */
    tagTargetSession() {
      const row = this.tagAssignSourceRow
      if (!row || row.session === undefined || row.session === null) return ''
      return String(row.session)
    },
    /** 当前行建议编号：打开标签弹框调用 getJyfxByBm 的 jyBh（integer） */
    tagTargetJyBh() {
      const row = this.tagAssignSourceRow
      if (!row || row.id === undefined || row.id === null || row.id === '') return ''
      const num = Number(row.id)
      return Number.isFinite(num) ? Math.trunc(num) : ''
    }
  },
  watch: {
    tableData(val) {
      // console.log('[标签查看] 7. 右侧 AdviceClusterRight 收到 tableData 更新，条数 =', (val || []).length, '数据 =', val)
    },
    viewMode(val) {
      // console.log('[标签查看] 7. 右侧 viewMode 变为 =', val)
      if (this.viewMode === VIEW_MODE.expand) this.restoreExpandScroll()
      else this.resetResultScroll()
    },
    /** 共享弹窗的「立即生成」载荷（由父组件经 store 转交） */
    templateGenerate(payload) {
      if (payload) this.handleTemplateGenerate(payload)
    },
    importantFile(file) {
      if (file) this.loadImportantFile(file)
    }
  },
  mounted() {
    if (this.viewMode === VIEW_MODE.importantFile && this.importantFile) this.loadImportantFile(this.importantFile)
    const el = this.$refs.resultContent
    if (el) {
      el.addEventListener('scroll', this.handleRightScroll)
      this.handleRightScroll()
    }
    try {
      const userInfo = JSON.parse(localStorage.getItem('userInfo'))
      this.userId = userInfo?.userId || '1234'
    } catch (_) {
      this.userId = '1234'
    }
    // 本地数据测试页跳转过来时，渲染待展示的汇总要点/分析报告数据
    const pendingLocalTest = consumePendingLocalTestPayload()
    if (pendingLocalTest) {
      this.$nextTick(() => this.renderLocalTestData(pendingLocalTest))
    }
  },
  beforeDestroy() {
    const el = this.$refs.resultContent
    if (el) el.removeEventListener('scroll', this.handleRightScroll)
  },
  methods: {
    showAlert(msg) { this.$alert(msg, '提示', { confirmButtonText: '确定' }) },
    addHistory(action, content) { this.$store.dispatch('adviceCluster/addHistory', { action, content }) },
    resetResultScroll() {
      this.$nextTick(() => {
        window.requestAnimationFrame(() => {
          const el = this.$refs.resultContent
          if (el) {
            el.scrollTop = 0
            el.scrollTo && el.scrollTo(0, 0)
          }
        })
      })
    },
    restoreExpandScroll() {
      this.$nextTick(() => {
        window.requestAnimationFrame(() => {
          const el = this.$refs.resultContent
          if (el) {
            el.scrollTop = this.expandScrollTop
            el.scrollTo && el.scrollTo(0, this.expandScrollTop)
          }
        })
      })
    },
    loadImportantFile(file) {
      const id = (file && file.id) || ''
      this.importantContentLoading = true
      getFile(id)
        .then(res => {
          const hasStatus = res && (
            res.code !== undefined ||
            res.success !== undefined ||
            typeof res.result === 'number'
          )
          if (hasStatus && res.code !== 0 && res.success !== true && res.result !== 0) {
            throw new Error((res && (res.message || res.msg)) || '文件内容加载失败')
          }
          const html = this.extractImportantFileContent(res.data !== undefined ? res.data : res)
          this.$store.commit('adviceCluster/SET_IMPORTANT_FILE_HTML', html || '<div class="important-empty-content">暂无可展示的文件正文</div>')
        })
        .catch(() => {
          this.$store.commit('adviceCluster/SET_IMPORTANT_FILE_HTML', '<div class="important-empty-content">文件内容加载失败，请重试</div>')
        })
        .finally(() => {
          this.importantContentLoading = false
        })
    },
    extractImportantFileContent(value) {
      if (typeof value === 'string') return value
      if (!value || typeof value !== 'object') return ''
      for (const key of ['html', 'content', 'result', 'text']) {
        if (typeof value[key] === 'string' && value[key]) return value[key]
      }
      return value.data !== undefined ? this.extractImportantFileContent(value.data) : ''
    },

    /* ==================== 子组件事件 → store ==================== */
    onUpdateSelectedIds(ids) {
      if (ids.length > maxTaskRecordCount) {
        this.showAlert('您选择的超过3000条，暂不支持')
        this.$store.commit('adviceCluster/SET_SELECTED_IDS', [...this.selectedIds])
        return
      }
      this.$store.commit('adviceCluster/SET_SELECTED_IDS', ids)
    },
    /** 「全选」模式下用户分页取消/恢复勾选的行 uniqueId */
    onUpdateUnselectedUniqueIds(ids) {
      this.$store.commit('adviceCluster/SET_UNSELECTED_UNIQUE_IDS', ids)
    },
    onUpdatePagination(pagination) {
      const prev = this.pagination || {}
      const next = pagination || {}
      const pageChanged = next.page !== prev.page
      const sizeChanged = next.page_size !== prev.page_size
      this.$store.commit('adviceCluster/SET_PAGINATION', next)
      // 页码或每页条数变化时，按最近一次检索条件重新请求 search2（保留 session/bh）
      if (pageChanged || sizeChanged) {
        this.$store.dispatch('adviceCluster/fetchClusterPage', {
          page: next.page,
          pageSize: next.page_size
        })
      }
    },
    onExpandItemCheck(item) {
      this.$store.commit('adviceCluster/TOGGLE_EXPAND_ITEM', item)
    },
    onExpandKeywordClick(keyword, item, index, keywordIndex) {
      this.$store.commit('adviceCluster/TOGGLE_EXPAND_KEYWORD', {
        keyword,
        title: item && item.title,
        index,
        keywordIndex
      })
    },
    onExpandSegmentChange({ content, checked }) {
      this.$store.commit('adviceCluster/SET_EXPAND_SEGMENT', { content, checked })
    },
    /** 点击引文：写入 store，由左侧整屏展示 */
    onCitationClick({ data, keyId }) {
      this.$store.commit('adviceCluster/SET_CITATION', { data, keyId })
    },

    /* ==================== 流程图 / 使用手册预览 ==================== */
    previewFlowChart() {
      this.previewType = previewType.pdf
      this.previewTitle = '综合分析流程图'
      this.previewVisible = true
    },
    previewManual() {
      this.previewType = previewType.docx
      this.previewTitle = '综合分析功能说明手册'
      this.previewVisible = true
    },
    closeDailyProposalDialog() {
      if (this.dailyProposalSubmitting) return
      this.dailyProposalDialogVisible = false
    },
    /** 打开每日建议情况任务参数弹窗 */
    async dailyProposals() {
      this.dailyProposalDialogVisible = true
      if (this.dailyProposalSessions.length || this.dailyProposalSessionsLoading) return

      this.dailyProposalSessionsLoading = true
      try {
        const sessions = await window.getCongressSessionList()
        if (!sessions.length) throw new Error('当前届次无效')
        this.dailyProposalSessions = sessions
        this.dailyProposalSession = sessions[0].value
        this.dailyProposalDate = this.buildDateForSession(this.dailyProposalSession)
      } catch (err) {
        console.error('获取每日建议情况届次失败：', err)
        this.$message({ type: 'error', message: '获取届次失败，请稍后重试' })
      } finally {
        this.dailyProposalSessionsLoading = false
      }
    },
    buildDateForSession(session, previousDate) {
      const year = window.getCongressSessionYear(session)
      if (!year) return null

      const previous = previousDate instanceof Date && !Number.isNaN(previousDate.getTime())
        ? previousDate
        : new Date()
      const month = previous.getMonth() + 1
      const lastDay = new Date(year, month, 0).getDate()
      const day = Math.min(previous.getDate(), lastDay)
      return new Date(
        year,
        month - 1,
        day
      )
    },
    onDailyProposalSessionChange(session) {
      this.dailyProposalDate = this.buildDateForSession(session, this.dailyProposalDate)
    },
    formatDailyProposalDate(date) {
      if (!(date instanceof Date) || Number.isNaN(date.getTime())) return ''
      const twoDigits = value => String(value).padStart(2, '0')
      return `${date.getFullYear()}-${twoDigits(date.getMonth() + 1)}-${twoDigits(date.getDate())}`
    },
    async submitDailyProposalTask() {
      if (this.dailyProposalSubmitting) return
      if (!this.dailyProposalSession || !this.dailyProposalDate) {
        this.$message({ type: 'warning', message: '请选择届次和日期' })
        return
      }

      const type = 4
      const date = this.formatDailyProposalDate(this.dailyProposalDate)
      if (!date) {
        this.$message({ type: 'warning', message: '请选择有效日期' })
        return
      }
      const session = this.dailyProposalSession
      this.dailyProposalSubmitting = true
      try {
        const res = await searchZFZhaiyao({
          userId: this.userId || '1234',
          type,
          aiObj: { date, session },
          qdNeedObj: { date, session, type }
        })
        if (res && res.code === apiCode.ok) {
          this.dailyProposalDialogVisible = false
          this.$message({ type: 'success', message: res.data || '每日建议情况任务已提交' })
        } else {
          this.$message({ type: 'error', message: (res && res.message) || '每日建议情况任务提交失败' })
        }
      } catch (err) {
        console.error('每日建议情况任务提交失败：', err)
        this.$message({ type: 'error', message: '每日建议情况任务提交失败' })
      } finally {
        this.dailyProposalSubmitting = false
      }
    },
    closePreview() {
      this.previewVisible = false
      this.previewType = previewType.pdf
      this.previewTitle = ''
    },
    async downloadCurrentDocx() {
      const src = this.docxSrc
      if (!src) {
        this.showAlert('没有可下载的文档')
        return
      }
      const fileName = (this.previewTitle || 'document') + '.docx'
      try {
        const response = await fetch(src)
        if (!response.ok) throw new Error('fetch failed')
        saveAs(await response.blob(), fileName)
      } catch (_) {
        const link = document.createElement('a')
        link.href = src
        link.download = fileName
        link.target = '_blank'
        document.body.appendChild(link)
        link.click()
        link.remove()
      }
    },

    /* ==================== 滚动 ==================== */
    scrollRightToTop() {
      const el = this.$refs.resultContent
      el && el.scrollTo({ top: 0, behavior: 'smooth' })
    },
    handleRightScroll() {
      if (this._rafPending) return
      this._rafPending = true
      requestAnimationFrame(() => {
        const el = this.$refs.resultContent
        if (el) this.showBackTop = el.scrollTop > 0
        this._rafPending = false
      })
    },

    /* ==================== 行选择（全选/重置） ==================== */
    /** 右侧「全选」开关：开启后所有结果视为选中，仅影响「生成报告」时的选中集合 */
    toggleIsAll() {
      this.$store.commit('adviceCluster/SET_IS_ALL', !this.isAll)
    },
    selectAllRows() {
      this.onUpdateSelectedIds(
        this.tableData.filter(item => !item.disabled && item.id).map(item => item.id)
      )
    },
    cancelSelectRows() {
      this.$store.commit('adviceCluster/SET_SELECTED_IDS', [])
    },
    toggleSelectAll() {
      this.isAllChecked ? this.cancelSelectRows() : this.selectAllRows()
    },
    resetTableSelection() {
      this.cancelSelectRows()
      this.$store.commit('adviceCluster/SET_UNSELECTED_UNIQUE_IDS', [])
      this.backToTable()
    },

    /* ==================== 查看详情 ==================== */
    async onViewDetail(proposal) {
      if (!proposal) return
      const dataBase = proposal.data_base !== undefined && proposal.data_base !== null ? proposal.data_base : ''
      const esId = proposal.uniqueId !== undefined && proposal.uniqueId !== null ? proposal.uniqueId : ''
      const matchType = proposal.matchType || '正文'
      this.$store.commit('adviceCluster/SET_VIEW_MODE', VIEW_MODE.detail)
      this.$store.commit('adviceCluster/SET_DETAIL', {
        visible: true,
        html: '加载中...',
        matchType
      })
      this.expandDetailOrigin = false
      this.addHistory('查看详情', proposal.id ? `查看了议案【${proposal.id}】的内容` : '查看了一条议案内容')

      try {
        const res = await getDocumentDetail({ data_base: dataBase, es_id: esId })
        const hasStatus = res && (
          res.code !== undefined ||
          res.success !== undefined ||
          typeof res.result === 'number'
        )
        if (hasStatus && res.code !== 0 && res.success !== true && res.result !== 0) {
          throw new Error((res && (res.message || res.msg)) || '文档详情加载失败')
        }
        const data = res && res.data !== undefined ? res.data : res
        const html = this.formatDocumentDetailHtml(this.extractDocumentDetailHtml(data))
        this.$store.commit('adviceCluster/SET_DETAIL', {
          visible: true,
          html: html || '暂无正文内容',
          matchType
        })
      } catch (err) {
        this.$store.commit('adviceCluster/SET_DETAIL', {
          visible: true,
          html: '文档详情加载失败，请重试',
          matchType
        })
        this.$message && this.$message.error((err && err.message) || '文档详情加载失败')
      }
    },
    extractDocumentDetailHtml(value) {
      if (typeof value === 'string') return value
      if (Array.isArray(value)) {
        return value.map(item => this.extractDocumentDetailHtml(item)).filter(Boolean).join('')
      }
      if (!value || typeof value !== 'object') return ''
      for (const key of ['html', 'content_html', 'contentHtml', 'content', 'text', 'result']) {
        if (typeof value[key] === 'string' && value[key]) return value[key]
      }
      return value.data !== undefined ? this.extractDocumentDetailHtml(value.data) : ''
    },
    /**
     * 详情正文换行处理：
     * 接口返回的正文若为纯文本（段落间用 \n 分隔），直接交给 v-html 渲染时
     * HTML 会把换行折叠为空白，导致分段丢失；这里把正文中的 \n 转为 <br/>。
     * HTML 标签之间的排版换行先剔除，避免额外插入 <br/>。
     */
    formatDocumentDetailHtml(raw) {
      const text = String(raw || '')
      if (!text) return ''
      return text
        .replace(/\s*\r?\n\s*(?=<)/g, '')
        .replace(/(<\/?[^>]+>)[ \t]*\r?\n[ \t]*/g, '$1')
        .replace(/\r?\n/g, '<br/>')
    },
    onExpandTitleClick(item) {
      if (!item) return
      const resultContent = this.$refs.resultContent
      this.expandScrollTop = resultContent ? resultContent.scrollTop : 0
      this.$store.commit('adviceCluster/SET_DETAIL', {
        visible: true,
        html: item.content_html ? String(item.content_html) : '暂无正文内容',
        matchType: '正文'
      })
      this.expandDetailOrigin = true
      this.$store.commit('adviceCluster/SET_VIEW_MODE', VIEW_MODE.detail)
    },
    backToTable() {
      this.generateReportFromTaskQueue = false
      this.taskQueueReportTree = []
      this.taskQueueQdNeedObj = {}
      const nextMode = this.expandDetailOrigin ? VIEW_MODE.expand : VIEW_MODE.table
      this.expandDetailOrigin = false
      this.$store.commit('adviceCluster/SET_VIEW_MODE', nextMode)
      this.$store.commit('adviceCluster/SET_DETAIL', { visible: false })
      this.$store.commit('adviceCluster/SET_IMPORTANT_FILE', null)
    },

    /* ==================== 打开生成报告弹窗（全页共用一个） ==================== */
    openGenerateReportModal(options = {}) {
      const fromTaskQueue = Boolean(options.fromTaskQueue)
      let initialTree = []
      let initialFileName = ''

      if (fromTaskQueue && this.taskQueueReportTree.length) {
        initialTree = this.taskQueueReportTree
      } else {
        const wordTemplate = this.$store.state.wordTemplate
        const savedTemplate = this.$store.state.template
        if (wordTemplate.hasData && Array.isArray(wordTemplate.tree) && wordTemplate.tree.length) {
          initialTree = wordTemplate.tree
          initialFileName = wordTemplate.wordFileName || ''
        } else if (savedTemplate.hasData && Array.isArray(savedTemplate.tree) && savedTemplate.tree.length) {
          initialTree = savedTemplate.tree
        } else {
          initialTree = TreeHelper.buildTreeFromWords(Array.isArray(this.leftKeywords) ? this.leftKeywords : [])
        }
      }

      this.$store.dispatch('adviceCluster/openTemplateModal', {
        mode: TEMPLATE_MODAL_MODE.report,
        initialTree,
        initialFileName,
        showSummaryOptions: !options.hideSummaryOptions,
        // 仅任务队列来源携带 qdNeedObj；弹窗据此判断 zhaiyao_type === 'sww' 时禁用左侧区域
        qdNeedObj: fromTaskQueue ? this.taskQueueQdNeedObj : {}
      })
    },

    /* ==================== 生成报告弹窗提交（消费 store 载荷） ==================== */
    async handleTemplateGenerate(payload) {
      this.$store.dispatch('adviceCluster/clearTemplateGenerate')

      const option = payload.selectedOption ? String(payload.selectedOption) : ''
      if (!validReportOptions.has(option)) {
        this.showAlert('请选择有效的生成方式')
        return
      }
      // 「十五五报告」两种来源：
      //   1. 直接生成（result 表格入口，走 type '3'）；
      //   2. 从任务队列十五五汇总要点继续生成（走 type '2'）；
      // 其他汇总要点（非十五五）不允许选该选项。
      if (option === ReportOption.reportFifteenFive && this.generateReportFromTaskQueue) {
        const isSwwSummaryTask = String((this.taskQueueQdNeedObj && this.taskQueueQdNeedObj.zhaiyao_type) || '') === 'sww'
        if (!isSwwSummaryTask) {
          this.showAlert('请选择有效的生成方式')
          return
        }
      }
      const tree = Array.isArray(payload.tree) ? payload.tree : []

      if (this.generateReportFromTaskQueue) {
        this.$store.dispatch('adviceCluster/closeTemplateModal')
        this.submitTaskReportGenerate(option, payload, tree)
        return
      }

      let selected = this.selectedRows
      if (this.isAll) {
        // 全选开关开启：记录未选中的 uniqueId，读取全量检索数据筛除未选中，其余即全部选中
        const allRows = await this.fetchAllRowsForReport()
        if (!allRows) return
        const unselectedKeys = new Set(
          (this.unselectedUniqueIds || []).map(value => String(value))
        )
        const pickRowKey = row => {
          if (!row) return ''
          const uid = row.uniqueId
          if (uid !== undefined && uid !== null && uid !== '') return String(uid)
          return row.id !== undefined && row.id !== null ? String(row.id) : ''
        }
        selected = allRows.filter(row => {
          const key = pickRowKey(row)
          if (!key) return true
          if (row.disabled) return false
          return !unselectedKeys.has(key)
        })
      }
      if (!selected.length) {
        this.showAlert('请先勾选要生成汇总/报告的记录')
        return
      }
      if (tree.length) {
        this.$store.dispatch('template/saveTemplate', {
          tree,
          words: TreeHelper.collectNodeNames(tree)
        })
      }
      this.$store.dispatch('adviceCluster/closeTemplateModal')

      if (summaryOptions.has(option)) this.submitSummaryGenerate(option, tree, selected, payload)
      else this.submitReportGenerate(option, payload, tree, selected)
    },
    /** 全选模式生成报告：调用搜索接口拉取当前检索条件下的全量数据 */
    async fetchAllRowsForReport() {
      try {
        const rows = await this.$store.dispatch('adviceCluster/fetchAllClusterResults')
        return Array.isArray(rows) ? rows : []
      } catch (err) {
        this.showAlert('获取全量检索数据失败，请稍后重试')
        return null
      }
    },
    /**
     * 按分类汇总原文内容（type '1'）：三个选项以 aiObj.zhaiyao_type 区分，
     * 依次为建议库 jianyi / 十五五 sww / 预算库 yusuan。
     * 「切分要点」（aiObj.isQfyd，布尔值）只在「按当前分类体系输出」下携带。
     */
    submitSummaryGenerate(option, tree, selected, payload) {
      const zhaiyaoType = summaryZhaiyaoTypeMap[option] || ''
      const word = Array.from(new Set(TreeHelper.collectLeafNames(tree)))
      const allUniqueIds = this.collectSelectedUniqueIds(selected)
      const qdNeedObj = tree.length
        ? { words: word, tree, zhaiyao_type: zhaiyaoType, all_uniqueIds: allUniqueIds, time: this.estimateTaskTime(selected.length, 3) }
        : { words: word, zhaiyao_type: zhaiyaoType, all_uniqueIds: allUniqueIds, time: this.estimateTaskTime(selected.length, 4) }
      const aiObj = {
        word,
        all_uniqueIds: allUniqueIds,
        zhaiyao_type: zhaiyaoType,
        ...this.taskAiParams
      }
      if (option === ReportOption.summaryCurrent) {
        aiObj.isQfyd = Boolean(payload && payload.isQfyd)
      }

      this.addHistory('分类要点汇总', '使用模板目录结构提交分类要点汇总生成')
      taskQuery(this.userId)
        .then(res => {
          if ((res.data || []).some(item => item.status === taskStatus.running)) {
            this.showAlert('当前已存在正在执行的任务，请点击任务队列进行查看')
            return
          }
          return searchZFZhaiyao({
            userId: this.userId,
            aiObj,
            type: '1',
            qdNeedObj
          })
            .then(r => {
              if (r.code === apiCode.ok) this.$alert(r.data)
              else if (r.code === apiCode.conflict) this.showAlert(r.message)
              else this.showAlert(r.data)
            })
            .catch(() => this.showAlert('分类要点汇总生成失败'))
        })
        .catch(() => {})
    },
    /**
     * 输出分析报告（type '3'）：默认模板输出＝正常生成分析报告（aiObj.type=minzheng，不带单位参数），
     * 摘报＝aiObj.type=zhaibao，十五五报告＝aiObj.type=sww（preset_subtopics 为空、qdNeedObj 带 zhaiyao_type='sww'），
     * 代表团/承办单位＝分析报告下增加对应单位参数（显示名）
     */
    submitReportGenerate(option, payload, tree, selected) {
      const words = TreeHelper.collectNodeNames(tree)
      const isFifteenFive = option === ReportOption.reportFifteenFive
      const allUniqueIds = this.collectSelectedUniqueIds(selected)
      const qdNeedObj = tree.length
        ? { words, tree, all_uniqueIds: allUniqueIds, time: this.estimateTaskTime(selected.length, 8) }
        : { words, all_uniqueIds: allUniqueIds, time: this.estimateTaskTime(selected.length, 10) }
      if (isFifteenFive) qdNeedObj.zhaiyao_type = 'sww'
      const extraParam = this.buildUnitParam(option, payload)
      const presetSubtopics = isFifteenFive
        ? {}
        : ReportBuilder.buildPresetSubtopics(TreeHelper.treeToInputs(tree))
      const reportType = reportAiTypeMap[option] || defaultReportAiType

      this.addHistory('生成分析报告', `按${reportLabels[option] || ''}模板生成分析报告`)
      taskQuery(this.userId)
        .then(res => {
          if ((res.data || []).some(item => item.status === taskStatus.running)) {
            this.showAlert('当前已存在正在执行的任务，请点击任务队列进行查看')
            return
          }
          return searchZFZhaiyao({
            userId: this.userId,
            aiObj: {
              all_uniqueIds: allUniqueIds,
              preset_subtopics: presetSubtopics,
              type: reportType,
              ...extraParam,
              ...this.taskAiParams
            },
            type: '3',
            qdNeedObj
          })
            .then(r => {
              if (r.code === apiCode.ok) this.$alert(r.data)
              else this.showAlert(r.data)
            })
            .catch(() => this.showAlert('分析报告生成失败'))
        })
        .catch(() => {})
    },
    /** 从任务队列继续生成分析报告（type '2'）：数据源为已取回的任务结果 */
    submitTaskReportGenerate(option, payload, tree) {
      const recordCount = this.jljgzsData.length
      const isFifteenFive = option === ReportOption.reportFifteenFive
      // 沿用所查看汇总要点的数据快照中的 all_uniqueIds
      const sourceAllUniqueIds = this.taskQueueQdNeedObj && Array.isArray(this.taskQueueQdNeedObj.all_uniqueIds)
        ? this.taskQueueQdNeedObj.all_uniqueIds
        : []
      const qdNeedObj = tree.length
        ? { words: TreeHelper.collectNodeNames(tree), tree, all_uniqueIds: sourceAllUniqueIds, time: this.estimateTaskTime(recordCount, 4) }
        : { words: this.lastReportWords, all_uniqueIds: sourceAllUniqueIds, time: this.estimateTaskTime(recordCount, 5) }
      // 十五五报告：任务快照标记十五五，便于队列展示与后续识别
      if (isFifteenFive) qdNeedObj.zhaiyao_type = 'sww'
      const extraParam = this.buildUnitParam(option, payload)
      const presetSubtopics = isFifteenFive
        ? {}
        : ReportBuilder.buildPresetSubtopics(TreeHelper.treeToInputs(tree))
      const reportType = reportAiTypeMap[option] || defaultReportAiType

      taskQuery(this.userId)
        .then(res => {
          if ((res.data || []).some(item => item.status === taskStatus.running)) {
            this.showAlert('当前已存在正在执行的任务，请点击任务队列进行查看')
            return
          }
          return searchZFZhaiyao({
            userId: this.userId,
            aiObj: {
              data: this.jljgzsData,
              preset_subtopics: presetSubtopics,
              type: reportType,
              ...extraParam,
              ...this.taskAiParams
            },
            type: '2',
            qdNeedObj
          })
            .then(r => {
              if (r.code === apiCode.ok) this.$alert(r.data)
              else this.showAlert(r.data)
            })
            .catch(() => this.showAlert('分析报告生成失败'))
        })
        .catch(() => {})
    },
    /**
     * 生成报告入参：按来源库归类勾选数据的 uniqueId，
     * 格式为 [{ [database]: [uniqueId, ...] }]，key 取当前 database（来源库）的值。
     */
    collectSelectedUniqueIds(selected) {
      const ids = (Array.isArray(selected) ? selected : [])
        .map(item => (item ? item.uniqueId : undefined))
        .filter(id => id !== undefined && id !== null && id !== '')
      const dataBase = this.resolveReportDataBase(selected)
      return dataBase ? [{ [dataBase]: ids }] : []
    },
    /**
     * 解析报告入参使用的来源库 key：优先取左侧选中的 database（与 aiObj.database 一致），
     * 其次勾选行 data_base、当前结果集来源库、最近检索参数 data_base；不再写死默认库。
     */
    resolveReportDataBase(selected) {
      const pick = value => {
        const list = Array.isArray(value) ? value : [value]
        for (let i = 0; i < list.length; i++) {
          const raw = list[i]
          const val = raw === undefined || raw === null ? '' : String(raw).trim()
          if (val) return val
        }
        return ''
      }
      const fromDatabase = pick(this.taskAiParams && this.taskAiParams.database)
      if (fromDatabase) return fromDatabase
      const rows = Array.isArray(selected) ? selected : []
      for (let i = 0; i < rows.length; i++) {
        const matched = rows[i] ? pick(rows[i].data_base) : ''
        if (matched) return matched
      }
      const fromResult = pick(this.resultDataBase)
      if (fromResult) return fromResult
      const clusterState = (this.$store && this.$store.state && this.$store.state.adviceCluster) || {}
      const searchParams = clusterState.lastClusterSearchParams || {}
      return pick(searchParams.data_base)
    },
    estimateTaskTime(recordCount, secondsPerRecord) {
      const totalSeconds = Math.max(0, recordCount * secondsPerRecord)
      const hours = Math.floor(totalSeconds / 3600)
      const minutes = Math.floor((totalSeconds % 3600) / 60)
      const seconds = totalSeconds % 60
      return `${hours}时${minutes}分${seconds}秒`
    },
    /**
     * 报告附加参数：
     *   - 代表团/承办单位：接口只接受显示名，另一侧传空串；
     *   - 模板区分走 aiObj.type（见 reportAiTypeMap），分析报告（type '2'/'3'）不传 zhaiyao_type。
     */
    buildUnitParam(option, payload) {
      const extraParam = { delegation: '', cbdw: '' }
      if (option === ReportOption.reportDelegation && payload && payload.delegation) {
        extraParam.delegation = String(payload.delegation)
      } else if (option === ReportOption.reportUndertaker && payload && payload.cbdw) {
        extraParam.cbdw = String(payload.cbdw)
      }
      return extraParam
    },

    /* ==================== 输出列表 CSV ==================== */
    async outputRepresentatives() {
      const selected = this.selectedRows
      if (!selected.length) {
        this.showAlert('请先勾选要输出的列表记录')
        return
      }
      const isSuggestionDatabase = this.resultDataBase.includes('jianyi') || this.resultDataBase === 'jianyi'
      let positions = new Map()

      try {
        if (isSuggestionDatabase) {
          const sessions = new Map()
          selected.forEach(row => {
            if (row.session == null || row.deputyId == null) return
            const session = String(row.session)
            const deputyId = String(row.deputyId)
            if (!sessions.has(session)) sessions.set(session, new Set())
            sessions.get(session).add(deputyId)
          })
          const requestData = Array.from(sessions, ([session, ids]) => ({ session, ids: Array.from(ids) }))

          if (requestData.length) {
            const res = await searchDbInformation(requestData)
            const items = res && res.data && res.data.items
            if (!Array.isArray(items)) throw new Error('Invalid representative information response')
            items.forEach(item => {
              const session = String(item && item.session != null ? item.session : '')
              ;(Array.isArray(item && item.deputies) ? item.deputies : []).forEach(deputy => {
                if (!deputy || deputy.deputyId == null) return
                positions.set(JSON.stringify([session, String(deputy.deputyId)]), deputy.position || '')
              })
            })
          }
        }

        const headers = ['建议编号', '标题', '届次', '代表', '代表团', '承办单位信息']
        const widths = [90, 320, 90, 90, 90, 360]
        const alignments = ['center', 'left', 'center', 'center', 'center', 'left']
        if (isSuggestionDatabase) {
          headers.push('领衔代表职务')
          widths.push(320)
          alignments.push('center')
        }

        await DataExporter.exportExcel(
          selected,
          '列表信息',
          headers,
          r => {
            const values = [r.id, r.title, r.session, r.representative, r.delegation, r.cbxx]
            if (isSuggestionDatabase) {
              values.push(positions.get(JSON.stringify([String(r.session), String(r.deputyId)])) || '')
            }
            return values
          },
          { widths, alignments }
        )
        this.addHistory('输出列表', `导出列表记录${selected.length}条`)
      } catch (_) {
        this.showAlert(isSuggestionDatabase ? '代表职务信息获取或导出失败，请重试' : '列表导出失败，请重试')
      }
    },

    /* ==================== 任务队列 ==================== */
    closeTaskQueue() { this.taskQueueVisible = false },
    rwdlQuery() {
      this.refreshing = true
      this.taskQueueVisible = true
      return taskQuery(this.userId)
        .then(res => { this.taskQueueItems = res.data || [] })
        .catch(() => {})
        .finally(() => { this.refreshing = false })
    },
    onTaskViewDetail(payload) {
      this.generateReportFromTaskQueue = String(payload.type) === '1'
      this.taskQueueReportTree = this.generateReportFromTaskQueue && Array.isArray(payload.tree)
        ? TreeHelper.normalizeToTwoLevels(payload.tree)
        : []
      // 记录任务的 qdNeedObj，继续生成报告时透传给弹窗判断任务类型（sww）
      this.taskQueueQdNeedObj = payload.qdNeedObj && typeof payload.qdNeedObj === 'object'
        ? payload.qdNeedObj
        : {}
      this.zyDetail(payload.id, payload.type, payload.words)
    },
    async onTaskExport(payload) {
      if (!payload || this.detailLoading) return
      const previousViewMode = this.viewMode
      const previousSummaryType = this.currentSummaryType
      const taskType = String(payload.type)
      this.exportPreviousViewMode = previousViewMode
      this.exportPreviousSummaryType = previousSummaryType
      this.exportingTaskId = String(payload.id || '')
      try {
        await this.zyDetail(payload.id, taskType, payload.words, payload.tree, true)
      } finally {
        await this.$nextTick()
        this.exportingTaskId = ''
        this.currentSummaryType = previousSummaryType
        this.$store.commit('adviceCluster/SET_VIEW_MODE', previousViewMode)
        this.exportPreviousViewMode = null
        this.exportPreviousSummaryType = null
      }
    },
    async zyDel(id) {
      const taskId = String(id)
      if (this.deletingTaskIds.includes(taskId)) return
      this.deletingTaskIds.push(taskId)
      try {
        const res = await deleteIds([id])
        if (res.code === apiCode.ok) {
          this.$message({ message: '删除成功', type: 'success', duration: 1500 })
          await this.rwdlQuery()
        } else {
          this.$message && this.$message({ message: res.message || '删除失败', type: 'error' })
        }
      } catch (_) {
        this.$message && this.$message({ message: '删除失败', type: 'error' })
      } finally {
        this.deletingTaskIds = this.deletingTaskIds.filter(item => item !== taskId)
      }
    },
    async zyDetail(id, type, words, tree, exportAfterRender = false) {
      const seq = ++this.detailRequestSeq
      this.detailLoading = true
      this.lastReportWords = ReportBuilder.normalizeWordArray(words)
      this.currentTaskId = String(id || '')
      if (String(type) === '2' || String(type) === '3') {
        this.zsbgEditMode = false
      }
      try {
        const res = await taskIdQuery(id)
        if (seq !== this.detailRequestSeq) return
        if (res.code !== apiCode.ok) {
          this.$message && this.$message({ message: res.message || '查询任务结果失败', type: 'error' })
          return
        }
        if (!exportAfterRender) this.taskQueueVisible = false
        // 每日建议情况（type=4）：任务结果交给 DailyProposals 渲染，导出走独立逻辑
        if (String(type) === '4') {
          const result = res.data
          this.dailyProposalsResult = Array.isArray(result)
            ? result
            : (result && Array.isArray(result.data) ? result.data : [])
          this.$store.commit('adviceCluster/SET_VIEW_MODE', VIEW_MODE.dailyProposals)
          if (exportAfterRender) {
            await this.$nextTick()
            await this.exportDailyProposals()
          }
          return
        }
        this.jljgzsData = res.data?.data || []
        if (String(type) === '1') {
          this.currentSummaryType = summaryType.digest
          this.handleZhaiyaoResult(res.data?.data)
        } else {
          this.currentSummaryType = summaryType.report
          await this.renderZsbgTree(res.data?.data)
          this.$store.commit('adviceCluster/SET_VIEW_MODE', VIEW_MODE.summary)
        }
        if (exportAfterRender) {
          await this.$nextTick()
          if (String(type) === '1') this.exportSummary()
          else await this.exportOverview()
        }
      } catch (_) {
        if (seq === this.detailRequestSeq) {
          this.$message && this.$message({ message: '查询任务结果失败', type: 'error' })
        }
      } finally {
        if (seq === this.detailRequestSeq) this.detailLoading = false
      }
    },

    /* ==================== 处理汇总要点结果 ==================== */
    handleZhaiyaoResult(apiData) {
      const list = SummaryFormatter.normalizeZhaiyaoList(apiData || [])
      this.zhaiyaoData = list
      this.summaryContent = SummaryFormatter.formatZhaiyaoText(list)
      this.currentSummaryType = summaryType.digest
      this.$store.commit('adviceCluster/SET_VIEW_MODE', VIEW_MODE.summary)
      this.$store.commit('adviceCluster/CLEAR_CITATION')
      if (!list.length) this.showAlert('汇总要点无数据')
    },

    /* ==================== 分析报告 ==================== */
    async renderZsbgTree(payload, skipApiLoad = false) {
      const tree = TreeHelper.extractTreeFromPayload(payload)
      this.zsbgEditableTree = EditableReportStore.cloneTree(tree)
      let edits = {}
      if (!skipApiLoad && this.currentTaskId) {
        try {
          const res = await getNewResult(this.currentTaskId)
          if (res.code === apiCode.ok && res.data) edits = typeof res.data === 'object' ? res.data : {}
        } catch (_) {}
      }
      this.zsbgLocalEdits = edits
      EditableReportStore.applyEditsToTree(this.zsbgEditableTree, this.zsbgLocalEdits)
      this.renderFlattenedTree()
      this.$store.commit('adviceCluster/CLEAR_CITATION')
    },
    renderFlattenedTree() {
      this.zsbgRenderNodes = TreeHelper.flattenTree(this.zsbgEditableTree, {
        normalizeContent: ReportBuilder.normalizeContent,
        appendCountSuffix: ReportBuilder.appendCountSuffix,
        buildCountTableNode: (count, level) => ReportBuilder.buildCountTableNode(count, level),
        buildChartNode: (otherItem, level, name, idx) => ReportBuilder.buildChartNode(otherItem, level, name, idx),
        toContentHtml: text => ReportBuilder.toContentHtml(text, v => String(v || ''))
      })
    },
    toggleZsbgEditMode() { this.zsbgEditMode = !this.zsbgEditMode },
    handleZsbgFieldBlur(payload) {
      if (!payload) return
      const evt = payload.event
      const nd = payload.node
      if (!this.zsbgEditMode || !evt || !nd || !nd.editableMeta) return
      if (!EditableReportStore.canEditMeta(nd.editableMeta)) return
      const text = EditableReportStore.normalizeEditorText(evt.target && evt.target.innerText)
      const updated = EditableReportStore.updateTreeField(this.zsbgEditableTree, nd.editableMeta, text)
      if (!updated) return
      this.zsbgLocalEdits = EditableReportStore.setFieldValue(
        this.zsbgLocalEdits,
        nd.editableMeta.keyId,
        nd.editableMeta.field,
        text
      )
      this.renderFlattenedTree()
    },
    async saveLocalZsbgEdits() {
      if (!this.currentTaskId) {
        this.$message({ type: 'warning', message: '无任务 ID，无法保存' })
        return
      }
      try {
        const res = await updateResult({
          taskId: this.currentTaskId,
          userId: this.userId,
          resultData: { ...this.zsbgLocalEdits }
        })
        if (res.code === apiCode.ok) {
          this.zsbgEditMode = false
          this.$message({ type: 'success', message: '已保存到服务器，编辑模式已关闭' })
        } else {
          this.$message({ type: 'error', message: res.message || '保存失败' })
        }
      } catch (_) {
        this.$message({ type: 'error', message: '保存异常' })
      }
    },
    async resetLocalZsbgEdits() {
      try {
        await this.$confirm('确定要重置所有编辑吗？重置后将清空所有已保存的编辑内容，恢复为原始报告。', '确认重置', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
      } catch (_) {
        return
      }
      this.zsbgLocalEdits = {}
      this.zsbgEditMode = false
      if (this.currentTaskId) {
        try {
          await updateResult({ taskId: this.currentTaskId, userId: this.userId, resultData: {} })
        } catch (_) {}
      }
      await this.renderZsbgTree(this.jljgzsData, true)
      this.$message({ type: 'success', message: '已清空编辑并恢复当前报告' })
    },

    /* ==================== 导出汇总要点 ==================== */
    exportSummary() {
      DataExporter.exportSummaryDoc({
        rootEl: this.$el,
        zhaiyaoData: this.zhaiyaoData,
        summaryContent: this.summaryContent,
        title: '',
        isDuplicateBigtitle: SummaryFormatter.isDuplicateBigtitle,
        convertToChineseNumeral: SummaryFormatter.convertToChineseNumeral,
        formatSummaryCountText: SummaryFormatter.formatCountText,
        formatSummaryParagraph: (arr, sections, i) =>
          SummaryFormatter.formatParagraph(arr, SummaryFormatter.parseExactWordList(''), sections, i),
        addHistory: (t, c) => this.addHistory(t, c),
        showAlert: this.showAlert
      })
    },

    /* ==================== 导出分析报告 ==================== */
    async exportOverview() {
      await DataExporter.exportOverviewReport({
        renderNodes: this.zsbgRenderNodes,
        captureChartImage: async idx => {
          const wrap = this.$el && this.$el.querySelector(`.zsbg-chart-block[data-export-chart-index="${idx}"]`)
          return this.captureChartImageFromWrap(wrap)
        },
        addHistory: (t, c) => this.addHistory(t, c),
        showAlert: this.showAlert
      })
    },

    /* ==================== 导出每日建议情况（独立逻辑） ==================== */
    async exportDailyProposals() {
      const view = this.$refs.dailyProposals
      if (!view || typeof view.getExportData !== 'function') {
        this.showAlert('暂无每日建议情况数据可导出')
        return
      }
      const exportData = view.getExportData()
      await DataExporter.exportDailyProposalsReport({
        title: exportData.title,
        introParagraphs: exportData.introParagraphs,
        renderNodes: exportData.nodes,
        captureChartImage: async idx => {
          const root = view.$el
          const wrap = root && root.querySelector(`.dp-chart-block[data-export-chart-index="${idx}"]`)
          return this.captureChartImageFromWrap(wrap)
        },
        addHistory: (t, c) => this.addHistory(t, c),
        showAlert: this.showAlert
      })
    },

    /** 从图表容器 DOM 捕获 ECharts 图片（分析报告 / 每日建议情况导出共用） */
    async captureChartImageFromWrap(wrap) {
      if (!wrap) return null
      await this.$nextTick()
      await new Promise(resolve => window.requestAnimationFrame(() => window.requestAnimationFrame(resolve)))
      const chartDom = wrap.querySelector('.chart-canvas') || wrap.querySelector('[ref="chartRef"]')
      if (!chartDom) return null
      let instance = echarts.getInstanceByDom(chartDom)
      if (!instance) {
        const anyCanvas = chartDom.querySelector('canvas') || wrap.querySelector('canvas')
        if (anyCanvas && anyCanvas.parentElement) instance = echarts.getInstanceByDom(anyCanvas.parentElement)
      }
      if (instance) {
        instance.dispatchAction({ type: 'downplay' })
        instance.dispatchAction({ type: 'hideTip' })
        await new Promise(resolve => window.setTimeout(resolve, 16))
        instance.resize()
        const base64 = instance.getDataURL({ type: 'png', pixelRatio: 3, backgroundColor: '#fff', excludeComponents: ['toolbox'] })
        if (base64 && base64.length > 50) {
          const rawWidth = instance.getWidth() || chartDom.offsetWidth || 600
          const rawHeight = instance.getHeight() || chartDom.offsetHeight || 320
          const enhanced = await this.enhanceChartImage(base64)
          if (enhanced) {
            return { imageDataUrl: enhanced.dataUrl || enhanced, width: enhanced.width || rawWidth, height: enhanced.height || rawHeight }
          }
          return { imageDataUrl: base64, width: rawWidth, height: rawHeight }
        }
      }
      const canvas = wrap.querySelector('canvas')
      if (canvas && canvas.toDataURL) {
        const url = canvas.toDataURL('image/png')
        if (url && url.length > 50) {
          const rect = canvas.getBoundingClientRect ? canvas.getBoundingClientRect() : { width: 0, height: 0 }
          return {
            imageDataUrl: url,
            width: Math.round(rect.width) || canvas.width || 600,
            height: Math.round(rect.height) || canvas.height || 320
          }
        }
      }
      return null
    },
    enhanceChartImage(base64) {
      if (!base64) return Promise.resolve(null)
      return new Promise(resolve => {
        const img = new Image()
        img.onload = () => {
          try {
            const borderPx = 2
            const padding = 8
            const cvs = document.createElement('canvas')
            cvs.width = img.width + 2 * (borderPx + padding)
            cvs.height = img.height + 2 * (borderPx + padding)
            const ctx = cvs.getContext('2d')
            if (!ctx) {
              resolve(null)
              return
            }
            ctx.fillStyle = '#ffffff'
            ctx.fillRect(0, 0, cvs.width, cvs.height)
            ctx.strokeStyle = '#999'
            ctx.lineWidth = borderPx
            ctx.strokeRect(borderPx / 2, borderPx / 2, cvs.width - borderPx, cvs.height - borderPx)
            ctx.drawImage(img, borderPx + padding, borderPx + padding, img.width, img.height)
            resolve({ dataUrl: cvs.toDataURL('image/png'), width: cvs.width, height: cvs.height })
          } catch (_) {
            resolve(null)
          }
        }
        img.onerror = () => resolve(null)
        img.src = base64
      })
    },

    /* ==================== 标签弹框 ==================== */
    closeBqTreeModal() { this.bqTreeVisible = false },
    /** 点击操作列「标签」打开标签弹框（仅建议库可用） */
    openTagSearch(item) {
      if (!this.isSuggestionDatabase) return
      if (!item || item.id === undefined || item.id === null) return
      this.tagAssignBatch = false
      this.tagTargetRow = item
      this.tagAssignVisible = true
    },
    /** 点击「批量标签」：勾选多条数据后打开标签弹框，保存后统一打入标签 */
    openBatchTagAssign() {
      if (!this.isSuggestionDatabase || this.tagSaving) return
      if (!this.selectedRows.length) {
        this.showAlert('请先勾选要打标签的数据')
        return
      }
      this.tagAssignBatch = true
      this.tagTargetRow = null
      this.tagAssignVisible = true
    },
    /** 关闭标签弹框并清理当前目标状态 */
    closeTagAssign() {
      this.tagAssignVisible = false
      this.tagTargetRow = null
      this.tagAssignBatch = false
    },
    /** 按行与弹框载荷构造一条待保存标签记录 */
    buildTagSaveItem(row, payload) {
      return {
        rowId: row.id,
        taskId: row.taskId !== undefined && row.taskId !== null ? row.taskId : '',
        adviceId: row.uniqueId !== undefined && row.uniqueId !== null ? row.uniqueId : '',
        type: payload.type,
        tag1: payload.tag1 || '',
        tag2: payload.tag2 || '',
        tag3: payload.tag3 || '',
        date: this.formatTagDate()
      }
    },
    /** 把保存后的标签同步到行数据，便于再次打开弹框回显 */
    syncRowTag(row, savedItem) {
      row.type = savedItem.type
      row.tag1 = savedItem.tag1
      row.tag2 = savedItem.tag2
      row.tag3 = savedItem.tag3
    },
    /** 标签弹框保存：单行记录标签并选中当前行；批量则写入所有勾选行后直接调用打入标签 */
    onTagSave(tags) {
      const payload = tags || {}
      if (this.tagAssignBatch) {
        const rows = this.selectedRows
        if (!rows.length) {
          this.closeTagAssign()
          return
        }
        const nextMap = { ...this.tagSaveMap }
        rows.forEach(row => {
          const savedItem = this.buildTagSaveItem(row, payload)
          nextMap[row.id] = savedItem
          this.syncRowTag(row, savedItem)
        })
        this.tagSaveMap = nextMap
        if (Array.isArray(payload.treeData)) {
          this.tagCategoryTree = payload.treeData
        }
        this.closeTagAssign()
        // 保存后直接调用「打入标签」
        this.submitTagTask()
        return
      }
      const row = this.tagTargetRow
      if (!row) return
      const savedItem = this.buildTagSaveItem(row, payload)
      this.tagSaveMap = { ...this.tagSaveMap, [row.id]: savedItem }
      this.syncRowTag(row, savedItem)
      if (Array.isArray(payload.treeData)) {
        this.tagCategoryTree = payload.treeData
      }
      // 保存后选中当前数据
      if (!this.selectedIds.includes(row.id)) {
        this.onUpdateSelectedIds([...this.selectedIds, row.id])
      }
      this.closeTagAssign()
    },
    /** 当前登录用户名 */
    resolveUserName() {
      try {
        const info = JSON.parse(localStorage.getItem('userInfo') || '{}') || {}
        return info.user_name || info.userName || info.realName || info.name || ''
      } catch (_) {
        return ''
      }
    },
    /** 当前时间格式：2026/12/16 17:59 */
    formatTagDate(date = new Date()) {
      const pad = num => String(num).padStart(2, '0')
      return `${date.getFullYear()}/${pad(date.getMonth() + 1)}/${pad(date.getDate())} ${pad(date.getHours())}:${pad(date.getMinutes())}`
    },
    /** 点击「打入标签」：提交已保存的标签数据到 task/tagTaskSave */
    async submitTagTask() {
      if (!this.isSuggestionDatabase || this.tagSaving) return
      const savedItems = this.selectedIds
        .map(id => this.tagSaveMap[id])
        .filter(Boolean)
      // date 统一取点击「打入标签」时的当前时间，避免使用旧的/空的时间
      const submitDate = this.formatTagDate()
      const list = savedItems.map(item => ({
        adviceId: item.adviceId,
        type: item.type,
        tag1: item.tag1,
        tag2: item.tag2,
        tag3: item.tag3
      }))
      if (!list.length) {
        this.showAlert('请先对选中的数据通过操作列「标签」保存标签')
        return
      }
      try {
        await this.$confirm(`当前选中 ${list.length} 条数据，确定打入标签吗？`, '提示', {
          confirmButtonText: '确定',
          cancelButtonText: '取消',
          type: 'warning'
        })
      } catch (_) {
        return
      }
      // taskId 与 list 同级：取选中行所带的任务 taskId（标签检索「查看」带入）
      const taskId = savedItems
        .map(item => item.taskId)
        .find(value => value !== undefined && value !== null && value !== '') || ''
      const params = {
        userName: this.resolveUserName(),
        taskId,
        date: submitDate,
        treeData: this.tagCategoryTree || [],
        list
      }
      this.tagSaving = true
      try {
        const res = await tagTaskSave(params)
        if (res && res.code === apiCode.ok) {
          this.$message && this.$message({ message: (res && (res.data)) || '打入标签成功', type: 'success' })
          this.tagSaveMap = {}
        } else {
          this.$message && this.$message({ message: (res && (res.message || res.msg)) || '标签保存失败', type: 'error' })
        }
      } catch (_) {
        this.$message && this.$message({ message: '标签保存失败', type: 'error' })
      } finally {
        this.tagSaving = false
      }
    },

    /* ==================== 开发调试 ==================== */
    /**
     * 渲染本地测试页传入的数据：
     *   - summary：汇总要点，走 handleZhaiyaoResult 规范化后渲染 SummaryReportView
     *   - report ：分析报告，走 showLocalReport 渲染 OverviewReportView
     */
    renderLocalTestData(payload) {
      if (!payload || !Array.isArray(payload.data) || !payload.data.length) return
      const data = payload.data
      this.taskQueueVisible = false
      this.$store.commit('adviceCluster/CLEAR_CITATION')
      this.jljgzsData = data
      if (payload.type === 'report') {
        this.showLocalReport(data)
      } else {
        this.handleZhaiyaoResult(data)
      }
    },
    /** 用本地数据直接渲染分析报告视图，跳过编辑数据接口 */
    showLocalReport(data) {
      this.jljgzsData = Array.isArray(data) ? data : []
      this.currentTaskId = ''
      this.zsbgEditMode = false
      this.zsbgLocalEdits = {}
      this.currentSummaryType = summaryType.report
      this.$store.commit('adviceCluster/CLEAR_CITATION')
      this.$store.commit('adviceCluster/SET_VIEW_MODE', VIEW_MODE.summary)
      this.renderZsbgTree(this.jljgzsData, true)
    }
  }
}
</script>

<style scoped>
.right-container {
  width: 55%;
  height: 100%;
  padding: 0 19px;
  overflow: hidden;
  display: flex;
  flex-direction: column;
  position: relative;
  min-height: 0;
}

.right-container .result-panel {
  flex: 1;
  display: flex;
  flex-direction: column;
  min-height: 0;
  padding: 0;
}

.action-bar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-shrink: 0;
}

.action-row {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
}

.action-row .btn {
  margin-right: 8px;
}

/* 全选开关 */
.select-all-switch {
  display: inline-flex;
  align-items: center;
  margin-right: 8px;
  font-size: 12px;
  color: #4d4d4d;
}
.switch-toggle {
  display: inline-flex;
  align-items: center;
  padding: 0;
  border: 0;
  background: transparent;
  cursor: pointer;
}
.switch-track {
  position: relative;
  display: inline-block;
  width: 34px;
  height: 18px;
  border-radius: 9px;
  background: #c0c4cc;
  transition: background-color 0.2s;
}
.switch-thumb {
  position: absolute;
  top: 2px;
  left: 2px;
  width: 14px;
  height: 14px;
  border-radius: 50%;
  background: #fff;
  box-shadow: 0 1px 2px rgba(0, 0, 0, 0.2);
  transition: transform 0.2s;
}
.switch-toggle.is-open .switch-track {
  background: var(--primary-red, #c9190b);
}
.switch-toggle.is-open .switch-thumb {
  transform: translateX(16px);
}
.switch-text {
  margin-left: 4px;
  font-size: 12px;
  color: #666;
}
.switch-toggle.is-open .switch-text {
  color: var(--primary-red, #c9190b);
}

.result-header {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  margin-bottom: 10px;
  font-size: 12px;
  color: var(--text-color);
}

.result-header .btn {
  margin-left: 8px;
  margin-top: 6px;
}

.detail-header-actions {
  display: flex;
  align-items: center;
}

.detail-header-actions .btn {
  margin-right: 8px;
}

.right-container .result-content {
  flex: 1;
  min-height: 0;
  overflow-y: auto;
  display: flex;
  flex-direction: column;
}

.task-export-rendering {
  opacity: 0;
  pointer-events: none;
}

.back-top-btn {
  position: absolute;
  bottom: 16px;
  right: 20px;
  padding: 10px 14px;
  border-radius: 20px;
  background: rgba(201, 25, 11, 0.15);
  color: var(--primary-red);
  border: 1px solid rgba(201, 25, 11, 0.25);
  cursor: pointer;
  font-size: 12px;
  z-index: 20;
  transition: all 0.2s ease;
}

.back-top-btn:hover {
  background: var(--primary-red);
  color: #fff;
  border-color: var(--primary-red);
}

.important-file-right-view {
  height: 100%;
  display: flex;
  flex-direction: column;
  padding: 16px;
  box-sizing: border-box;
}
.important-file-right-title {
  flex-shrink: 0;
  margin-bottom: 12px;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}
.important-file-right-content {
  flex: 1;
  min-height: 0;
  overflow: auto;
  padding: 16px;
  border: 1px solid #e8e8e8;
  background: #fff;
  font-size: 14px;
  line-height: 1.8;
}
:deep(.detail-exact-word) { color: red; font-weight: 600; }
:deep(.summary-rep-meta) { color: #c9190b; }
:deep(.summary-rep-distinguish) { color: green; }
:deep(.summary-exact-word) { color: red; font-weight: 500; }
:deep(.summary-yuanwen-word) {
  color: blue;
  font-weight: 400;
}

.preview-mask {
  position: fixed;
  inset: 0;
  background: rgba(0, 0, 0, 0.35);
  opacity: 0;
  visibility: hidden;
  transition: all 0.2s ease;
  z-index: 1999;
}
.preview-mask.show {
  opacity: 1;
  visibility: visible;
}
.preview-modal {
  position: fixed;
  left: 50%;
  top: 50%;
  width: min(1100px, 82vw);
  height: min(820px, 82vh);
  background: #fff;
  border-radius: 12px;
  box-shadow: 0 20px 60px rgba(0, 0, 0, 0.2);
  transform: translate(-50%, -50%) scale(0.96);
  opacity: 0;
  visibility: hidden;
  transition: all 0.2s ease;
  z-index: 2000;
  overflow: hidden;
}
.preview-modal.show {
  opacity: 1;
  visibility: visible;
  transform: translate(-50%, -50%) scale(1);
}
.preview-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  height: 52px;
  padding: 0 20px;
  border-bottom: 1px solid #e8eaef;
  background: #f7f9fc;
}
.preview-title {
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}
.preview-header-actions {
  display: flex;
  align-items: center;
}
.preview-header-actions > * {
  margin-left: 10px;
}
.preview-header-actions > *:first-child {
  margin-left: 0;
}
.preview-download {
  border: 1px solid #d9d9d9;
  background: #fff;
  color: #606266;
  border-radius: 4px;
  padding: 4px 10px;
  font-size: 12px;
  cursor: pointer;
}
.preview-download:hover {
  color: #409eff;
  border-color: #a0cfff;
}
.preview-close {
  font-size: 28px;
  color: #909399;
  cursor: pointer;
  line-height: 1;
}
.preview-body {
  width: 100%;
  height: calc(100% - 52px);
  background: #fff;
}
.preview-body >>> table,
.preview-body >>> td,
.preview-body >>> th {
  border: 1px solid #ccc !important;
  border-collapse: collapse !important;
  padding: 6px 10px;
}

.result-header .btn {
  margin-left: 8px;
}

/* ---- 每日建议情况弹窗（沿用重要文件弹窗风格） ---- */
.daily-proposal-mask {
  position: fixed;
  inset: 0;
  z-index: 1998;
  background: rgba(0, 0, 0, 0.35);
}
.daily-proposal-modal {
  position: fixed;
  z-index: 1999;
  left: 50%;
  top: 20%;
  width: min(480px, calc(100vw - 40px));
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.22);
}
.daily-proposal-header {
  position: relative;
  height: 52px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  padding: 0 52px 0 20px;
  border-bottom: 1px solid #e8e8e8;
}
.daily-proposal-title {
  flex: 1;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}
.daily-proposal-close {
  position: absolute;
  right: 16px;
  top: 50%;
  transform: translateY(-50%);
  width: 28px;
  height: 28px;
  padding: 0;
  border: none;
  background: transparent;
  font-size: 26px;
  line-height: 26px;
  color: #999;
  cursor: pointer;
}
.daily-proposal-close:hover {
  color: var(--primary-red);
}
.daily-proposal-body {
  padding: 26px 32px 8px;
}
.daily-proposal-row {
  display: flex;
  align-items: center;
  margin-bottom: 20px;
}
.daily-proposal-label {
  width: 64px;
  flex-shrink: 0;
  padding-right: 10px;
  box-sizing: border-box;
  font-size: 14px;
  color: #444;
  text-align: right;
}
.daily-proposal-control {
  flex: 1;
  min-width: 0;
}
.daily-proposal-modal :deep(.el-input__inner) {
  height: 32px;
  line-height: 32px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  font-size: 13px;
  color: var(--text-color);
}
.daily-proposal-modal :deep(.el-input__icon) {
  line-height: 32px;
}
.daily-proposal-modal :deep(.el-date-editor.el-input) {
  width: 100%;
}
.daily-proposal-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 12px 24px 16px;
  border-top: 1px solid #e8e8e8;
}
.daily-proposal-footer .btn {
  margin-left: 10px;
  min-width: 64px;
}
</style>
