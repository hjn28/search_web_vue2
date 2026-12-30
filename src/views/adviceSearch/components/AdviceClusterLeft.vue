<template>
  <div class="left-container" ref="leftContainer">
    <!-- ======== 引文替换视图（右侧点击引文进入） ======== -->
    <CitationView
      v-if="citationVisible"
      :citation-data="citationData"
      :active-key-id="activeKeyId"
      @close-citation="closeCitation"
    />

    <!-- ======== 正常主面板 ======== -->
    <template v-else>
      <div class="left-scroll-area" ref="leftScrollArea">
        <!-- ---- 顶部：选定分析的范围 ---- -->
        <FilterConditions
          ref="filterConditions"
          :categories="categories"
          :budget-exact-words="budgetExactWords"
          :show-header-actions="false"
          :external-selected-keywords="selectedKeywords"
          :external-selected-segment-contents="selectedSegmentContents"
          :fuzzy-words="mergedFuzzyWords"
          :warehouse-labels="warehouseFiles"
          @search="runClusterSearch"
          @reset="resetLeftFilters"
          @category-change="onFilterCategoryChange"
          @advise-search="openAdviseSearchDialog"
          @update:exact-word="filterExactWord = $event"
          @update:fuzzy-word="filterFuzzyWord = $event"
        />

        <!-- ---- 中部：构建分析的分类体系 ---- -->
        <div class="panel">
          <div class="section-title category-section-title">
            <span>构建分析的分类体系</span>
            <div class="section-actions section-actions-compact">
              <div class="action-stack">
                <button class="btn btn-outline btn-sm" @click="openWordTemplateModal">上传分类模板</button>
                <a
                  class="template-download-link"
                  :href="directoryTemplateUrl"
                  download="文档目录解析上传模板.docx"
                >模板下载</a>
              </div>
              <button class="btn btn-outline btn-sm" @click="assistExpanded = !assistExpanded">辅助分类构建</button>
              <div class="action-stack">
                <!-- 分类体系有值才可上传；上传成功后原按钮宽度内展示文件名 -->
                <button
                  v-if="!studyFileName"
                  class="btn btn-outline btn-sm study-upload-btn"
                  :disabled="!canUploadStudy || studyUploading"
                  @click="pickStudyFile"
                >
                  {{ studyUploading ? '上传中...' : '上传分类学习资料' }}
                </button>
                <div v-else class="study-file-chip" :title="studyFileName">
                  <span class="study-file-name">{{ studyFileName }}</span>
                  <button type="button" class="study-file-close" title="关闭" @click.stop="clearStudyFile">×</button>
                </div>
                <a
                  class="template-download-link"
                  :href="studyTemplateUrl"
                  download="学习资料上传模板.docx"
                >模板下载</a>
              </div>
              <!-- 修改：拆分固定文本与滚动文本 -->
              <button class="btn btn-outline btn-sm marquee-btn" @click="importantFileUpload">
                <span class="marquee-fixed">重要文件</span>
                <template v-if="importantFiles.length">
                  <span class="marquee-fixed"> | </span>
                  <div class="marquee-wrap" :title="importantFiles[0].name">
                    <div class="marquee-content">
                      <span class="marquee-text">{{ importantFiles[0].name }}</span>
                      <!-- 复制一份文本，用来实现无缝衔接 -->
                      <span class="marquee-text">{{ importantFiles[0].name }}</span>
                    </div>
                  </div>
                </template>
              </button>
            </div>
          </div>

          <!-- 分类体系内部下方内容（模板输入区 / 辅助构建 / 输入与分类选择）：左右间距 30px -->
          <div class="category-build-wrap">
            <div class="category-template-card">
              <!-- 模板已上传：只读树展示 -->
              <div v-if="templateModeActive && flatWordTree.length" class="word-tree-items category-template-tree">
                <div
                  v-for="node in flatWordTree"
                  :key="node.id"
                  class="word-tree-node"
                  :style="{ paddingLeft: node.depth * 20 + 'px' }"
                >
                  <span class="word-tree-label">{{ node.name }}</span>
                </div>
              </div>
              <!-- 未上传模板：文本输入 -->
              <template v-else>
                <textarea
                  v-model="filterSemiFuzzyWord"
                  class="optional-select dual-text-input category-template-input"
                  placeholder=""
                  :disabled="studyUploading"
                />
                <div v-if="!filterSemiFuzzyWord" class="category-template-hint">
                  <div>1. 单层分类可直接输入此框。</div>
                  <div>2. 多层分类可点击“上传分类模板”上传。</div>
                  <div>3. 点击“辅助分类构建”可查询政策文件，将有关文件要点输入此框构建分类体系。</div>
                  <div>4. 点击“上传分类学习资料”，提供分类释义、政策文件及历史分析报告，支撑大模型深度学习理解分类逻辑。</div>
                  <div>5. 点击“重要文件”可查询相关重要文件，将有关文件要点输入此框构建分类体系。</div>
                </div>
                <button class="textarea-expand-btn" title="放大" @click="openEditor('semi')">⤢</button>
              </template>
            </div>

            <div v-show="assistExpanded" class="keyword-search-box">
              <div class="keyword-search-title">输入与分类相关的关键词：</div>
              <div class="textarea-with-expand keyword-textarea-wrap" style="position: relative">
                <textarea v-model="keywordInput" class="text-input keyword-text-input" placeholder="请输入词或句"></textarea>
                <button class="textarea-expand-btn" title="放大" @click="openEditor('word')">⤢</button>
              </div>
              <div class="keyword-search-actions">
                <button class="btn btn-outline btn-sm" :disabled="!canExpand" @click="runExpandSearch">查询</button>
                <button class="btn btn-outline btn-sm" :disabled="!expandResults.length" @click="showExpandResults">
                  查看结果
                </button>
              </div>
            </div>
          </div>
        </div>

        <!-- ---- 底部：分析材料入库区（文件库） ---- -->
        <div v-if="isShowZlsc" class="panel">
          <div class="section-title"><span>分析材料入库区</span></div>
          <div class="warehouse-upload-wrap">
            <div class="optional-row warehouse-upload-row">
              <div class="optional-item">
                <label class="optional-label scxxzl">文件库：</label>
                <select
                  v-model="activeLibraryId"
                  class="optional-select warehouse-library-select"
                  :disabled="warehouseUploading"
                >
                  <option value="">请选择文件库</option>
                  <option v-for="lib in fileLibraries" :key="lib.id" :value="lib.value">{{ lib.label }}</option>
                </select>
              </div>
              <div class="optional-item">
                <button
                  class="btn btn-outline btn-sm"
                  :disabled="warehouseUploading"
                  @click="addFileLibrary"
                >添加文件库</button>
                <button
                  class="btn btn-outline btn-sm"
                  :disabled="!activeLibrary || warehouseUploading"
                  @click="pickWarehouseFiles"
                >
                  {{ warehouseUploading ? '上传中...' : '上传文件' }}
                </button>
              </div>
            </div>

            <!-- 批量上传：点击上传按钮多选 / 拖拽多个文件加入待上传列表，再点击「开始上传」并发上传 -->
            <div
              class="warehouse-drop-zone"
              :class="{
                'warehouse-drop-zone--active': warehouseDragActive,
                'warehouse-drop-zone--disabled': warehouseUploading
              }"
              @click="pickWarehouseFiles"
              @dragenter.prevent="onWarehouseDragEnter"
              @dragover.prevent="onWarehouseDragOver"
              @dragleave.prevent="onWarehouseDragLeave"
              @drop.prevent="onWarehouseDrop"
            >
              <span class="warehouse-drop-zone-text">
                {{ warehouseDragActive ? '松开鼠标，批量选择这些文件' : '将多个文件拖拽到此处，或点击此处批量选择文件' }}
              </span>
            </div>

            <div v-if="warehouseUploadTasks.length" class="warehouse-upload-panel">
              <div class="warehouse-upload-summary">
                <span class="warehouse-upload-summary-text">
                  共 {{ warehouseUploadSummary.total }} 个：待上传 {{ warehouseUploadSummary.ready }}，成功 {{ warehouseUploadSummary.success }}，失败 {{ warehouseUploadSummary.failed }}<span v-if="warehouseUploadSummary.cancelled">，已取消 {{ warehouseUploadSummary.cancelled }}</span>
                </span>
                <span class="warehouse-upload-actions">
                  <button
                    v-if="warehouseUploadSummary.ready"
                    type="button"
                    class="btn btn-sm warehouse-upload-start"
                    :disabled="warehouseUploading"
                    @click="startWarehouseUploads"
                  >开始上传（{{ warehouseUploadSummary.ready }}）</button>
                  <button
                    v-if="warehouseUploading"
                    type="button"
                    class="btn btn-outline btn-sm warehouse-upload-cancel"
                    @click="cancelWarehouseUploads"
                  >取消全部</button>
                </span>
              </div>
              <ul class="warehouse-upload-list">
                <li v-for="task in warehouseUploadTasks" :key="task.id" class="warehouse-upload-item">
                  <div class="warehouse-upload-item-main">
                    <span class="warehouse-upload-name" :title="task.displayName">{{ task.displayName }}</span>
                    <span class="warehouse-upload-size">{{ task.sizeText }}</span>
                    <span class="warehouse-upload-status" :class="'warehouse-upload-status--' + task.status">
                      {{ warehouseTaskStatusText(task) }}
                    </span>
                    <button
                      v-if="task.status === 'ready'"
                      type="button"
                      class="btn btn-outline btn-sm warehouse-upload-remove"
                      @click="removeWarehouseTask(task)"
                    >移除</button>
                    <button
                      v-if="task.status === 'failed' && task.retryAllowed"
                      type="button"
                      class="btn btn-outline btn-sm warehouse-upload-retry"
                      @click="retryWarehouseTask(task)"
                    >重试</button>
                  </div>
                  <div v-if="task.status === 'waiting' || task.status === 'uploading'" class="warehouse-upload-progress">
                    <div class="warehouse-upload-progress-bar" :style="{ width: task.progress + '%' }"></div>
                  </div>
                  <div v-if="task.errorMessage" class="warehouse-upload-error">{{ task.errorMessage }}</div>
                </li>
              </ul>
            </div>

            <input
              ref="warehouseFileInput"
              type="file"
              multiple
              class="hidden-file-input"
              @change="onWarehouseFileChange"
            />
          </div>
        </div>
      </div>

      <!-- ---- 固定底部操作栏 ---- -->
      <div class="left-fixed-footer">
        <button class="btn btn-outline btn-sm left-fixed-btn" :disabled="studyUploading" @click="resetAllFilters">重置</button>
        <button class="btn btn-sm left-fixed-btn" :disabled="studyUploading" @click="searchWithFilters()">开始检索</button>
      </div>

      <!-- 分类学习资料文件选择 -->
      <input ref="studyFileInput" type="file" class="hidden-file-input" @change="onStudyFileChange" />

      <mask-editor
        v-model="editor.value"
        :visible.sync="editor.visible"
        :title="editor.title"
        :placeholder="editor.placeholder"
        show-word-limit
        @confirm="onEditorConfirm"
      />

      <!-- 重要文件弹窗 -->
      <div v-if="importantModalVisible" class="important-file-mask" @click="closeImportantFiles"></div>
      <div v-if="importantModalVisible" class="important-file-modal" role="dialog" aria-modal="true" aria-label="重要文件">
        <div class="important-file-header">
          <div class="important-file-title">重要文件</div>
          <button class="btn btn-outline btn-sm" :disabled="importantUploading" @click="pickImportantFiles">
            {{ importantUploading ? '上传中...' : '上传文件' }}
          </button>
          <button class="important-file-close" title="关闭" @click="closeImportantFiles">×</button>
        </div>
        <div class="important-file-body">
          <div class="important-file-list">
            <el-table :data="importantFiles" border size="mini" empty-text="暂无重要文件">
              <el-table-column type="index" label="序号" width="64" align="center"></el-table-column>
              <el-table-column prop="name" label="文件名称" min-width="220" show-overflow-tooltip></el-table-column>
              <el-table-column prop="submitTime" label="提交时间" min-width="150" align="center"></el-table-column>
              <el-table-column label="状态" min-width="150" align="center">
                <template slot-scope="{ row }">
                  <el-tag
                    v-if="row.statusText === '已完成'"
                    size="mini"
                    class="important-tag important-tag--status-done"
                  >已完成</el-tag>
                  <el-tag
                    v-else-if="row.statusText === '处理中'"
                    size="mini"
                    class="important-tag important-tag--status-running"
                  >处理中</el-tag>
                  <el-tag
                    v-else-if="row.statusText === '失败'"
                    size="mini"
                    class="important-tag important-tag--status-failed"
                  >失败</el-tag>
                  <el-tag
                    v-else
                    size="mini"
                    class="important-tag important-tag--status-unknown"
                  >未知</el-tag>
                </template>
              </el-table-column>
              <el-table-column label="操作" width="140" align="center">
                <template slot-scope="{ row }">
                  <ActionButton @click="openImportantFile(row)">详情</ActionButton>
                  <ActionButton :disabled="!canTopImportantFile(row)" @click="reTop(row)">置顶</ActionButton>
                </template>
              </el-table-column>
            </el-table>
          </div>
        </div>
        <input
          ref="importantFileInput"
          class="hidden-file-input"
          type="file"
          @change="onImportantFileChange"
        />
      </div>
    </template>
  </div>
