<template>
  <div class="panel ai-expand-section">
    <div style="margin-top: 12px;">
      <div ref="optionalBox" :class="['optional-conditions', { stuck: optionalStuck }]">
        <div class="section-title">
          <span>选定分析的范围</span>
          <div v-if="selectedCategory === 'jianyi'" class="section-title-actions">
            <!-- 标签：打开标签检索弹框（仅建议库） -->
            <button
              type="button"
              class="btn btn-outline btn-sm"
              @click="tagModalVisible = true"
            >
              标签检索
            </button>
            <!-- 原系统搜索查询：仅来源库选中建议库时展示在右上角 -->
            <button
              type="button"
              class="btn btn-outline btn-sm"
              @click="$emit('advise-search')"
            >
              原系统搜索查询
            </button>
          </div>
          <!-- <div v-if="showHeaderActions" class="section-actions">
            <button class="btn btn-sm" @click="onSearch">检索聚类</button>
            <button class="btn btn-outline btn-sm" @click="onReset">重置选择</button>
          </div> -->
        </div>
        <div class="optional-controls">
          <div class="optional-row">
            <div class="optional-item">
              <label class="optional-label">来源库：</label>
              <el-select v-model="selectedCategory" class="optional-el-select" placeholder="请选择" @change="onCategoryChange">
                <el-option v-for="c in categories" :key="c.value" :label="c.label" :value="c.value"></el-option>
              </el-select>
            </div>
            <div class="optional-item">
              <label class="optional-label">会议届次：</label>
              <el-select v-model="selectedSession" multiple collapse-tags popper-append-to-body popper-class="optional-el-select-dropdown" class="optional-el-select" placeholder="全部" @change="onSessionChange">
                <el-option v-for="s in availableSessions" :key="s.value" :label="s.label" :value="s.value"></el-option>
              </el-select>
            </div>
          </div>
          <div class="optional-row">
            <div class="optional-item">
              <label class="optional-label">代表：</label>
              <input v-model="selectedRepresentative" class="optional-select" placeholder="请输入代表姓名" type="text" />
            </div>
            <div class="optional-item">
              <label class="optional-label">代表团：</label>
              <template v-if="delegationList.length === 1">
                <input :value="delegationList[0].label" class="optional-select" disabled />
              </template>
              <el-select v-else v-model="selectedDelegation" multiple collapse-tags popper-append-to-body popper-class="optional-el-select-dropdown" class="optional-el-select" placeholder="全部">
                <el-option v-for="d in delegationList" :key="d.value" :label="d.label" :value="d.value"></el-option>
              </el-select>
            </div>
          </div>
          <div class="optional-row" v-if="selectedCategory === 'jianyi'">
            <div class="optional-item">
              <label class="optional-label">承办单位：</label>
              <el-select v-model="selectedCbdw" filterable clearable popper-append-to-body popper-class="optional-el-select-dropdown" @filter-change="onCbdwFilter" class="optional-el-select" placeholder="请输入或选择承办单位">
                <el-option v-for="d in userDeptName" :key="d.sysDeptId" :label="d.deptName" :value="d.deptName" />
              </el-select>
            </div>
            <div class="optional-item">
              <label class="optional-label">承办类型：</label>
              <el-select v-model="selectedCblx" multiple collapse-tags popper-append-to-body popper-class="optional-el-select-dropdown" class="optional-el-select" placeholder="请选择">
                <el-option v-for="d in filterCblx" :key="d.value" :label="d.label" :value="d.value"></el-option>
              </el-select>
            </div>
          </div>
          <div class="optional-row" v-if="selectedCategory === 'jianyi'">
            <div class="optional-item">
              <label class="optional-label">重点建议：</label>
              <el-select v-model="selectedKeyProposal" multiple collapse-tags popper-append-to-body popper-class="optional-el-select-dropdown" class="optional-el-select" placeholder="请选择" @visible-change="onKeyProposalVisibleChange">
                <el-option v-for="d in keyProposalList" :key="d.label" :label="d.label" :value="d.value"></el-option>
              </el-select>
            </div>
            <div class="optional-item">
              <label class="optional-label">编号：</label>
              <input v-model="selectedBh" class="optional-select" placeholder="请输入编号，以中文逗号或英文逗号分隔" type="text" />
            </div>
          </div>
          <!-- 建议分类、二级、三级暂注释 -->
          <!--
          <div class="optional-row">
            <div class="optional-item">
              <label class="optional-label">建议分类：</label>
              <el-select
                v-model="selectedProposalCategory"
                class="optional-el-select"
                placeholder="请选择"
                clearable
                popper-append-to-body
                popper-class="outline-tree-select-dropdown"
                :loading="proposalCategoryLoading"
                @change="onProposalCategoryChange"
              >
                <el-option
                  v-for="item in proposalCategoryFirstOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </div>
            <div class="optional-item">
              <label class="optional-label">二级：</label>
              <el-select
                v-model="selectedProposalCategorySecond"
                class="optional-el-select"
                placeholder="请选择"
                clearable
                popper-append-to-body
                popper-class="outline-tree-select-dropdown"
                @change="onProposalCategorySecondChange"
              >
                <el-option-group
                  v-for="group in proposalCategorySecondGroups"
                  :key="group.value"
                  :label="group.label"
                >
                  <el-option
                    v-for="item in group.children"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-option-group>
              </el-select>
            </div>
            <div class="optional-item">
              <label class="optional-label">三级：</label>
              <el-select
                v-model="selectedProposalCategoryThird"
                class="optional-el-select"
                placeholder="请选择"
                clearable
                popper-append-to-body
                popper-class="outline-tree-select-dropdown"
              >
                <el-option-group
                  v-for="group in proposalCategoryThirdGroups"
                  :key="group.value"
                  :label="group.label"
                >
                  <el-option
                    v-for="item in group.children"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-option-group>
              </el-select>
            </div>
          </div>
          -->
        </div>
        <div v-if="selectedCategory === 'jianyi'" class="optional-controls outline-summary-filter">
          <!-- 重要文件下拉：getVitalFile 中 type === 1 的重要文件（label=gsmc，value=result）；十五五规划纲要选项暂注释 -->
          <div class="optional-row">
            <div class="optional-item">
              <label class="optional-label outline-file-label">重要文件：</label>
              <el-select
                v-model="selectedVitalFile"
                class="optional-el-select"
                placeholder="请选择重要文件"
                filterable
                clearable
                popper-append-to-body
                popper-class="outline-tree-select-dropdown"
                :loading="vitalFileLoading || outlineTreeLoading"
                @change="onVitalFileChange"
                @visible-change="onVitalFileVisibleChange"
              >
                <!-- <el-option label="十五五规划纲要" :value="swwghFileValue"></el-option> -->
                <el-option
                  v-for="file in vitalFileOptions"
                  :key="file.value"
                  :label="file.label"
                  :value="file.value"
                ></el-option>
              </el-select>
            </div>
          </div>
          <div class="optional-row">
            <div class="optional-item">
              <label class="optional-label">篇：</label>
              <el-select
                v-model="selectedPian"
                class="optional-el-select"
                placeholder="请选择"
                clearable
                popper-append-to-body
                popper-class="outline-tree-select-dropdown"
                @change="onPianChange"
              >
                <el-option
                  v-for="item in outlinePianOptions"
                  :key="item.value"
                  :label="item.label"
                  :value="item.value"
                />
              </el-select>
            </div>
            <div class="optional-item">
              <label class="optional-label">章：</label>
              <el-select
                v-model="selectedZhang"
                class="optional-el-select"
                placeholder="请选择"
                clearable
                popper-append-to-body
                popper-class="outline-tree-select-dropdown"
                @change="onZhangChange"
              >
                <el-option-group
                  v-for="group in outlineZhangGroups"
                  :key="group.value"
                  :label="group.label"
                >
                  <el-option
                    v-for="item in group.children"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-option-group>
              </el-select>
            </div>
            <div class="optional-item">
              <label class="optional-label">节：</label>
              <el-select
                v-model="selectedJie"
                class="optional-el-select"
                placeholder="请选择"
                clearable
                popper-append-to-body
                popper-class="outline-tree-select-dropdown"
                @change="onJieChange"
              >
                <el-option-group
                  v-for="group in outlineJieGroups"
                  :key="group.value"
                  :label="group.label"
                >
                  <el-option
                    v-for="item in group.children"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-option-group>
              </el-select>
            </div>
          </div>
          <div class="optional-row">
            <div class="optional-item">
              <label class="optional-label">句：</label>
              <el-select
                v-model="selectedJu"
                class="optional-el-select"
                placeholder="请选择"
                clearable
                popper-append-to-body
                popper-class="outline-tree-select-dropdown"
              >
                <el-option-group
                  v-for="group in outlineJuGroups"
                  :key="group.value"
                  :label="group.label"
                >
                  <el-option
                    v-for="item in group.children"
                    :key="item.value"
                    :label="item.label"
                    :value="item.value"
                  />
                </el-option-group>
              </el-select>
            </div>
          </div>
        </div>
        <div class="optional-controls">
          <div class="optional-row">
            <div class="optional-item">
              <label class="optional-label">关键词：</label>
              <div class="dual-textarea-wrapper">
                <!-- <textarea v-model="exactWordInput" class="optional-select dual-text-input" placeholder="请输入精准检索词（以、分隔）" /> -->
                <textarea v-model="exactWordInput" class="optional-select dual-text-input" placeholder="请输入精准检索词（以回车分隔）" />
                <button class="textarea-expand-btn" @click="openExpand('exact')" title="放大">⤢</button>
              </div>
            </div>
          </div>
        </div>
      </div>
    </div>
    <!-- <button style="float:right" class="btn btn-outline btn-sm" @click="tagModalVisible = true">标签检索</button> -->

    <!-- 标签检索弹框 -->
    <TagSearchModal :visible="tagModalVisible" @close="tagModalVisible = false" />
    <mask-editor
      v-model="exactWordInput"
      :visible.sync="showEditor"
      title="关键词"
      placeholder="请输入精准检索词（以回车分隔）"
      show-word-limit
      @confirm="handleConfirm"
      @cancel="handleCancel"
    />
    <!-- 放大输入框 -->
  </div>
</template>

<script>
import SearchHelper from '../../../utils/classes/SearchHelper'
import { getProposalCategoryList } from '../../../api/zhaiyao'
import '../../../utils/congressSession'
import { getSearchTree } from '../../../api/login'
import { getVitalFile, getTree } from '../../../api/zytask'
import { ensureBzSession, doBzLogin, getUserId } from '../../../utils/session'
import { mapState } from 'vuex'
import axios from 'axios'
import TagSearchModal from './TagSearchModal.vue'
import MaskEditor from './MaskEditor.vue'

/** 「重要文件」下拉中的固定选项：十五五规划纲要（树数据取自 /task/tree） */
const SWWGH_FILE_VALUE = '__swwgh__'
const SWWGH_FILE_LABEL = '十五五规划纲要'

export default {
  name: 'FilterConditions',
  components: { TagSearchModal, MaskEditor },
  watch: {
    exactWordInput() {
      this.$emit('update:exact-word', this.exactWordInput)
      this.emitTaskAiObjParams()
    },
    fuzzyWordInput() { this.$emit('update:fuzzy-word', this.fuzzyWordInput) },
    fuzzyWords() { this.emitTaskAiObjParams() },

    // 当前选中的代表团/承办单位直接写入 dict store，供右侧分析报告弹窗作为下拉默认值
    selectedDelegation(val) {
      const current = Array.isArray(val) && val.length === 1 ? val[0] : ''
      this.$store.commit('dict/SET_DELEGATION_VALUE', current)
    },
    selectedCbdw(val) {
      this.$store.commit('dict/SET_CBDW_VALUE', val || '')
    },
    // 字典全量到达后，若用户范围内只剩一个代表团则自动选中（label 与 value 统一使用 label）
    dictDelegations() {
      if (this.delegationOptions.length === 1 && !this.selectedDelegation.length) {
        this.selectedDelegation = [this.delegationOptions[0].label]
      }
    }
  },
  props: {
    categories: { type: Array, default: () => [] },
    budgetExactWords: { type: Array, default: () => [] },
    showHeaderActions: { type: Boolean, default: true },
    externalSelectedKeywords: { type: Array, default: () => [] },
    externalSelectedSegmentContents: { type: Array, default: () => [] },
    // 由父组件（AdviceClusterLeft）计算好的模糊词（含模糊词模板叶节点 + 入库区文件）
    fuzzyWords: { type: String, default: '' },
    // 入库区已选文件（仅用于操作历史展示）
    warehouseLabels: { type: Array, default: () => [] }
    // 说明：十五五规划纲要的树数据由 getSearchTree() 提供，
    // 用户上传的重要文件树由 getTree(result) 提供（下拉 value 即 getVitalFile 行的 result 字段）。
  },
  emits: ['search', 'reset', 'category-change', 'advise-search', 'update:exact-word', 'update:fuzzy-word'],
  data() {
    return {
      selectedCategory: 'jianyi',
      selectedSession: [],
      selectedDelegation: [],
      selectedRepresentative: '',
      selectedCbdw: '',
      selectedCblx: [],
      selectedKeyProposal: [],
      selectedBh: '',
      fuzzyWordInput: '',
      exactWordInput: '',
      optionalStuck: false,
      tagModalVisible: false,
      jieci: '',
      dynamicSessionOptions: [],
      sessionSelectionTouched: false,
      keyProposalList: [], // 重点建议（重命名避免与导入函数冲突）
      keyProposalLoading: false,
      keyProposalLoadFailed: false,
      // ===== 重要文件下拉：十五五规划纲要 + getVitalFile 返回的用户重要文件 =====
      // 十五五规划纲要选项暂注释，默认不选中
      // selectedVitalFile: SWWGH_FILE_VALUE,
      selectedVitalFile: '',
      swwghFileValue: SWWGH_FILE_VALUE,
      vitalFileOptions: [],
      vitalFileLoading: false,
      outlineTreeLoading: false,
      // 按文件缓存解析后的篇/章/节/句树，切换下拉时无需重复请求（仅缓存非空结果）
      outlineTreeCache: {},
      // 请求令牌：快速切换文件时丢弃过期响应，避免旧文件数据覆盖新文件
      outlineRequestToken: 0,
      // ===== 十五五规划纲要：接口解析后的树数据 =====
      outlineTreeData: [],
      selectedPian: '',
      selectedZhang: '',
      selectedJie: '',
      selectedJu: '',
      proposalCategoryTree: [],
      proposalCategoryLoading: false,
      selectedProposalCategory: '',
      selectedProposalCategorySecond: '',
      selectedProposalCategoryThird: '',
      showEditor: false,
      FileIdCurrent: '', // 当前选中的重要文件
      filterCblx: [
        { value: '主办', label: '主办' },
        { value: '独办', label: '独办' },
        { value: '协办', label: '协办' },
        { value: '分办', label: '分办' },
        { value: '参阅', label: '参阅' }
      ]
    }
  },
  computed: {
    availableSessions() {
      // return this.dynamicSessionOptions.length ? this.dynamicSessionOptions : this.filterSessions
      return this.dynamicSessionOptions.length ? this.dynamicSessionOptions : []
    },

    proposalCategoryFirstOptions() {
      return this.proposalCategoryTree.map(node => this.buildOutlineItem(node))
    },

    proposalCategorySecondGroups() {
      if (!this.selectedProposalCategory) return []
      const parent = this.proposalCategoryTree.find(
        node => node.value === this.selectedProposalCategory
      )
      if (!parent) return []
      return [{
        value: parent.value,
        label: parent.label,
        children: (parent.children || []).map(node => this.buildOutlineItem(node))
      }]
    },

    proposalCategoryThirdGroups() {
      if (!this.selectedProposalCategorySecond) return []
      const parent = this.proposalCategoryTree.find(
        node => node.value === this.selectedProposalCategory
      )
      if (!parent) return []
      const child = (parent.children || []).find(
        node => node.value === this.selectedProposalCategorySecond
      )
      if (!child) return []
      return [{
        value: child.value,
        label: child.label,
        children: (child.children || []).map(node => this.buildOutlineItem(node))
      }]
    },

    selectedProposalCategoryName() {
      const selectedValue = this.selectedProposalCategoryThird ||
        this.selectedProposalCategorySecond ||
        this.selectedProposalCategory
      const findNode = nodes => {
        for (const node of nodes) {
          if (node.value === selectedValue) return node
          const found = findNode(node.children || [])
          if (found) return found
        }
        return null
      }
      const selectedNode = selectedValue ? findNode(this.proposalCategoryTree) : null
      return selectedNode ? selectedNode.label : ''
    },

    /* ==================== 十五五规划纲要下拉数据 ==================== */
    // 篇下拉：无分组，直接平铺所有篇
    outlinePianOptions() {
      return this.outlineTreeData.map(p => this.buildOutlineItem(p))
    },

    // 章下拉：未选篇时返回空，选了篇才展示该篇下的章（按篇分组）
    outlineZhangGroups() {
      if (!this.selectedPian) return []
      const pian = this.outlineTreeData.find(p => p.value === this.selectedPian)
      if (!pian) return []
      return [{
        value: pian.value,
        label: pian.label,
        children: (pian.children || []).map(z => this.buildOutlineItem(z))
      }]
    },

    // 节下拉：未选章时返回空，选了章才展示该章下的节（按章分组）
    outlineJieGroups() {
      if (!this.selectedZhang) return []
      const zhang = this.findOutlineNodeById(this.selectedZhang, 2)
      if (!zhang) return []
      return [{
        value: zhang.value,
        label: zhang.label,
        children: (zhang.children || []).map(j => this.buildOutlineItem(j))
      }]
    },

    // 句下拉：未选节时返回空，选了节才展示该节下的句（按节分组）
    outlineJuGroups() {
      if (!this.selectedJie) return []
      const jie = this.findOutlineNodeById(this.selectedJie, 3)
      if (!jie) return []
      return [{
        value: jie.value,
        label: jie.label,
        children: (jie.children || []).map(ju => this.buildOutlineItem(ju))
      }]
    },

    /* ==================== 字典相关 ==================== */
    // 字典全量数据统一从 dict store 读取（接口由 store action 拉取，不做用户范围过滤）
    ...mapState('dict', {
      dictDelegations: 'allDelegations',
      dictCbdw: 'allCbdw'
    }),
    // 代表团下拉选项：字典全量再按用户管理范围过滤（仅左侧筛选使用）
    // 注意：item.value 已统一为显示名（与 label 相同），管理范围按字典编号 item.id 匹配
    delegationOptions() {
      const manageDepts = this.userInfo?.manageDepts
      if (manageDepts?.length && manageDepts[0]?.managePubDbtId !== undefined) {
        return this.dictDelegations.filter(
          item => String(manageDepts[0].managePubDbtId) === String(item.id)
        )
      }
      return this.dictDelegations
    },
    delegationList() {
      return this.delegationOptions
    },
    // 承办单位下拉选项：接口全量再按用户部门级别过滤；只剩一个代表团时展示全部部门
    userDeptName() {
      const all = this.dictCbdw
      if (this.delegationOptions.length === 1) return all
      const userDeptInfo = this.userInfo?.sysDeptLevelCode
      if (!Array.isArray(userDeptInfo)) return all
      const filtered = all.filter(dept => userDeptInfo.includes(dept.sysDeptId))
      return filtered.length ? filtered : all
    }
  },
  created() {
    if (this.availableSessions.length) {
      this.selectedSession = [this.availableSessions[0].value]
    }
    this.userInfo = this.getLocalStorageJSON('userInfo') || {}
    this.emitTaskAiObjParams()
    // 重点建议接口（keyProposalSelect）依赖 bz 登录（OPEN_LOGIN）建立的会话 cookie，
    // 必须等 cookie 写入后才能正确调用（其余页面请求都在登录成功之后，无需处理）：
    // 生产环境守卫已登录，此处 ensureBzSession() 直接复用其结果（无额外请求）；
    // 开发环境守卫跳过登录，这里首次调用会触发登录，完成后 cookie 写入再拉重点建议。
    // 链路：登录（cookie 写入）→ 字典 → 届次 → 重点建议
    ensureBzSession().catch(err => {
      console.warn('bz 登录失败，重点建议可能不可用：', err)
    }).then(() => this.$store.dispatch('dict/fetchAll'))
      .then(() => this.fetchSessionInfo())

    // 拉取「重要文件」下拉数据；十五五规划纲要选项暂注释，不再默认加载其篇/章/节/句结构
    this.fetchVitalFiles()
    // this.loadOutlineTree(SWWGH_FILE_VALUE)
    // 建议分类（含二级、三级）选项暂注释，不再请求分类树
    // this.fetchProposalCategoryTree()
  },
  methods: {
    /* ==================== 工具方法 ==================== */
    // 安全读取 localStorage 并解析 JSON
    getLocalStorageJSON(key) {
      try {
        const str = localStorage.getItem(key)
        return str ? JSON.parse(str) : null
      } catch (e) {
        console.error(`解析 localStorage[${key}] 失败`, e)
        return null
      }
    },

    /* ==================== 重要文件下拉 ==================== */
    fetchProposalCategoryTree() {
      this.proposalCategoryLoading = true
      return getProposalCategoryList()
        .then(res => {
          const rows = this.resolveProposalCategoryRows(res)
          if (!rows.length) {
            console.error('获取建议分类失败：响应中没有有效分类数据', res)
            this.proposalCategoryTree = []
            return
          }
          this.proposalCategoryTree = this.buildProposalCategoryTree(rows)
        })
        .catch(err => {
          console.error('获取建议分类请求异常：', err)
          this.proposalCategoryTree = []
        })
        .finally(() => {
          this.proposalCategoryLoading = false
        })
    },

    resolveProposalCategoryRows(res) {
      const pick = value => {
        if (Array.isArray(value)) return value
        if (typeof value === 'string') {
          try {
            return pick(JSON.parse(value))
          } catch (e) {
            return []
          }
        }
        if (!value || typeof value !== 'object') return []
        return pick(value.data)
      }
      return pick(res)
    },

    buildProposalCategoryTree(rows) {
      const nodes = new Map()
      const entries = []

      rows.forEach((row, index) => {
        if (!row || row.ttreeCode === undefined || row.ttreeCode === null) return
        const code = String(row.ttreeCode).trim()
        const label = String(row.ttreeName || '').trim()
        if (!code || !label) return

        const node = {
          value: code,
          label,
          children: [],
          order: row.ttreeOrder === null || row.ttreeOrder === undefined || row.ttreeOrder === ''
            ? NaN
            : Number(row.ttreeOrder),
          index
        }
        nodes.set(code, node)
        const path = String(row.tcodePath || '').split(',').map(part => part.trim()).filter(Boolean)
        if (path[path.length - 1] !== code) path.push(code)
        entries.push({ code, path })
      })

      const roots = []
      entries.forEach(({ code, path }) => {
        const node = nodes.get(code)
        if (!node) return
        const codeIndex = path.lastIndexOf(code)
        const parentCode = codeIndex > 0 ? path[codeIndex - 1] : ''
        const parent = nodes.get(parentCode)
        if (parent && parent !== node) {
          parent.children.push(node)
        } else {
          roots.push(node)
        }
      })

      const sortNodes = list => {
        list.sort((a, b) => {
          const aHasOrder = Number.isFinite(a.order)
          const bHasOrder = Number.isFinite(b.order)
          if (aHasOrder && bHasOrder && a.order !== b.order) return a.order - b.order
          if (aHasOrder !== bHasOrder) return aHasOrder ? -1 : 1
          return a.index - b.index
        })
        list.forEach(node => {
          delete node.order
          delete node.index
          sortNodes(node.children)
        })
        return list
      }

      return sortNodes(roots)
    },

    // 获取用户上传的重要文件列表（下拉数据来源）
    // userId 取不到时与左侧重要文件弹窗保持一致回退到 1234，
    // 避免登录信息尚未写入 localStorage 时下拉为空
    fetchVitalFiles() {
      const userId = getUserId() || '1234'
      if (this.vitalFileLoading) return Promise.resolve()
      this.vitalFileLoading = true
      return getVitalFile(userId)
        .then(res => {
          // 接口约定：code !== 0 视为失败；成功时 res.data 即重要文件数组
          if (res.code !== 0) {
            console.warn('获取重要文件列表失败：', res)
            return
          }
          const seen = {}
          const files = res.data
            .map(row => this.normalizeVitalFileRow(row))
            .filter(file => {
              if (!file) return false
              // 十五五规划纲要由下拉框固定提供（数据走 /task/tree），此处去重
              if (file.label === SWWGH_FILE_LABEL) return false
              if (seen[file.value]) return false
              seen[file.value] = true
              return true
            })
          // 置顶记录（status === 1）排在最前，其余保持接口返回顺序
          const pinned = files.filter(file => String(file.status) === '1')
          const rest = files.filter(file => String(file.status) !== '1')
          this.vitalFileOptions = pinned.concat(rest)
        })
        .catch(err => {
          console.warn('获取重要文件列表失败：', err)
        })
        .finally(() => {
          this.vitalFileLoading = false
        })
    },

    onVitalFileVisibleChange(visible) {
      // 每次展开重新拉取，保证在「重要文件」弹窗中新上传的文件能及时出现在下拉中
      if (visible) this.fetchVitalFiles()
    },

    // 重要文件行转下拉项（参照 AdviceClusterLeft 的重要文件列表）：
    // 只取 type === 1（已完成）的数据；arg 作为展示名，result 作为下拉值，
    // 选中后该值即作为 getTree 的 fileId 参数传给后端；
    // status 原样保留，用于把置顶（status === 1）的记录排到最前
    normalizeVitalFileRow(row) {
      if (!row || typeof row !== 'object') return null
      if (Number(row.type) !== 1) return null
      const rawLabel = String(row.arg || '').trim()
      // 接口返回的文件名（arg）去掉后缀名展示
      const label = rawLabel.replace(/\.[^./\\]+$/, '') || rawLabel
      const rawResult = row.result === undefined || row.result === null ? '' : String(row.result).trim()
      if (!label || !rawResult) return null
      return { value: rawResult, label, status: row.status }
    },

    onVitalFileChange(value) {
      // 切换文件时，篇/章/节/句的全部选中值失效
      this.resetOutlineSelection()
      this.loadOutlineTree(value)
    },

    resetOutlineSelection() {
      this.selectedPian = ''
      this.selectedZhang = ''
      this.selectedJie = ''
      this.selectedJu = ''
    },

    // 加载选定文件的篇/章/节/句树：
    // 十五五规划纲要走 /task/tree（getSearchTree），用户上传的重要文件走 /task/getTree?fileId=（值取重要文件的 result 字段）
    loadOutlineTree(fileValue) {
      // 先占位令牌：快速切换文件时，上一个请求的响应会被丢弃
      const requestToken = ++this.outlineRequestToken
      this.outlineTreeLoading = false
      // 切换/清除文件时先失效旧文件 id，避免请求返回前（或失败时）检索参数仍带旧文件
      this.FileIdCurrent = ''

      if (!fileValue) {
        this.outlineTreeData = []
        return
      }

      const cached = this.outlineTreeCache[fileValue]
      if (cached && Array.isArray(cached.tree) && cached.tree.length) {
        // 缓存命中时树与 fileId 一并恢复，否则清除后重选同一文件会因跳过请求导致 fileId 为空
        this.outlineTreeData = cached.tree
        this.FileIdCurrent = cached.fileId || ''
        return
      }

      this.outlineTreeLoading = true
      // 先清空旧文件数据，避免新树返回前还能选到上一个文件的篇章节
      this.outlineTreeData = []
      const request = fileValue === SWWGH_FILE_VALUE ? getSearchTree() : getTree(fileValue)

      request.then(res => {
        if (requestToken !== this.outlineRequestToken) return
        const fileId = res?.data?.fileId || ''
        this.FileIdCurrent = fileId
        const parsed = this.parseOutlineTree(this.resolveTreeData(res))
        this.outlineTreeData = parsed
        if (parsed.length) {
          // 只缓存解析出数据的结果，避免「处理中」的文件把空树永久缓存
          this.outlineTreeCache = { ...this.outlineTreeCache, [fileValue]: { tree: parsed, fileId } }
        } else {
          this.notifyOutlineEmpty(fileValue)
        }
      }).catch(err => {
        if (requestToken !== this.outlineRequestToken) return
        this.outlineTreeData = []
        console.error('获取重要文件篇章节结构失败：', err)
      }).finally(() => {
        if (requestToken === this.outlineRequestToken) this.outlineTreeLoading = false
      })
    },

    notifyOutlineEmpty(fileValue) {
      const file = this.vitalFileOptions.find(item => item.value === fileValue)
      const name = file ? file.label : SWWGH_FILE_LABEL
      if (this.$message && this.$message.warning) {
        this.$message.warning(`${name}暂无篇章节数据`)
      }
    },

    /* ==================== 十五五规划纲要：数据解析 ==================== */
    // 兼容多种响应包装结构，取出真正的 tree 数组
    // 常见结构（swwgh.json）：res.data.data.data.tree
    resolveTreeData(res) {
      const pick = value => {
        if (!value) return []
        if (Array.isArray(value)) return value
        if (typeof value === 'string') {
          try {
            return pick(JSON.parse(value))
          } catch (e) {
            return []
          }
        }
        if (typeof value !== 'object') return []
        const candidates = [
          value.tree,
          value?.data?.tree,
          value?.data?.data?.tree,
          value?.data?.data?.data?.tree
        ]
        for (const candidate of candidates) {
          const result = pick(candidate)
          if (result.length) return result
        }
        // 兜底：data 本身就是树数组（getTree 与 /task/tree 包装可能不同）
        return pick(value.data)
      }
      return pick(res)
    },

    // 根据 id + level 在解析后的树中查找节点
    // level：1=篇 2=章 3=节
    findOutlineNodeById(id, level) {
      if (!id) return null
      if (level === 1) {
        return this.outlineTreeData.find(p => p.value === id) || null
      }
      if (level === 2) {
        for (const p of this.outlineTreeData) {
          const found = (p.children || []).find(z => z.value === id)
          if (found) return found
        }
        return null
      }
      if (level === 3) {
        for (const p of this.outlineTreeData) {
          for (const z of (p.children || [])) {
            const found = (z.children || []).find(j => j.value === id)
            if (found) return found
          }
        }
        return null
      }
      return null
    },

    // 把节点文本包装成下拉项：完整文本，不截断（换行由下拉项样式控制）
    buildOutlineItem(node) {
      const label = String(node.label || '').trim()
      return {
        value: node.value,
        label
      }
    },

    // 解析树的统一入口：优先按 /task/tree 的已知结构解析；
    // getTree 返回结构不一致时退化为按嵌套层级解析（篇/章/节/句）
    parseOutlineTree(tree) {
      const standard = this.parseStandardOutlineTree(tree)
      // 标准结构只解析出「篇」没有「章」时，可能是 getTree 的 role/level 标记不同，
      // 此时改用通用解析，避免下拉框只有篇、后续层级全空
      const standardHasChildren = standard.some(item => (item.children || []).length)
      const rawHasChildren = Array.isArray(tree) &&
        tree.some(item => item && Array.isArray(item.children) && item.children.length)
      if (standard.length && (standardHasChildren || !rawHasChildren)) return standard
      return this.parseGenericOutlineTree(tree)
    },

    // 解析 swwgh.json 中的 tree 结构：
    //   level 1 container（有 title）           -> 篇
    //   level 2 container（有 title）           -> 章
    //   level 3 block/container（有 title）     -> 节
    //   level 4 sentence（有 content）          -> 句
    parseStandardOutlineTree(tree) {
      if (!Array.isArray(tree)) return []
      const result = []

      tree.forEach(pian => {
        if (pian?.level !== 1 || !pian?.title) return

        const pianNode = {
          value: pian.id,
          label: pian.title,
          children: []
        }

        // 章：level 2 且 role=container，必须有 title（过滤掉 1.1 这种无 title 的内容块）
        const zhangList = (pian.children || []).filter(
          ch => ch?.role === 'container' && ch?.title
        )

        zhangList.forEach(zhang => {
          const zhangNode = {
            value: zhang.id,
            label: zhang.title,
            children: []
          }

          // 节：level 3 且带 title（block / container 都兼容）
          const jieList = (zhang.children || []).filter(jie => jie?.title)

          jieList.forEach(jie => {
            const jieNode = {
              value: jie.id,
              label: jie.title,
              children: []
            }

            // 句：level 4 sentence，有 content
            const juList = (jie.children || []).filter(
              ju => ju?.role === 'sentence' && ju?.content
            )

            juList.forEach(ju => {
              const text = String(ju.content).trim()
              jieNode.children.push({
                value: ju.id,
                label: text
              })
            })

            zhangNode.children.push(jieNode)
          })

          pianNode.children.push(zhangNode)
        })

        result.push(pianNode)
      })

      return result
    },

    // 通用树解析（getTree 结构兼容）：
    // 第 1 层 -> 篇，第 2 层 -> 章，第 3 层 -> 节，第 4 层及以下叶子 -> 句
    parseGenericOutlineTree(tree) {
      if (!Array.isArray(tree)) return []

      const getLabel = node => {
        if (!node || typeof node !== 'object') return ''
        return String(node.title || node.name || node.label || node.content || node.text || '').trim()
      }
      const getChildren = node => {
        if (!node || typeof node !== 'object') return []
        for (const key of ['children', 'childList', 'items', 'nodes']) {
          if (Array.isArray(node[key])) return node[key]
        }
        return []
      }
      const getId = (node, fallback) => {
        if (!node || typeof node !== 'object') return fallback
        const id = node.id !== undefined ? node.id : (node.key !== undefined ? node.key : node.value)
        return id === undefined || id === null || id === '' ? fallback : id
      }
      // 节及以下：递归收集叶子文本作为「句」选项
      const collectLeaves = (nodes, path) => {
        if (!Array.isArray(nodes)) return []
        const leaves = []
        nodes.forEach((node, index) => {
          if (!node || typeof node !== 'object') return
          const nodePath = `${path}-${index}`
          const children = getChildren(node)
          if (children.length) {
            leaves.push(...collectLeaves(children, nodePath))
            return
          }
          const label = getLabel(node)
          if (label) leaves.push({ value: getId(node, nodePath), label })
        })
        return leaves
      }
      const buildLevel = (nodes, depth, path) => {
        if (!Array.isArray(nodes)) return []
        return nodes.map((node, index) => {
          const label = getLabel(node)
          if (!label) return null
          const nodePath = `${path}-${index}`
          const children = getChildren(node)
          if (depth >= 2) {
            return {
              value: getId(node, nodePath),
              label,
              children: collectLeaves(children, nodePath)
            }
          }
          return {
            value: getId(node, nodePath),
            label,
            children: buildLevel(children, depth + 1, nodePath)
          }
        }).filter(Boolean)
      }

      // 兼容整棵树被包在一个根节点下的情况
      let roots = tree
      if (roots.length === 1 && getChildren(roots[0]).length) {
        roots = getChildren(roots[0])
      }
      return buildLevel(roots, 0, 'outline')
    },

    /* ==================== 接口请求 ==================== */
    // 获取届次
    fetchSessionInfo() {
      window.getCongressSessionList().then(options => {
        if (!options.length) {
          console.error('获取届次信息失败：响应中的jh/ch无效')
          this.fetchKeyProposal()
          return
        }
        this.jieci = options[0].value
        this.dynamicSessionOptions = options
        if (!this.sessionSelectionTouched) {
          this.selectedSession = [this.jieci]
        }
        this.fetchKeyProposal()
      }).catch(err => {
        console.error('获取届次信息请求异常：', err)
      })
    },

    // 获取重点议题（依赖届次数据已就绪）
    // 重点建议接口依赖 bz 登录（OPEN_LOGIN）建立的会话 cookie；登录与页面加载几乎同时发生，
    // cookie 写入时机前端无法感知，首次调用可能因会话未就绪失败。兜底：延迟 1.5s 再触发。
    fetchKeyProposal(attempt = 1, delay = 1500) {
      this.keyProposalLoading = true
      setTimeout(() => {
        axios.get('rest/2020/proposal/keyproposaltopic/get/keyProposalSelect', {
          params: { _r: Math.floor(Date.now() / 1000) },
          skipErrorHandling: true
        }).then(res => {
          const responseData = res?.data
          const result = responseData?.result ?? res?.result
          if (result !== 0) {
            const error = new Error('获取重点议题信息失败')
            error.response = res
            throw error
          }

          const list = Array.isArray(responseData?.data) ? responseData.data : responseData?.data || responseData
          this.keyProposalList = (Array.isArray(list) ? list : [])
            .filter(item => item.jieCi === this.jieci)
            .map(item => ({ label: item.title, value: item.title }))
          this.keyProposalLoading = false
          this.keyProposalLoadFailed = false
        }).catch(err => {
          doBzLogin()
          if (attempt < 3) {
            this.fetchKeyProposal(attempt + 1, 2000)
            return
          }

          this.keyProposalLoading = false
          this.keyProposalLoadFailed = true
          console.error('获取重点议题信息失败：', err)
        })
      }, delay)
    },

    onKeyProposalVisibleChange(visible) {
      if (visible && this.keyProposalLoadFailed && !this.keyProposalLoading) {
        this.fetchKeyProposal(1, 0)
      }
    },
    onSessionChange() {
      this.sessionSelectionTouched = true
    },
    /* ==================== 交互事件 ==================== */
    /**
     * 组装检索参数并通知父组件发起检索。
     * overrides 仅用于原系统搜索查询：可临时覆盖 session（jcId 数组）与 bh（jybh 数组），
     * 不修改左侧表单值；主动点击「开始检索」时不传 overrides，沿用表单原有的 session/bh。
     */
    onSearch(overrides = {}) {
      // 模糊词（含模糊词模板 + 入库区文件）由父组件合并计算后传入，此处直接使用
      var mergedFuzzy = this.fuzzyWords || ''
      const overrideSession = overrides && Array.isArray(overrides.session) ? overrides.session : null
      const overrideBh = overrides && Array.isArray(overrides.bh) ? overrides.bh : null
      const selectedSession = overrideSession || this.selectedSession
      const selectedBh = overrideBh ? overrideBh.join(',') : this.selectedBh

      const baseParams = SearchHelper.buildSearchParams({
        selectedCategory: this.selectedCategory,
        selectedSession,
        selectedDelegation: this.selectedDelegation,
        selectedRepresentative: this.selectedRepresentative,
        selectedCbdw: this.selectedCbdw,
        selectedCblx: this.selectedCblx,
        selectedKeyProposal: this.selectedKeyProposal,
        selectedBh,
        selectedJyjTag: this.selectedProposalCategoryName,
        exactWordInput: this.exactWordInput,
        semiFuzzyWordInput: mergedFuzzy,
        fuzzyWordInput: this.fuzzyWordInput
      })

      // ===== 分页参数：每次检索请求都携带 page / page_size =====
      const storePagination = (this.$store.state.adviceCluster && this.$store.state.adviceCluster.pagination) || {}
      const page = Number(overrides && overrides.page) > 0 ? Number(overrides.page) : 1
      const pageSize = Number(overrides && overrides.page_size) > 0
        ? Number(overrides.page_size)
        : Number(storePagination.page_size) || 15

      // ===== 合并新增的十五五规划纲要字段 =====
      const outlineId = this.selectedJu || this.selectedJie || this.selectedZhang || this.selectedPian || ''
      // 右侧「全选」开关不再影响检索参数：开始检索时 return_all_ids 固定传 false
      const params = {
        ...baseParams,
        page,
        page_size: pageSize,
        return_all_ids: false,
        important_file: {
          file: this.FileIdCurrent || '',
          id: outlineId
        }
      }

      const sels = SearchHelper.collectSearchKeywords({
        exactWordInput: this.exactWordInput,
        semiFuzzyWordInput: mergedFuzzy,
        fuzzyWordInput: this.fuzzyWordInput,
        selectedKeywords: this.externalSelectedKeywords,
        selectedSegmentContents: this.externalSelectedSegmentContents
      })
      var filterParts = [
        this.selectedCategory && '来源库=' + this.selectedCategory,
        selectedSession.length && '届次=' + selectedSession.join(','),
        this.selectedDelegation.length && '代表团=' + this.selectedDelegation.join(','),
        this.selectedRepresentative && '代表=' + this.selectedRepresentative
      ]
      // 入库区选中项加入操作历史
      if (this.warehouseLabels && this.warehouseLabels.length) {
        filterParts.push('入库=' + this.warehouseLabels.join(','))
      }
      // ===== 新增：十五五规划纲要历史记录 =====
      if (this.selectedPian) filterParts.push('篇=' + this.selectedPian)
      if (this.selectedZhang) filterParts.push('章=' + this.selectedZhang)
      if (this.selectedJie) filterParts.push('节=' + this.selectedJie)
      if (this.selectedJu) filterParts.push('句=' + this.selectedJu)

      var historyText = SearchHelper.buildHistoryText(sels, filterParts.filter(Boolean))
      this.$emit('search', { params, historyText })
    },

    onReset() {
      this.selectedCategory = 'jianyi'
      this.sessionSelectionTouched = false
      const defaultSession = this.jieci || this.availableSessions[0]?.value
      this.selectedSession = defaultSession ? [defaultSession] : []
      // 代表团只有一个值时固定选中，重置不清除
      if (this.delegationList.length !== 1) {
        this.selectedDelegation = []
      }
      this.selectedRepresentative = ''
      this.selectedCblx = []
      this.selectedKeyProposal = []
      this.fuzzyWordInput = ''
      this.exactWordInput = ''
      this.selectedCbdw = ''
      this.selectedBh = ''
      // ===== 重置重要文件与十五五规划纲要字段 =====
      // 十五五规划纲要选项暂注释，重置时不再默认选中
      // this.selectedVitalFile = SWWGH_FILE_VALUE
      this.selectedVitalFile = ''
      this.resetOutlineSelection()
      // this.loadOutlineTree(SWWGH_FILE_VALUE)
      // 走 loadOutlineTree('') 统一清空树和 FileIdCurrent，并让在途请求失效
      this.loadOutlineTree('')
      this.$emit('reset')
    },

    onCategoryChange() {
      if (this.selectedCategory === 'yusuan') {
        this.exactWordInput = (Array.isArray(this.budgetExactWords) ? this.budgetExactWords : SearchHelper.DEFAULT_BUDGET_WORDS)
          .map(item => String(item || '').trim()).filter(Boolean).join('\n')
      } else {
        this.exactWordInput = ''
      }
      if (this.selectedCategory !== 'jianyi') {
        this.selectedCbdw = ''
        this.selectedCblx = []
        this.selectedKeyProposal = []
        this.selectedBh = ''
        // ===== 清空重要文件与十五五规划纲要字段 =====
        // 十五五规划纲要选项暂注释
        // this.selectedVitalFile = SWWGH_FILE_VALUE
        this.selectedVitalFile = ''
        this.resetOutlineSelection()
        // this.outlineTreeData = this.outlineTreeCache[SWWGH_FILE_VALUE] || []
        // 走 loadOutlineTree('') 统一清空树和 FileIdCurrent，并让在途请求失效
        this.loadOutlineTree('')
      } else {
        // 切回建议库时恢复默认的十五五规划纲要（命中缓存则不重复请求）
        // 十五五规划纲要选项暂注释，不再默认加载
        // this.loadOutlineTree(SWWGH_FILE_VALUE)
      }
      this.$emit('category-change', this.selectedCategory)
      this.emitTaskAiObjParams()
    },

    // 篇章句联动：切换上级自动清空下级选中值
    onPianChange() {
      this.selectedZhang = ''
      this.selectedJie = ''
      this.selectedJu = ''
    },
    onZhangChange() {
      this.selectedJie = ''
      this.selectedJu = ''
    },
    onJieChange() {
      this.selectedJu = ''
    },

    emitTaskAiObjParams() {
      this.$store.commit('taskAiParams/SET_PARAMS', {
        data_base: SearchHelper.CATEGORY_MAP[this.selectedCategory] || this.selectedCategory || 'jianyi',
        theme: SearchHelper.parseMultiLine(this.fuzzyWords),
        term_theme: SearchHelper.parseMultiLine(this.exactWordInput)
      })
    },

    openExpand() {
      this.showEditor = true
    },
    // 点击「确定」，参数是当前输入内容
    handleConfirm(val) {
      console.log('确认内容：', val)
    },
    // 点击「取消」，参数是回滚后的原值
    handleCancel(val) {
      console.log('取消，内容已回滚为：', val)
    },
    // 承办单位：输入框文字被删空时清除选中值，像普通输入框一样可以删掉文字来清除
    onCbdwFilter(query) {
      if (query === '' && this.selectedCbdw) {
        this.selectedCbdw = ''
      }
    },

    onProposalCategoryChange() {
      this.selectedProposalCategorySecond = ''
      this.selectedProposalCategoryThird = ''
    },

    onProposalCategorySecondChange() {
      this.selectedProposalCategoryThird = ''
    }
  }
}
</script>