</template>

<script>
/**
 * AdviceClusterLeft - 左侧面板（检索条件的输入与组织）
 */
import axios from 'axios'
import { searchZF, uploadTaskFile, uploadStudyFile, saveDatabase, getSourceList } from '../../../api/login'
import { saveVitalFile, getVitalFile, updateVitalTask } from '../../../api/zytask'
import { getUserId } from '../../../utils/session'
import SearchHelper from '../../../utils/classes/SearchHelper'
import TreeHelper from '../../../utils/classes/TreeHelper'
import FileHelper from '../../../utils/classes/FileHelper'
import CitationView from './CitationView.vue'
import FilterConditions from './FilterConditions.vue'
import MaskEditor from './MaskEditor.vue'
import ActionButton from '@/components/ActionButton.vue'
import { mapState, mapGetters } from 'vuex'
import { pinyin } from 'pinyin-pro'
import { TEMPLATE_MODAL_MODE, VIEW_MODE } from '../../../store/modules/adviceCluster'

/** 关键词分隔符：'中英文逗号、顿号、换行'改为 '换行' */
// const KEYWORD_SEPARATOR = /[\r\n、，,]+/
const KEYWORD_SEPARATOR = /[\r\n]+/

/**
 * 按分隔符切分并去重（保持原顺序）
 * @param {string} text - 原始文本
 * @param {Array} [existed] - 已存在的词，用于跨来源去重
 * @returns {string[]} 词列表
 */
function splitKeywords(text, existed) {
  const result = Array.isArray(existed) ? existed : []
  String(text || '')
    .split(KEYWORD_SEPARATOR)
    .forEach(word => {
      const value = word.trim()
      if (value && !result.includes(value)) result.push(value)
    })
  return result
}

/** 来源库固定三项；getSource 返回的文件库按其 chineseName/englishName 追加在这三项下方 */
const BASE_CATEGORIES = [
  { label: '建议库', value: 'jianyi' },
  { label: '议案库', value: 'yian' },
  { label: '预算库', value: 'yusuan' }
]

/** 分析材料入库区：批量上传配置（复用现有单文件接口，前端手写并发池逐文件调用） */
const WAREHOUSE_UPLOAD_CONCURRENCY = 2 // 最大并发数
const WAREHOUSE_UPLOAD_MAX_COUNT = 10 // 单批最多文件数
const WAREHOUSE_UPLOAD_MAX_SIZE = 10 * 1024 * 1024 // 单文件最大 10MB（含）
const WAREHOUSE_UPLOAD_ALLOWED_EXTENSIONS = ['doc', 'docx', 'pdf', 'txt', 'xls', 'xlsx', 'ppt', 'pptx']
const WAREHOUSE_UPLOAD_AUTO_RETRY = 1 // 网络错误 / 5xx 自动重试次数
const WAREHOUSE_UPLOAD_TIMEOUT = 5 * 60 * 1000 // 单文件上传超时 5 分钟
const WAREHOUSE_UPLOAD_STATUS_TEXT = {
  ready: '待上传',
  waiting: '等待中',
  uploading: '上传中',
  success: '成功',
  failed: '失败',
  cancelled: '已取消'
}

/**
 * 将树结构拍平为带缩进层级的一维数组（只读展示用）
 */
function flattenTree(nodes, depth = 0, result = []) {
  if (!Array.isArray(nodes)) return result
  nodes.forEach(node => {
    if (!node) return
    result.push({ id: node.id, name: node.name, depth })
    flattenTree(node.children, depth + 1, result)
  })
  return result
}