<style scoped>
.optional-conditions {
  position: relative;
  flex: 1;
  z-index: 3;
  background: var(--bg-color);
  overflow: visible;
}

/* 标题栏右侧按钮组 */
.section-title-actions {
  display: flex;
  align-items: center;
  gap: 8px;
}

.optional-controls {
  margin-top: 12px;
  display: flex;
  align-items: center;
  flex-wrap: wrap;
  margin-left: 30px;
}

.dual-textarea-wrapper {
  position: relative;
  flex: 1;
  display: flex;
}

/* 重要文件 / 篇章节句 与上方筛选项共用同一网格（.optional-controls 提供左边距与行布局） */
.outline-summary-filter {
  margin-top: 0;
}

/* 重要文件标签标红 */
.outline-file-label {
  color: var(--primary-red);
}

/* 最后一行不再保留底部间距，与下一个筛选组保持常规行距 */
.outline-summary-filter .optional-row:last-child {
  margin-bottom: 0;
}
</style>

<!-- 十五五规划纲要下拉面板：弹层挂在 body 上，必须使用全局样式 -->
<style>
.outline-tree-select-dropdown {
  min-width: 320px;
  max-width: 560px;
}
.outline-tree-select-dropdown .el-select-dropdown__wrap {
  max-height: 360px;
}

/* 分组标题 = 父级（篇 / 章 / 节），左对齐 + 红点标识，长文本自动换行 */
.outline-tree-select-dropdown .el-select-group__title {
  position: relative;
  padding-left: 20px;
  font-size: 12px;
  font-weight: 600;
  line-height: 20px;
  padding-top: 6px;
  padding-bottom: 6px;
  color: #c9190b;
  background: #fafafa;
  white-space: normal;
  word-break: break-all;
  height: auto;
}
.outline-tree-select-dropdown .el-select-group__title::before {
  content: '';
  position: absolute;
  left: 8px;
  top: 16px;
  width: 6px;
  height: 6px;
  border-radius: 50%;
  background: #c9190b;
}

/* 子级选项 = 章 / 节 / 句：缩进 + 树形引导线，长文本直接换行完整展示 */
.outline-tree-select-dropdown .el-select-group .el-select-dropdown__item {
  position: relative;
  padding-left: 36px;
  padding-right: 12px;
  height: auto;
  min-height: 34px;
  line-height: 20px;
  padding-top: 7px;
  padding-bottom: 7px;
  white-space: normal;
  word-break: break-all;
}
/* 篇下拉（无分组）也允许换行，保持风格统一 */
.outline-tree-select-dropdown .el-select-dropdown__item {
  height: auto;
  min-height: 34px;
  line-height: 20px;
  padding-top: 7px;
  padding-bottom: 7px;
  white-space: normal;
  word-break: break-all;
}
.outline-tree-select-dropdown .el-select-group .el-select-dropdown__item::before {
  content: '';
  position: absolute;
  left: 20px;
  top: 0;
  bottom: 0;
  width: 1px;
  background: #e4e7ed;
}
.outline-tree-select-dropdown .el-select-group .el-select-dropdown__item::after {
  content: '';
  position: absolute;
  left: 20px;
  top: 50%;
  width: 10px;
  height: 1px;
  background: #e4e7ed;
}
/* 最后一个子级：竖线只画到中点，避免"尾巴过长" */
.outline-tree-select-dropdown .el-select-group .el-select-dropdown__item:last-child::before {
  bottom: 50%;
}