export default {
  name: 'AdviceClusterLeft',
  components: { CitationView, FilterConditions, MaskEditor, ActionButton },
  data() {
    return {
      /* ---- 输入与筛选条件 ---- */
      keywordInput: '',
      filterExactWord: '',
      filterSemiFuzzyWord: '',
      filterFuzzyWord: '',

      categories: BASE_CATEGORIES.map(item => ({ ...item })),
      budgetExactWords: SearchHelper.DEFAULT_BUDGET_WORDS,
      /* ---- 辅助构建 ---- */
      assistExpanded: false,
      /* ---- 当前登录用户：资料库上传/保存接口需要 userId ---- */
      userId: '',
      /* ---- 分析材料入库区：文件库 ---- */
      // [{ id, name, indexName, files: string[] }]
      fileLibraries: [],
      activeLibraryId: '',
      /* ---- 分析材料入库区：批量上传任务（逐文件状态独立） ---- */
      // [{ id, file, displayName, fileName, sizeText, libraryId, libraryIndexName, libraryName,
      //    status, progress, errorMessage, retryAllowed, autoRetriesLeft }]
      warehouseUploadTasks: [],
      warehouseBatchActive: false,
      warehouseDragActive: false,

      /* ---- 分类学习资料：上传成功后按钮区域展示文件名，接口返回内容随检索提交 ---- */
      studyFileName: '',
      studyContent: '',
      studyUploading: false,
      /* ---- 模板下载地址（public/static 下的 docx 模板） ---- */
      directoryTemplateUrl: encodeURI('static/文档目录解析上传模板.docx'),
      studyTemplateUrl: encodeURI('static/学习资料上传模板.docx'),

      /* ---- 放大编辑弹窗：field 标识回写目标，避免用标题字符串做路由 ---- */
      editor: { visible: false, field: '', value: '', title: '', placeholder: '' },

      /* ---- 重要文件 ---- */
      importantModalVisible: false,
      importantFiles: [],
      importantUploading: false,
      importantSelectedFile: null,
      importantFileContent: '',
      importantContentLoading: false,

      /* ---- 添加检索条件：npc_web 弹框已打开，点击「开始检索」时需先调用其「开始查询」 ---- */
      adviseSearchReady: false,
      /* ---- 弹框内保存状态：点击【保存】为 true，点击【清除条件】或重新打开弹框为 false ---- */
      adviseSearchSaved: false
    }
  },
  computed: {
    ...mapState('dict', { isShowZlsc: 'isShowZlsc' }),
    // 模糊词模板（wordTemplate 模块）独立于汇总要点/分析报告共用的 template 模块，
    // 其回显展示仅由「上传分类模板」触发
    ...mapState('wordTemplate', {
      templateHasData: 'hasData',
      templateTree: 'tree',
      templateSource: 'source'
    }),
    ...mapState('adviceCluster', ['citationData', 'activeKeyId', 'expandResults', 'expandSelection']),
    // citationVisible 在 store 中是 getter（由 citationData 派生），必须用 mapGetters 取；
    // 之前混在 mapState 里取的是 state.citationVisible（不存在），恒为 undefined，引文视图因此永不渲染
    ...mapGetters('adviceCluster', ['citationVisible']),

    /** 辅助分类的勾选结果，作为二次检索的附加条件 */
    selectedKeywords() {
      return this.expandSelection.selectedKeywords
    },
    selectedSegmentContents() {
      return this.expandSelection.selectedSegmentContents
    },

    /** 分类模板的叶节点名称：模板已上传时作为模糊词参与检索 */
    templateLeafWords() {
      return this.templateModeActive ? TreeHelper.collectLeafNames(this.templateTree) : []
    },
    templateModeActive() {
      return this.templateHasData && this.templateSource !== 'manual'
    },
    /** 分类模板拍平后用于只读树展示 */
    flatWordTree() {
      return flattenTree(this.templateTree)
    },

    /** 当前选中的文件库（activeLibraryId 存的是下拉选项的 value，即 englishName） */
    activeLibrary() {
      return this.fileLibraries.find(lib => lib.value === this.activeLibraryId) || null
    },
    /** 所有文件库中的文件名（跨库去重），仅用于操作历史展示，不参与检索词 */
    warehouseFiles() {
      const result = []
      this.fileLibraries.forEach(lib => {
        ;(lib.files || []).forEach(name => {
          if (!result.includes(name)) result.push(name)
        })
      })
      return result
    },

    /**
     * 交给 FilterConditions 的模糊词（检索 theme）：
     * 模板有值时取模板叶节点，否则取输入框。
     * 入库区上传的文件名与检索主题无关，不并入这里。
     */
    mergedFuzzyWords() {
      return this.templateHasData && this.templateLeafWords.length
        ? this.templateLeafWords.join('\n')
        : this.filterSemiFuzzyWord || ''
    },

    /**
     * 同步给右侧的关键词（右侧生成报告时作为目录树的兜底数据）
     * 规则：主关键词始终纳入；半模糊/模糊词有值时只取这两者，否则单独取精准词
     */
    leftKeywords() {
      let words = splitKeywords(this.keywordInput)
      const hasSemiOrFuzzy = !!this.filterSemiFuzzyWord.trim() || !!this.filterFuzzyWord.trim()
      if (hasSemiOrFuzzy) {
        words = splitKeywords(this.filterSemiFuzzyWord, words)
        words = splitKeywords(this.filterFuzzyWord, words)
      } else {
        words = splitKeywords(this.filterExactWord, words)
      }
      return words
    },

    canExpand() {
      return !!this.keywordInput.trim()
    },

    /** 构建分析的分类体系的纯文本值：上传学习资料时的 words 参数 */
    studyWords() {
      return String(this.mergedFuzzyWords || '').trim()
    },
    /** 分类体系为空时不可上传分类学习资料 */
    canUploadStudy() {
      return !!this.studyWords
    },

    /** 分析材料入库区：是否仍有等待中 / 上传中的任务 */
    warehouseUploading() {
      return this.warehouseUploadTasks.some(
        task => task.status === 'waiting' || task.status === 'uploading'
      )
    },
    /** 分析材料入库区：批量上传任务结果汇总 */
    warehouseUploadSummary() {
      const summary = { total: this.warehouseUploadTasks.length, ready: 0, success: 0, failed: 0, cancelled: 0 }
      this.warehouseUploadTasks.forEach(task => {
        if (task.status === 'ready') summary.ready += 1
        else if (task.status === 'success') summary.success += 1
        else if (task.status === 'failed') summary.failed += 1
        else if (task.status === 'cancelled') summary.cancelled += 1
      })
      return summary
    }
  },
  watch: {
    /** 关键词派生结果 → 写入 store（替代原先散落各处的 emitKeywords 手动调用） */
    leftKeywords: {
      immediate: true,
      handler(words) {
        this.$store.commit('adviceCluster/SET_LEFT_KEYWORDS', words)
      }
    },
    /** 模板保存后同步到模糊词输入框；模板清空则清掉输入框，避免残留旧值 */
    templateHasData: {
      immediate: true,
      handler() {
        this.syncFuzzyWordFromTemplate()
      }
    },
    templateTree: {
      deep: true,
      handler() {
        this.syncFuzzyWordFromTemplate()
      }
    },
    templateSource: {
      immediate: true,
      handler() {
        this.syncFuzzyWordFromTemplate()
      }
    }
  },
  created() {
    // 非响应式：保存每个上传任务的取消令牌源，避免 axios CancelToken 被 Vue 观测
    this.warehouseCancelSources = {}
    this.warehouseDestroyed = false
  },
  mounted() {
    this.userId = getUserId()
    this.fetchSources()
    this.fetchImportantFiles()
    // 接收 npc_web 添加检索条件弹框回传的数据
    window.addEventListener('message', this.onAdviseSearchMessage)
  },
  beforeDestroy() {
    window.removeEventListener('message', this.onAdviseSearchMessage)
    this.warehouseDestroyed = true
    this.abortWarehouseRequests()
  },
  methods: {
    showAlert(message) {
      this.$alert(message, '提示', { confirmButtonText: '确定' })
    },
    addHistory(action, content) {
      this.$store.dispatch('adviceCluster/addHistory', { action, content })
    },

    /* ==================== 来源库 / 文件库选项 ==================== */
    /**
     * 查询来源库数据（getSource）：
     *   ① 文件库按 chineseName→label、englishName→value 拼接在「来源库」默认三项下方；
     *   ② 同一批数据回填「分析材料入库区」的文件库下拉（同样取 label/value）。
     */
    fetchSources() {
      getSourceList()
        .then(res => {
          const seen = {}
          const libraries = []
          this.extractLibraryRows(res).forEach(row => {
            const library = this.normalizeLibraryRow(row)
            if (!library || seen[library.value]) return
            seen[library.value] = true
            libraries.push(library)
          })
          this.fileLibraries = libraries
          if (this.activeLibraryId && !libraries.some(lib => lib.value === this.activeLibraryId)) {
            this.activeLibraryId = ''
          }
          // 拼接在来源库下方，默认三项同名的库不重复追加
          const baseValues = BASE_CATEGORIES.map(item => item.value)
          this.categories = BASE_CATEGORIES.map(item => ({ ...item })).concat(
            libraries
              .filter(lib => !baseValues.includes(lib.value))
              .map(lib => ({ label: lib.label, value: lib.value }))
          )
        })
        // 来源库/文件库列表为辅助数据，接口失败时保持当前状态即可
        .catch(() => {})
    },

    /* ==================== 分类模板与模糊词 ==================== */
    /** 模板有值时用叶节点回填模糊词输入框，否则清空 */
    syncFuzzyWordFromTemplate() {
      if (this.templateSource === 'manual') return
      this.filterSemiFuzzyWord =
        this.templateHasData && this.templateLeafWords.length ? this.templateLeafWords.join('\n') : ''
    },
    /** 打开统一目录模板弹窗（mode = word-edit，保存路由见 store） */
    openWordTemplateModal() {
      this.$store.dispatch('adviceCluster/openTemplateModal', TEMPLATE_MODAL_MODE.wordEdit)
    },
    onFilterCategoryChange() {
      // 切换来源库后原有的分类体系不再适用，一并清空（taskAiParams 由 FilterConditions 自行提交）
      this.filterSemiFuzzyWord = ''
      this.$store.commit('wordTemplate/CLEAR_TEMPLATE')
    },

    /* ==================== 放大编辑 ==================== */
    openEditor(field) {
      const targets = {
        semi: {
          title: '构建分析的分类体系',
          placeholder: '请输入分类体系（以回车分隔）',
          value: this.filterSemiFuzzyWord
        },
        word: {
          title: '输入与分类选择',
          placeholder: '请输入词或句',
          value: this.keywordInput
        }
      }
      const target = targets[field]
      if (!target) return
      this.editor = { visible: true, field, ...target }
    },
    onEditorConfirm(value) {
      if (this.editor.field === 'semi') {
        this.filterSemiFuzzyWord = value || ''
      } else if (this.editor.field === 'word') {
        this.keywordInput = value || ''
      }
    },

    /* ==================== 检索聚类（FilterConditions 组装参数） ==================== */
    runClusterSearch({ params, historyText }) {
      // 开始检索时附加分类学习资料内容（未上传/已关闭时为空字符串）
      this.$store.dispatch('adviceCluster/fetchClusterResults', {
        params: { ...params, study_content: this.studyContent || '' },
        historyText
      })
    },
    /** FilterConditions 自身重置后的联动：清空辅助分类勾选与分类体系 */
    resetLeftFilters() {
      this.$store.commit('adviceCluster/CLEAR_EXPAND_SELECTION')
      this.filterSemiFuzzyWord = ''
      // 文件库列表来自服务端查询（getSource），重置筛选条件时只取消选中，不清空列表
      this.activeLibraryId = ''
      // 只清除模糊词独立模板，不影响汇总要点/分析报告共用的 template 模块
      if (this.templateHasData) {
        this.$store.dispatch('wordTemplate/clearTemplate')
      }
    },
    /** 底部固定按钮：重置（交由 FilterConditions 统一重置筛选条件） */
    resetAllFilters() {
      const filters = this.$refs.filterConditions
      if (filters) filters.onReset()
      else this.resetLeftFilters()
    },
    /** 底部固定按钮：开始检索（overrides 仅供添加检索条件临时覆盖 session/bh） */
    searchWithFilters(overrides = {}) {
      // 添加检索条件且已点击【保存】（状态 true）：点击「开始检索」时先通知 npc_web 调用弹框的
      // 「开始查询」(doSearch)，等原系统查询结果回传（onAdviseSearchMessage）后再带着 session/bh 继续开始检索；
      // 状态为 false（未保存/已点击清除条件）时，只执行单独的开始检索
      if ((!overrides || !overrides.fromAdviseSearch) && this.adviseSearchSaved &&
        window.parent && window.parent !== window) {
        window.parent.postMessage({ channel: 'npcAdviseSearch', type: 'search' }, '*')
        return
      }
      this.syncManualCategoryDirectory()
      this.$nextTick(() => {
        const filters = this.$refs.filterConditions
        if (filters) filters.onSearch(overrides)
      })
    },
    /** 左侧顶部按钮：添加检索条件（通知 npc_web 弹出建议检索条件弹框） */
    openAdviseSearchDialog() {
      if (window.parent === window) {
        this.showAlert('请在代表系统内使用添加检索条件')
        return
      }
      window.parent.postMessage({ channel: 'npcAdviseSearch', type: 'open' }, '*')
    },
    /** 接收 npc_web 弹框回传的数据：{ total, list:[{jyId,ynbh,jybh,jcId,jc}], searchArgs } */
    onAdviseSearchMessage(evt) {
      const d = evt.data || {}
      if (!d || d.channel !== 'npcAdviseSearch') return
      // npc_web 建议检索弹框已打开：保存状态由弹框内【保存】/【清除条件】决定，默认 false
      if (d.type === 'opened') {
        this.adviseSearchReady = true
        this.adviseSearchSaved = !!(d.data && d.data.saved)
        return
      }
      // 弹框内点击【保存】-> true；点击【清除条件】-> false
      if (d.type === 'saved') {
        this.adviseSearchSaved = !!(d.data && d.data.saved)
        return
      }
      if (d.type !== 'searchResult') return
      const list = d.data && Array.isArray(d.data.list) ? d.data.list : []
      const filters = this.$refs.filterConditions
      if (!filters || !list.length) return
      // jcId 作为 session 参数（数组），jybh 拼接为数组作为 bh 参数
      const sessions = []
      const bhs = []
      list.forEach(item => {
        if (!item) return
        const jcId = item.jcId === undefined || item.jcId === null ? '' : String(item.jcId).trim()
        const jybh = item.jybh === undefined || item.jybh === null ? '' : String(item.jybh).trim()
        if (jcId && !sessions.includes(jcId)) sessions.push(jcId)
        if (jybh && !bhs.includes(jybh)) bhs.push(jybh)
      })
      if (!sessions.length && !bhs.length) return
      // 不改写左侧表单原有的届次/编号：作为本次查询的临时覆盖条件传给开始检索，
      // 后续分页切换沿用该次查询条件；用户主动点击「开始检索」时仍取表单原有值
      const pagination = (this.$store.state.adviceCluster && this.$store.state.adviceCluster.pagination) || {}
      this.searchWithFilters({
        session: sessions,
        bh: bhs,
        page: 1,
        page_size: pagination.page_size || 15,
        fromAdviseSearch: true
      })
    },
    /** 手工分类体系每次检索都同步为目录结构，不影响上传模板模式 */
    syncManualCategoryDirectory() {
      if (this.templateModeActive) return

      const words = splitKeywords(this.filterSemiFuzzyWord)
      const tree = TreeHelper.buildTreeFromWords(words)
      this.$store.dispatch('wordTemplate/saveTemplate', {
        tree,
        words: TreeHelper.collectNodeNames(tree),
        wordFileName: '',
        source: 'manual'
      })
    },

    /* ==================== 引文 ==================== */
    closeCitation() {
      this.$store.commit('adviceCluster/CLEAR_CITATION')
    },

    /* ==================== 辅助分类 ==================== */
    runExpandSearch() {
      const text = this.keywordInput.trim()
      if (!text) {
        this.showAlert('请输入搜索内容后再进行辅助分类')
        return
      }

      searchZF({ text: this.keywordInput, content: '' })
        .then(res => {
          const list = Array.isArray(res && res.data) ? res.data : []
          this.$store.commit('adviceCluster/SET_EXPAND_RESULTS', list)
          this.$store.commit('adviceCluster/SET_VIEW_MODE', VIEW_MODE.expand)
          this.addHistory('辅助分类（接口）', `搜索关键词：${text}`)
          if (!list.length) this.showAlert('辅助分类接口无数据')
        })
        .catch(() => {
          this.$store.commit('adviceCluster/SET_EXPAND_RESULTS', [])
          this.addHistory('辅助分类（接口异常）', `关键词：${text}`)
          this.showAlert('辅助分类接口异常')
        })
    },
    /** 把已缓存在 store 的辅助分类查询结果重新切到右侧展示 */
    showExpandResults() {
      if (!this.expandResults.length) return
      this.$store.commit('adviceCluster/SET_VIEW_MODE', VIEW_MODE.expand)
    },

    /* ==================== 分类学习资料 ==================== */
    /** 打开分类学习资料选择框（分类体系为空时不可上传） */
    pickStudyFile() {
      if (this.studyUploading) return
      if (!this.canUploadStudy) {
        this.showAlert('请先填写构建分析的分类体系后再上传分类学习资料')
        return
      }
      const input = this.$refs.studyFileInput
      if (!input) return
      input.value = ''
      input.click()
    },
    onStudyFileChange(event) {
      const files = event && event.target && event.target.files
      if (files && files.length) this.submitStudyFile(files[0])
      if (event && event.target) event.target.value = ''
    },
    /**
     * 上传分类学习资料：form-data 传 file（文件流）与 words（分类体系内容）。
     * 上传期间禁用分类体系输入框与底部「重置 / 开始检索」，接口返回后恢复。
     * 成功后按钮区域展示文件名；接口返回的内容在开始检索时作为 study_content 提交。
     */
    submitStudyFile(file) {
      // 分类体系内容按换行拆分为数组，form-data 中以 JSON 数组字符串提交
      const words = String(this.studyWords || '')
        .split(/[\r\n]+/)
        .map(word => word.trim())
        .filter(Boolean)
      if (!words.length) {
        this.showAlert('请先填写构建分析的分类体系后再上传分类学习资料')
        return
      }

      const formData = new FormData()
      formData.append('file', file)
      formData.append('words', JSON.stringify(words))

      this.studyUploading = true
      uploadStudyFile(formData)
        .then(res => {
          if (!this.isApiSuccess(res)) {
            this.showAlert(this.getApiMessage(res, '分类学习资料上传失败，请重试'))
            return
          }
          this.studyFileName = String((file && file.name) || '').trim() || '分类学习资料'
          this.studyContent = this.extractStudyContent(res)
          this.addHistory('上传分类学习资料', `文件：${this.studyFileName}`)
          this.$message && this.$message.success('分类学习资料上传成功')
        })
        .catch(() => {
          this.showAlert('分类学习资料上传失败，请重试')
        })
        .finally(() => {
          this.studyUploading = false
        })
    },
    /** 从接口响应中提取学习内容（study_content），兼容字符串与常见字段包装 */
    extractStudyContent(res) {
      const pick = value => {
        if (typeof value === 'string') return value
        if (!value || typeof value !== 'object') return ''
        const keys = ['text']
        for (const key of keys) {
          if (typeof value[key] === 'string' && value[key].trim()) return value[key]
        }
        if (value.data !== undefined) return pick(value.data)
        return ''
      }
      return pick(res)
    },
    /** 点击 x 关闭已上传的学习资料：清空文件名与学习内容，按钮恢复原样 */
    clearStudyFile() {
      this.studyFileName = ''
      this.studyContent = ''
    },

    /* ==================== 分析材料入库区（文件库） ==================== */
    /** 兼容资料库接口可能的数据包装：数组 / { list } / { records } */
    extractLibraryRows(res) {
      if (!res) return []
      const data = res.data !== undefined ? res.data : res
      if (Array.isArray(data)) return data
      if (data && typeof data === 'object') {
        if (Array.isArray(data.list)) return data.list
        if (Array.isArray(data.records)) return data.records
      }
      return []
    },
    /**
     * 把 getSource 返回项归一化为 { id, label, value, name, indexName, files }。
     * 命名字段：chineseName → label（显示名），englishName → value（下拉取值）。
     * name/indexName 保留给上传、查重等既有逻辑使用。
     */
    normalizeLibraryRow(row) {
      if (!row || typeof row !== 'object') return null
      const nested = row.qdNeedObj && typeof row.qdNeedObj === 'object' ? row.qdNeedObj : {}
      const label = String(
        row.chineseName || nested.chineseName || row.fileName || row.file_name || row.name || ''
      ).trim()
      const value = String(
        row.englishName || nested.englishName || row.indexName || row.index_name || ''
      ).trim() || this.toPinyin(label)
      if (!label && !value) return null
      const rawFiles = row.files || row.fileNames || row.file_names || []
      const files = Array.isArray(rawFiles)
        ? rawFiles.map(file => String(file || '').trim()).filter(Boolean)
        : []
      return {
        id: String(row.id || `lib_${value || label}`),
        label: label || value,
        value: value || label,
        name: label || value,
        indexName: value || label,
        files
      }
    },
    /** 获取 userId：登录信息可能晚于组件挂载写入，调用时再兜底读取一次 */
    resolveUserId() {
      return this.userId || getUserId() || '1234'
    },
    /** task 系列接口统一按 code === 0 判断成功（兼容 success/result 标记） */
    isApiSuccess(res) {
      return !!res && (res.code === 0 || res.success === true || res.result === 0)
    },
    /** 提取接口错误提示，取不到时使用兜底文案 */
    getApiMessage(res, fallback) {
      const message = res && (res.message || res.msg || (typeof res.data === 'string' ? res.data : ''))
      return message || fallback
    },
    /**
     * 添加文件库：调用 saveDatabase 保存资料库（fileName = 名称，indexName = 名称拼音），
     * 成功后才加入下拉框并自动选中。
     */
    addFileLibrary() {
      this.$prompt('请输入文件库名称', '添加文件库', {
        confirmButtonText: '确定',
        cancelButtonText: '取消',
        inputValidator: value => {
          const name = String(value || '').trim()
          if (!name) return '文件库名称不能为空'
          if (this.fileLibraries.some(lib => lib.name === name)) return '该文件库已存在'
          return true
        }
      })
        .then(({ value }) => {
          const name = String(value).trim()
          const indexName = this.toPinyin(name)
          return saveDatabase({ fileName: name, indexName, userId: this.resolveUserId() })
            .then(res => {
              if (!this.isApiSuccess(res)) {
                this.showAlert(this.getApiMessage(res, '文件库添加失败，请重试'))
                return
              }
              const library = {
                id: `lib_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
                label: name,
                value: indexName,
                name,
                indexName,
                files: []
              }
              this.fileLibraries.push(library)
              this.activeLibraryId = library.value
              // 新库同步追加到「来源库」下拉，与刷新后 getSource 返回的结果保持一致
              if (!this.categories.some(item => item.value === library.value)) {
                this.categories.push({ label: library.label, value: library.value })
              }
              this.addHistory('添加文件库', `文件库：${name}`)
              this.$message && this.$message.success('文件库添加成功')
              // 调用getSourceList刷新来源库列表，避免新库未返回时就被选中导致检索报错
              this.fetchSources()
            })
            .catch(() => {
              this.showAlert('文件库添加失败，请重试')
            })
        })
        .catch(() => {})
    },
    /** 打开系统文件选择框（未选中文件库 / 上传中时不放行），强制多选 */
    pickWarehouseFiles() {
      if (this.warehouseUploading) return
      if (!this.activeLibrary) {
        this.showAlert('请先选择或添加文件库')
        return
      }
      const input = this.$refs.warehouseFileInput
      if (!input) return
      // 属性 + DOM 属性双重确保多选，兼容个别内嵌浏览器
      input.multiple = true
      input.setAttribute('multiple', 'multiple')
      input.value = ''
      input.click()
    },
    /** 拖拽多个文件到批量上传区域 */
    onWarehouseDragEnter() {
      if (this.warehouseUploading) return
      this.warehouseDragActive = true
    },
    onWarehouseDragOver() {
      if (this.warehouseUploading) return
      this.warehouseDragActive = true
    },
    onWarehouseDragLeave(event) {
      // 拖过子元素时会连续触发 leave，仅在真正离开区域时重置
      if (event && event.currentTarget && event.relatedTarget && event.currentTarget.contains(event.relatedTarget)) {
        return
      }
      this.warehouseDragActive = false
    },
    onWarehouseDrop(event) {
      this.warehouseDragActive = false
      const files = event && event.dataTransfer && event.dataTransfer.files
      if (files && files.length) this.uploadWarehouseFiles(files)
    },
    importantFileUpload() {
      this.importantModalVisible = true
      this.closeImportantFileDetail()
    },
    closeImportantFiles() {
      this.importantModalVisible = false
      this.closeImportantFileDetail()
    },
    pickImportantFiles() {
      if (this.importantUploading) return
      const input = this.$refs.importantFileInput
      if (!input) return
      input.value = ''
      input.click()
    },
    onImportantFileChange(event) {
      const files = event && event.target && event.target.files
      if (files && files.length) this.uploadImportantFiles(files)
      event.target.value = ''
    },
    uploadImportantFiles(files) {
      const userId = this.resolveUserId()
      if (!userId) {
        this.showAlert('无法获取用户信息，请重新登录后重试')
        return
      }

      this.importantUploading = true
      const uploads = Array.prototype.map.call(files, file => {
        const formData = new FormData()
        formData.append('file', file)
        formData.append('userId', userId)
        formData.append('fileName', file.name)
        return saveVitalFile(formData).then(res => {
          if (!this.isApiSuccess(res)) {
            throw new Error(this.getApiMessage(res, `重要文件上传失败：${file.name}`))
          }
        })
      })

      Promise.all(uploads)
        .then(() => {
          this.$message && this.$message.success('重要文件上传成功')
          return this.fetchImportantFiles()
        })
        .catch(error => {
          this.showAlert((error && error.message) || '重要文件上传失败，请重试')
        })
        .finally(() => {
          this.importantUploading = false
        })
    },
    fetchImportantFiles() {
      const userId = this.resolveUserId()
      if (!userId) return Promise.resolve()
      return getVitalFile(userId)
        .then(res => {
          const hasStatus = res && (
            res.code !== undefined ||
            res.success !== undefined ||
            res.result !== undefined
          )
          if (hasStatus && !this.isApiSuccess(res)) {
            this.showAlert(this.getApiMessage(res, '重要文件列表获取失败，请重试'))
            return
          }
          // status 在接口中表示置顶标记（1=置顶），必须原样保留用于排序；
          // 状态列展示改用 statusText（由 type 映射：1 已完成 / 2、3 处理中 / 4 失败）
          const statusMap = {
            1: '已完成',
            2: '处理中',
            3: '处理中',
            4: '失败'
          }
          const files = this.extractImportantFileRows(res).map(row => {
            const rawName = String(row.arg || row.file_name || row.name || '').trim()
            // 接口返回的文件名（arg）去掉后缀名展示
            const name = rawName.replace(/\.[^./\\]+$/, '') || rawName
            return {
              ...row,
              id: row.id || '',
              taskId: row.id || '',
              name,
              submitTime: row.time || '',
              statusText: statusMap[String(row.type)] || '未知'
            }
          }).filter(file => file.name)
          // 置顶记录（status === 1）排在最前，其余保持接口返回顺序
          this.importantFiles = this.sortImportantFiles(files)
        })
        .catch(() => {
          this.showAlert('重要文件列表获取失败，请重试')
        })
    },
    extractImportantFileRows(res) {
      const unwrap = value => {
        if (Array.isArray(value)) return value
        if (!value || typeof value !== 'object') return []
        for (const key of ['list', 'records', 'rows', 'items']) {
          if (Array.isArray(value[key])) return value[key]
        }
        return value.data !== undefined ? unwrap(value.data) : []
      }
      return unwrap(res && res.data !== undefined ? res.data : res)
    },
    /** 置顶记录（status === 1）排在最前；其余保持原有顺序（拆分两段，避免 sort 调整同序项） */
    sortImportantFiles(files) {
      const pinned = []
      const rest = []
      ;(files || []).forEach(file => {
        if (String(file.status) === '1') pinned.push(file)
        else rest.push(file)
      })
      return pinned.concat(rest)
    },
    /** 只有已完成（type === 1）的重要文件支持置顶 */
    canTopImportantFile(row) {
      return String(row && row.type) === '1'
    },
    openImportantFile(file) {
      this.$store.commit('adviceCluster/SET_IMPORTANT_FILE', file)
      this.$store.commit('adviceCluster/SET_VIEW_MODE', VIEW_MODE.importantFile)
      this.closeImportantFiles()
    },
    /**
     * 点击置顶：仅 type === 1 的置顶按钮可点击。
     * 接口成功后先把当前记录 status 置为 1 并重排、让置顶记录立即排到第一位，
     * 再重新拉取列表与服务端数据同步。
     */
    reTop(row) {
      if (!row || !row.id || !this.canTopImportantFile(row)) return
      return updateVitalTask({ taskId: row.id })
        .then(res => {
          if (!this.isApiSuccess(res)) {
            this.showAlert(this.getApiMessage(res, '置顶失败，请重试'))
            return
          }
          this.importantFiles = this.sortImportantFiles(
            this.importantFiles.map(file =>
              file.id === row.id ? { ...file, status: 1 } : file
            )
          )
          this.fetchImportantFiles()
        })
        .catch(() => {
          this.showAlert('置顶失败，请重试')
        })
    },
    closeImportantFileDetail() {
      this.importantSelectedFile = null
      this.importantFileContent = ''
      this.importantContentLoading = false
    },
    onWarehouseFileChange(event) {
      const files = event && event.target && event.target.files
      if (files && files.length) this.uploadWarehouseFiles(files)
      if (event && event.target) event.target.value = ''
    },
    /**
     * 分析材料入库区：多选文件加入待上传列表（不立即上传，由「开始上传」统一触发并发上传）
     * 已有待上传文件时继续追加；否则作为新一批任务。前置校验不通过的不进入待上传队列。
     */
    uploadWarehouseFiles(files) {
      const library = this.activeLibrary
      if (!library) {
        this.showAlert('请先选择或添加文件库')
        return
      }
      if (this.warehouseUploading) return

      const fileList = Array.prototype.slice.call(files || [])
      if (!fileList.length) return

      // 存在待上传任务时追加到当前列表，否则替换上一批结果
      const existingReadyTasks = this.warehouseUploadTasks.filter(task => task.status === 'ready')
      const hasReadyStage = existingReadyTasks.length > 0
      if (existingReadyTasks.length + fileList.length > WAREHOUSE_UPLOAD_MAX_COUNT) {
        this.showAlert(
          `单批最多选择 ${WAREHOUSE_UPLOAD_MAX_COUNT} 个文件，当前待上传 ${existingReadyTasks.length} 个，本次选择了 ${fileList.length} 个`
        )
        return
      }

      // 前置校验：类型、大小、与已入库文件重名、同批文件重名；不通过的直接标为失败且不进入待上传队列
      const batchFileNames = {}
      existingReadyTasks.forEach(task => {
        batchFileNames[task.fileName] = true
      })
      const tasks = fileList.map(file => {
        const displayName = String((file && file.name) || '')
        const fileName = displayName.split('.')[0].trim()
        const extension =
          displayName.indexOf('.') > -1 ? displayName.split('.').pop().toLowerCase() : ''
        let errorMessage = ''
        if (!fileName) {
          errorMessage = '文件名无效'
        } else if (WAREHOUSE_UPLOAD_ALLOWED_EXTENSIONS.indexOf(extension) === -1) {
          errorMessage = `不支持的文件类型，仅支持 ${WAREHOUSE_UPLOAD_ALLOWED_EXTENSIONS.join('/')}`
        } else if (file.size > WAREHOUSE_UPLOAD_MAX_SIZE) {
          errorMessage = `文件大小超过 ${WAREHOUSE_UPLOAD_MAX_SIZE / 1024 / 1024}MB 限制`
        } else if (library.files.indexOf(fileName) > -1) {
          errorMessage = `文件库「${library.name}」中已存在同名文件：${fileName}`
        } else if (batchFileNames[fileName]) {
          errorMessage = `所选文件中存在同名文件：${fileName}`
        }
        if (!errorMessage) batchFileNames[fileName] = true
        return this.createWarehouseUploadTask(file, displayName, fileName, library, errorMessage)
      })

      this.warehouseUploadTasks = hasReadyStage
        ? this.warehouseUploadTasks.concat(tasks)
        : tasks
      const rejectedCount = tasks.filter(task => !task.retryAllowed).length
      if (rejectedCount && this.$message) {
        this.$message.warning(`有 ${rejectedCount} 个文件未通过校验，详见上传列表`)
      }
    },
    /** 点击「开始上传」：将待上传任务统一转为等待队列并启动并发池 */
    startWarehouseUploads() {
      if (this.warehouseUploading) return
      const readyTasks = this.warehouseUploadTasks.filter(task => task.status === 'ready')
      if (!readyTasks.length) return
      readyTasks.forEach(task => {
        task.status = 'waiting'
        task.progress = 0
        task.errorMessage = ''
        task.autoRetriesLeft = WAREHOUSE_UPLOAD_AUTO_RETRY
        task.retryAllowed = true
      })
      this.warehouseBatchActive = true
      this.pumpWarehouseQueue()
    },
    /** 移除待上传文件（仅待上传阶段可移除） */
    removeWarehouseTask(task) {
      if (!task || task.status !== 'ready') return
      const index = this.warehouseUploadTasks.indexOf(task)
      if (index > -1) this.warehouseUploadTasks.splice(index, 1)
    },
    /** 创建单个上传任务；前置校验不通过的文件直接置为失败且不显示重试按钮 */
    createWarehouseUploadTask(file, displayName, fileName, library, errorMessage) {
      return {
        id: `wh_${Date.now()}_${Math.random().toString(36).slice(2, 8)}`,
        file, // 保留原始 File 对象，重试时复用，无需重新选择文件
        displayName: displayName || fileName || '未命名文件',
        fileName,
        sizeText: FileHelper.humanFileSize((file && file.size) || 0),
        libraryId: library.id,
        libraryIndexName: library.indexName,
        libraryName: library.name,
        status: errorMessage ? 'failed' : 'ready',
        progress: 0,
        errorMessage: errorMessage || '',
        retryAllowed: !errorMessage,
        autoRetriesLeft: WAREHOUSE_UPLOAD_AUTO_RETRY
      }
    },
    /** 并发池调度：进行中任务数未达上限时，按顺序启动等待中的任务 */
    pumpWarehouseQueue() {
      if (this.warehouseDestroyed) return
      let activeCount = this.warehouseUploadTasks.filter(task => task.status === 'uploading').length
      while (activeCount < WAREHOUSE_UPLOAD_CONCURRENCY) {
        const nextTask = this.warehouseUploadTasks.find(task => task.status === 'waiting')
        if (!nextTask) break
        this.startWarehouseUploadTask(nextTask)
        activeCount += 1
      }
      this.checkWarehouseBatchDone()
    },
    /** 全部任务结束后汇总结果并给出一次整体提示 */
    checkWarehouseBatchDone() {
      if (this.warehouseDestroyed || !this.warehouseBatchActive) return
      const pending = this.warehouseUploadTasks.some(
        task => task.status === 'waiting' || task.status === 'uploading'
      )
      if (pending) return
      this.warehouseBatchActive = false
      const summary = this.warehouseUploadSummary
      const parts = []
      if (summary.success) parts.push(`成功 ${summary.success} 个`)
      if (summary.failed) parts.push(`失败 ${summary.failed} 个`)
      if (summary.cancelled) parts.push(`已取消 ${summary.cancelled} 个`)
      const text = `上传结束：${parts.join('，') || '无任务'}`
      if (!this.$message) return
      if (summary.failed) this.$message.warning(text)
      else if (!summary.success && summary.cancelled) this.$message.info(text)
      else this.$message.success(text)
    },
    /** 启动单个文件上传：复用现有单文件接口 uploadTaskFile，独立进度与取消令牌 */
    startWarehouseUploadTask(task) {
      task.status = 'uploading'
      task.progress = 0
      task.errorMessage = ''

      const cancelSource = axios.CancelToken.source()
      this.warehouseCancelSources[task.id] = cancelSource

      const formData = new FormData()
      formData.append('userId', this.resolveUserId())
      formData.append('indexName', task.libraryIndexName)
      formData.append('file', task.file)
      formData.append('fileName', task.fileName)

      uploadTaskFile(formData, {
        cancelToken: cancelSource.token,
        timeout: WAREHOUSE_UPLOAD_TIMEOUT,
        skipErrorHandling: true, // 逐文件错误在列表展示，不弹全局 toast
        onUploadProgress: event => {
          if (task.status !== 'uploading') return
          const total = (event && event.total) || (task.file && task.file.size) || 0
          if (!total) return
          const loaded = (event && event.loaded) || 0
          const percent = Math.min(99, Math.round((loaded / total) * 100))
          if (percent > task.progress) task.progress = percent
        }
      })
        .then(res => {
          if (!this.isApiSuccess(res)) {
            // 业务失败（HTTP 200 但 code 非 0）：不自动重试，允许手动重试
            this.handleWarehouseUploadFailure(
              task,
              this.getApiMessage(res, '文件上传失败，请重试'),
              false
            )
            return
          }
          task.status = 'success'
          task.progress = 100
          task.errorMessage = ''
          const library =
            this.fileLibraries.find(lib => lib.id === task.libraryId) || this.activeLibrary
          if (library && library.files.indexOf(task.fileName) === -1) {
            library.files.push(task.fileName)
          }
          this.addHistory('文件上传', `文件库「${task.libraryName}」上传文件：${task.fileName}`)
        })
        .catch(error => {
          if (axios.isCancel(error)) {
            task.status = 'cancelled'
            task.progress = 0
            task.errorMessage = '已取消'
            return
          }
          const status = error && error.response && error.response.status
          // 网络错误 / 超时（无 response）与 5xx 自动重试；4xx 不自动重试
          const autoRetryable = !status || status >= 500
          this.handleWarehouseUploadFailure(task, this.getWarehouseUploadError(error), autoRetryable)
        })
        .finally(() => {
          delete this.warehouseCancelSources[task.id]
          this.pumpWarehouseQueue()
        })
    },
    /** 上传失败处理：可重试错误自动重试一次后回到等待队列，其余置为失败供手动重试 */
    handleWarehouseUploadFailure(task, message, autoRetryable) {
      if (autoRetryable && task.autoRetriesLeft > 0) {
        task.autoRetriesLeft -= 1
        task.status = 'waiting'
        task.progress = 0
        task.errorMessage = `${message}，正在自动重试`
        return
      }
      task.status = 'failed'
      task.progress = 0
      task.errorMessage = message || '文件上传失败，请重试'
      task.retryAllowed = true
    },
    /** 从 axios 错误中提取可读的上传失败原因 */
    getWarehouseUploadError(error) {
      const response = error && error.response
      const resData = response && response.data
      const serverMessage =
        resData && typeof resData === 'object' ? this.getApiMessage(resData, '') : ''
      if (serverMessage) return serverMessage
      const status = response && response.status
      if (!status) {
        return error && error.code === 'ECONNABORTED'
          ? '上传超时，请重试'
          : '网络异常，请检查网络后重试'
      }
      if (status === 401) return '登录失效，请重新登录'
      if (status === 403) return '无权限上传'
      if (status === 404) return '上传接口不存在'
      if (status >= 500) return `服务异常（${status}），请稍后重试`
      return `上传失败（${status}），请重试`
    },
    /** 单文件手动重试：复用原 File 对象重新入队，不影响其他文件 */
    retryWarehouseTask(task) {
      if (!task || task.status !== 'failed' || !task.retryAllowed) return
      task.status = 'waiting'
      task.progress = 0
      task.errorMessage = ''
      task.autoRetriesLeft = WAREHOUSE_UPLOAD_AUTO_RETRY
      task.retryAllowed = true
      this.warehouseBatchActive = true
      this.pumpWarehouseQueue()
    },
    /** 取消全部未完成任务：等待中的直接取消，上传中的通过 CancelToken 中断 */
    cancelWarehouseUploads() {
      this.warehouseUploadTasks.forEach(task => {
        if (task.status === 'waiting') {
          task.status = 'cancelled'
          task.progress = 0
          task.errorMessage = '已取消'
        } else if (task.status === 'uploading') {
          const source = this.warehouseCancelSources[task.id]
          if (source && typeof source.cancel === 'function') source.cancel('用户取消上传')
        }
      })
      // 若已无进行中的请求（例如仅剩等待中任务），直接做批次收尾
      if (!this.warehouseUploadTasks.some(task => task.status === 'uploading')) {
        this.checkWarehouseBatchDone()
      }
    },
    /** 组件销毁时中断所有进行中的上传请求 */
    abortWarehouseRequests() {
      Object.keys(this.warehouseCancelSources || {}).forEach(taskId => {
        const source = this.warehouseCancelSources[taskId]
        if (source && typeof source.cancel === 'function') source.cancel('component destroyed')
      })
      this.warehouseCancelSources = {}
    },
    /** 上传任务状态文案（上传中附带进度百分比，等待自动重试单独提示） */
    warehouseTaskStatusText(task) {
      if (!task) return ''
      if (task.status === 'waiting' && task.errorMessage) return '等待重试'
      if (task.status === 'uploading') return `上传中 ${task.progress}%`
      return WAREHOUSE_UPLOAD_STATUS_TEXT[task.status] || ''
    },
    /** 中文文件名转无声调全拼，作为接口需要的索引名 */
    toPinyin(value) {
      return pinyin(String(value || ''), { toneType: 'none', pattern: 'pinyin' }).replace(/\s+/g, '')
    }
  }
}
</script>

<style scoped>
/* 引文相关样式已移至 CitationView.vue */

.hidden-file-input {
  display: none;
}

/* 左侧面板布局 */
.left-container {
  width: 45%;
  height: 100%;
  overflow: hidden;
  border-right: 1px solid #e5e9ea;
  display: flex;
  flex-direction: column;
  position: relative;
  min-height: 0;
}

.left-scroll-area {
  flex: 1;
  overflow-y: auto;
  min-height: 0;
  padding-bottom: 15px;
  display: flex;
  flex-direction: column;
  position: relative;
}

.text-input {
  width: 100%;
  height: 100px;
  padding: 10px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  resize: vertical;
  font-size: 11px;
}

/* 构建分析分类体系：模板输入区 */
.category-template-card {
  position: relative;
  border: 1px solid var(--border-color, #d5d5d5);
  border-radius: 2px;
  background: #fff;
  min-height: 60px;
  box-sizing: border-box;
  display: flex;
  align-items: stretch;
  margin-top: 8px;
}

.category-template-input {
  width: 100%;
  height: 240px;
  min-height: 58px;
  resize: none;
  border: none;
  border-radius: 0;
  padding-right: 10px;
}

.category-template-hint {
  position: absolute;
  top: 8px;
  right: 10px;
  left: 10px;
  color: #999;
  font-size: 12px;
  line-height: 1.7;
  pointer-events: none;
}

.category-template-tree {
  height: 58px;
  border: none;
  border-radius: 2px;
}

.category-section-title {
  align-items: flex-start;
}
.category-section-title > span {
  line-height: 26px;
}
/* 标题区因下方模板下载链接变高，红色竖条需对齐标题文字中心（26px / 2）而非整个容器高度 */
.section-title.category-section-title::before {
  top: 13px;
}

.section-actions-compact {
  display: flex;
  align-items: flex-start;
}
.section-actions-compact > * {
  margin-right: 16px;
}
.section-actions-compact > *:last-child {
  margin-right: 0;
}

/* 按钮 + 下方「模板下载」的纵向组合 */
.action-stack {
  display: flex;
  flex-direction: column;
  align-items: center;
  flex-shrink: 0;
}
.template-download-link {
  margin-top: 4px;
  color: var(--primary-red);
  font-size: 11px;
  font-weight: 400;
  line-height: 14px;
  text-decoration: none;
  white-space: nowrap;
  cursor: pointer;
}
.template-download-link:hover {
  text-decoration: underline;
}

/* 分类学习资料：上传按钮与文件名展示共用同一宽度 */
.study-upload-btn {
  width: 110px;
  box-sizing: border-box;
  padding-left: 0;
  padding-right: 0;
}

.study-file-chip {
  display: inline-flex;
  align-items: center;
  width: 110px;
  height: 26px;
  padding: 0 4px 0 8px;
  box-sizing: border-box;
  border: 1px solid var(--primary-red);
  border-radius: var(--radius-sm);
  background: #fff;
  color: var(--primary-red);
  font-size: 10px;
  font-weight: 500;
}

.study-file-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}

.study-file-close {
  flex-shrink: 0;
  width: 16px;
  height: 16px;
  margin-left: 2px;
  padding: 0;
  border: none;
  background: transparent;
  color: #999;
  font-size: 14px;
  line-height: 16px;
  cursor: pointer;
}

.study-file-close:hover {
  color: var(--primary-red);
}

/* 构建分析分类体系：输入与分类选择 */
/* 分类体系内部下方内容（模板输入区 / 辅助构建 / 输入与分类选择）：左右间距 30px */
.category-build-wrap {
  padding-left: 20px;
}

.keyword-search-box {
  margin-top: 10px;
  margin-bottom: 10px;
  border: 1px dashed #dcdcdc;
  border-radius: 4px;
  background: #fafafa;
  padding: 10px;
}

.keyword-search-title {
  color: #333;
  font-size: 12px;
  margin-bottom: 8px;
}

.keyword-textarea-wrap {
  margin-bottom: 10px;
}

/* 去掉关键词输入框右下角拖拽手柄（全局 .text-input 默认 resize: vertical） */
.keyword-text-input {
  min-height: 72px;
  border: 1px solid #f2b7b1;
  border-radius: 2px;
  resize: none;
}

.keyword-search-actions {
  display: flex;
  justify-content: flex-end;
}
.keyword-search-actions > * {
  margin-left: 8px;
}
.keyword-search-actions > *:first-child {
  margin-left: 0;
}

/* 左侧底部固定操作栏 */
.left-fixed-footer {
  flex-shrink: 0;
  height: 60px;
  border-top: 1px solid #f0f0f0;
  background: #fff;
  display: flex;
  align-items: center;
  justify-content: center;
}

.left-fixed-btn {
  /* 与右侧操作栏 btn-sm 按钮尺寸一致（padding 4px 10px / font-size 10px），高度适度加高 */
  min-width: 56px;
  height: 26px;
  margin-right: 20px;
  display: inline-flex;
  align-items: center;
  justify-content: center;
  box-sizing: border-box;
}

/* 分类模板只读树展示 */
.word-tree-items {
  flex: 1;
  border: 1px solid var(--border-color, #d5d5d5);
  border-radius: 4px;
  padding: 4px 8px;
  background: #fafafa;
  height: 240px;
  overflow-y: auto;
  box-sizing: border-box;
}
.word-tree-node {
  padding: 2px 0;
  font-size: 12px;
  line-height: 1.6;
}
.word-tree-label {
  color: #333;
}

/* 分析材料入库区：文件库区域左右间距 30px */
.warehouse-upload-wrap {
  padding: 0 30px;
}

.warehouse-upload-row {
  margin-bottom: 8px;
}

/* 文件库下拉框宽度（沿用 optional-select 的边框/字号风格） */
.warehouse-library-select {
  min-width: 160px;
  height: 26px;
  line-height: 26px;
}

/* 分析材料入库区：批量拖拽选择文件区域 */
.warehouse-drop-zone {
  display: flex;
  align-items: center;
  justify-content: center;
  min-height: 32px;
  margin-bottom: 8px;
  padding: 4px 10px;
  box-sizing: border-box;
  border: 1px dashed #d5d5d5;
  border-radius: 2px;
  background: #fafafa;
  color: #888;
  font-size: 11px;
  line-height: 1.6;
  text-align: center;
  cursor: pointer;
}
.warehouse-drop-zone:hover {
  border-color: #c0c4cc;
  color: #606266;
}
.warehouse-drop-zone--active {
  border-color: var(--primary-red);
  background: #fff5f5;
  color: var(--primary-red);
}
.warehouse-drop-zone--disabled {
  cursor: not-allowed;
  opacity: 0.6;
}

/* 分析材料入库区：批量上传任务列表 */
.warehouse-upload-panel {
  margin-bottom: 4px;
  padding: 6px 8px;
  border: 1px solid #e8e8e8;
  border-radius: 2px;
  background: #fafafa;
}
.warehouse-upload-summary {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 4px;
  color: #666;
  font-size: 11px;
  line-height: 1.6;
}
.warehouse-upload-actions {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  margin-left: 8px;
}
.warehouse-upload-start,
.warehouse-upload-cancel {
  flex-shrink: 0;
}
.warehouse-upload-start + .warehouse-upload-cancel {
  margin-left: 8px;
}
.warehouse-upload-list {
  max-height: 180px;
  margin: 0;
  padding: 0;
  overflow-y: auto;
  list-style: none;
}
.warehouse-upload-item {
  padding: 4px 0;
  border-top: 1px dashed #ececec;
}
.warehouse-upload-item:first-child {
  border-top: none;
}
.warehouse-upload-item-main {
  display: flex;
  align-items: center;
  font-size: 11px;
  line-height: 1.6;
}
.warehouse-upload-name {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: #333;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.warehouse-upload-size {
  flex-shrink: 0;
  margin-left: 8px;
  color: #999;
}
.warehouse-upload-status {
  flex-shrink: 0;
  margin-left: 8px;
}
.warehouse-upload-status--waiting {
  color: #909399;
}
.warehouse-upload-status--uploading {
  color: var(--primary-red);
}
.warehouse-upload-status--success {
  color: #67c23a;
}
.warehouse-upload-status--failed {
  color: #f56c6c;
}
.warehouse-upload-status--cancelled {
  color: #909399;
}
.warehouse-upload-retry,
.warehouse-upload-remove {
  flex-shrink: 0;
  height: 20px;
  margin-left: 8px;
  padding: 0 6px;
  font-size: 10px;
}
.warehouse-upload-progress {
  height: 4px;
  margin-top: 3px;
  overflow: hidden;
  border-radius: 2px;
  background: #ececec;
}
.warehouse-upload-progress-bar {
  height: 100%;
  background: var(--primary-red);
  transition: width 0.15s ease;
}
.warehouse-upload-error {
  margin-top: 2px;
  color: #f56c6c;
  font-size: 10px;
  line-height: 1.4;
  word-break: break-all;
}

.optional-row .optional-item {
  margin-right: 14px;
}

/* 重要文件弹窗 */
.important-file-mask {
  position: fixed;
  inset: 0;
  z-index: 1998;
  background: rgba(0, 0, 0, 0.35);
}
.important-file-modal {
  position: fixed;
  z-index: 1999;
  left: 50%;
  top: 18%;
  width: min(970px, calc(100vw - 40px));
  height: min(440px, calc(100vh - 80px));
  transform: translateX(-50%);
  display: flex;
  flex-direction: column;
  overflow: hidden;
  background: #fff;
  border-radius: 4px;
  box-shadow: 0 8px 28px rgba(0, 0, 0, 0.22);
}
.important-file-header {
  position: relative;
  height: 52px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  padding: 0 52px 0 20px;
  border-bottom: 1px solid #e8e8e8;
}
.important-file-title {
  flex: 1;
  font-size: 16px;
  font-weight: 600;
  color: #333;
}
.important-file-close {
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
.important-file-close:hover {
  color: var(--primary-red);
}
.important-file-body {
  flex: 1;
  min-height: 0;
  display: flex;
  padding: 16px;
  overflow: hidden;
}
.important-file-list {
  width: 100%;
  min-width: 0;
  overflow: auto;
  transition: width 0.2s ease;
}
.important-file-list.with-detail {
  width: 52%;
  padding-right: 16px;
}
.important-file-detail {
  width: 48%;
  min-width: 0;
  border-left: 1px solid #e8e8e8;
  display: flex;
  flex-direction: column;
}
.important-file-detail-toolbar {
  height: 34px;
  flex-shrink: 0;
  display: flex;
  align-items: center;
  gap: 12px;
  padding-left: 16px;
  color: #333;
  font-size: 13px;
}
.important-file-detail-toolbar span {
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
}
.important-file-content {
  flex: 1;
  margin: 8px 0 0 16px;
  padding: 16px;
  overflow: auto;
  border: 1px solid #e8e8e8;
  background: #fff;
  font-size: 14px;
  line-height: 1.8;
}
/* 重要文件操作列：与任务队列一致的详情/置顶按钮间距 */
.important-file-list .action-btn {
  margin-right: 6px;
}
.important-file-list .action-btn:last-child {
  margin-right: 0;
}
:deep(.important-tag) {
  border-radius: 12px;
  border: 1px solid transparent;
  font-weight: 500;
}
:deep(.important-tag--status-running) {
  color: #9a5d00;
  background-color: #fff6e6;
  border-color: #f3d59f;
}
:deep(.important-tag--status-done) {
  color: #2f6b3b;
  background-color: #eef8f1;
  border-color: #bfdcc8;
}
:deep(.important-tag--status-failed) {
  color: #c9190b;
  background-color: #fdeceb;
  border-color: #f0bbb6;
}
:deep(.important-tag--status-unknown) {
  color: #606266;
  background-color: #f4f4f5;
  border-color: #d3d4d6;
}
.important-empty-content {
  color: #999;
  text-align: center;
  padding-top: 40px;
}

/* ======== 重要文件跑马灯 ======== */

/* 1. 约束按钮宽度并布局 */
.marquee-btn {
  width: 130px !important;       /* 固定宽度 */
  height: 26px !important;       /* 固定高度，防止被撑开 */
  overflow: hidden !important;
  padding: 0 8px !important;     /* 强制覆盖全局 padding */
  display: flex !important;
  flex-direction: row !important;
  align-items: center !important;
  justify-content: flex-start !important;
  position: relative;
  box-sizing: border-box;
}

/* 2. 固定部分 */
.marquee-fixed {
  flex-shrink: 0 !important;        /* 绝对不允许收缩 */
  white-space: nowrap !important;   /* 强制不换行 */
  color: #d90000;
  margin-right: 4px;
}

/* 3. 滚动外层容器 */
.marquee-wrap {
  flex: 1;
  min-width: 0;          /* 允许被挤压 */
  overflow: hidden;      /* 隐藏超出部分 */
  position: relative;
  display: flex;
  align-items: center;
  white-space: nowrap !important; /* 关键修复：外层也不许换行 */
}

/* 4. 内部滚动内容 */
.marquee-content {
  display: flex;
  white-space: nowrap !important;
  /* 动画：名称 时间 匀速 无限循环 */
  animation: scroll-left 8s linear infinite;
}

/* 5. 单个文本样式 */
.marquee-text {
  display: inline-block;
  white-space: nowrap !important; /* 文本本身绝对不换行 */
  padding-right: 30px; /* 两段文字之间的滚动间距 */
}

/* 6. 鼠标悬浮时暂停滚动（提升用户体验） */
.marquee-btn:hover .marquee-content {
  animation-play-state: paused;
}

/* 7. 定义滚动动画 */
@keyframes scroll-left {
  0% {
    transform: translateX(0);
  }
  100% {
    transform: translateX(-50%);
  }
}
</style>