/* ---- el-select 样式统一 ---- */
.optional-item .optional-el-select {
  width: 100%;
}

.optional-item .optional-el-select .el-input__inner {
  height: 32px;
  line-height: 32px;
  border: 1px solid var(--border-color);
  border-radius: var(--radius-sm);
  font-size: 11px;
  padding-left: 8px;
  padding-right: 8px;
}

.optional-item .optional-el-select .el-input {
  overflow: hidden;
}

.optional-item .optional-el-select:not(.el-select--multiple) .el-input__suffix {
  height: 32px;
  display: flex;
  align-items: center;
  justify-content: center;
}

.optional-item .optional-el-select:not(.el-select--multiple) .el-input__suffix .el-input__icon {
  line-height: 1;
}

.optional-item .optional-el-select.el-select--multiple .el-input__icon {
  display: none;
}

.optional-item .optional-el-select.is-focus .el-input__inner {
  border-color: var(--border-color);
}

.optional-item .optional-el-select:hover .el-input__inner {
  border-color: var(--primary-red);
}

.optional-item .optional-el-select .el-select__tags {
  top: 50%;
  transform: translateY(-50%);
  padding-left: 4px;
  max-width: calc(100% - 12px);
  max-height: 24px;
  overflow: hidden;
}

.optional-item .optional-el-select .el-tag--small {
  font-size: 10px;
  height: 20px;
  line-height: 20px;
  border-radius: 3px;
  margin: 2px;
  max-width: 80px;
}

.optional-item .optional-el-select .el-tag--small .el-tag__close {
  font-size: 10px;
}

.optional-item .optional-el-select .el-select__input {
  font-size: 11px;
  height: 28px;
  margin-left: 4px;
}

.optional-item .optional-el-select .el-input--suffix .el-input__inner {
  height: 32px;
}

.optional-el-select-dropdown .el-select-dropdown__item {
  font-size: 11px;
  padding: 0 12px;
  height: 30px;
  line-height: 30px;
}
</style>
