<!--
 * @Description: 打入标签弹框 —— 自定义 / 分类体系 / 建议分类 三个 tab
 *   1. 自定义：输入标签内容，直接赋值给 tag1
 *   2. 分类体系：树形单选高亮，按三级原则赋值给 tag1 / tag2 / tag3
 *   3. 建议分类：平台接口返回数据，二级菜单展示（仅展示，无保存按钮）
-->
<template>
  <div>
    <div class="tag-assign-mask" :class="{ show: visible }" @click="handleClose"></div>
    <div class="tag-assign-modal" :class="{ show: visible }" role="dialog" aria-modal="true" aria-label="标签">
      <div class="tag-assign-header">
        <div class="tag-assign-title">标签</div>
        <span class="tag-assign-close" title="关闭" @click="handleClose">×</span>
      </div>

      <!-- tab 切换 -->
      <div class="tag-assign-tabs">
        <button
          v-for="tab in tabs"
          :key="tab.value"
          type="button"
          class="tag-assign-tab"
          :class="{ active: activeTab === tab.value }"
          @click="activeTab = tab.value"
        >
          {{ tab.label }}
        </button>
      </div>

      <!-- 已有标签回显（再次打开标签弹框时展示当前行的 tag1/tag2/tag3） -->
      <div v-if="existingTagText" class="tag-assign-current">当前标签：{{ existingTagText }}</div>

      <!-- 内容区 -->
      <div class="tag-assign-body">
        <!-- 自定义 -->
        <div v-show="activeTab === 'custom'" class="tag-assign-custom">
          <label class="tag-assign-label">标签：</label>
          <input
            v-model="customTag"
            class="tag-assign-input"
            type="text"
            placeholder="请输入标签"
            @keyup.enter="handleSave"
          />
        </div>

        <!-- 分类体系 -->
        <div v-show="activeTab === 'tree'" class="tag-assign-tree-wrap">
          <el-tree
            v-if="treeData.length"
            ref="tagTree"
            class="tag-assign-tree"
            :data="treeData"
            :props="treeProps"
            node-key="id"
            highlight-current
            default-expand-all
            :expand-on-click-node="false"
            @node-click="onTreeNodeClick"
          />
          <div v-else class="tag-assign-empty">暂无分类体系数据</div>
        </div>

        <!-- 建议分类（仅展示，两级树：一级 / 二级，默认展开） -->
        <div v-show="activeTab === 'proposal'" class="tag-assign-proposal">
          <div v-if="proposalLoading" class="tag-assign-empty">正在加载中...</div>
          <div v-else-if="!proposalCategoryTree.length" class="tag-assign-empty">暂无建议分类数据</div>
          <div v-else class="tag-assign-tree-wrap">
            <el-tree
              class="tag-assign-tree tag-assign-proposal-tree"
              :data="proposalCategoryTree"
              :props="proposalTreeProps"
              node-key="id"
              highlight-current
              default-expand-all
              :expand-on-click-node="false"
            />
          </div>
        </div>
      </div>

      <!-- 底部按钮：建议分类 tab 无保存按钮 -->
      <div class="tag-assign-footer">
        <button type="button" class="btn btn-outline btn-sm" @click="handleClose">取消</button>
        <button
          v-if="activeTab !== 'proposal'"
          type="button"
          class="btn btn-sm"
          @click="handleSave"
        >
          保存
        </button>
      </div>
    </div>
  </div>
</template>

<script>
import { getProposalCategoryTree, getJyfxByBm } from '../../../api/zhaiyao'

export default {
  name: 'TagAssignModal',
  props: {
    visible: { type: Boolean, default: false },
    /** 分类体系树（关键词 + 分类体系数据拼接） */
    treeData: { type: Array, default: () => [] },
    /** 当前行已有标签（{ type, tag1, tag2, tag3 }），打开弹框时回显 */
    initialTag: { type: Object, default: null },
    /** 当前行届次（getJyfxByBm 的 jcId，字符串） */
    session: { type: [String, Number], default: '' },
    /** 当前行建议编号（getJyfxByBm 的 jyBh，integer） */
    jyBh: { type: [String, Number], default: '' }
  },
  emits: ['close', 'save'],
  data() {
    return {
      tabs: [
        { label: '自定义', value: 'custom' },
        { label: '分类体系', value: 'tree' },
        { label: '建议分类', value: 'proposal' }
      ],
      activeTab: 'custom',
      customTag: '',
      treeProps: { children: 'children', label: 'name' },
      /** 选中节点的名称路径，按层级赋值给 tag1 / tag2 / tag3 */
      treeSelectionPath: [],
      proposalLoading: false,
      proposalCategoryTree: [],
      proposalTreeProps: { children: 'children', label: 'name' }
    }
  },
  computed: {
    /** 当前行已有标签文本（tag1 / tag2 / tag3） */
    existingTagText() {
      const init = this.initialTag || {}
      const parts = [init.tag1, init.tag2, init.tag3]
        .map(value => (value === undefined || value === null ? '' : String(value).trim()))
        .filter(Boolean)
      if (!parts.length && Array.isArray(init.taglist)) {
        return init.taglist.map(v => String(v || '').trim()).filter(Boolean).join(' / ')
      }
      return parts.join(' / ')
    }
  },
  watch: {
    visible(val) {
      if (val) this.initOnOpen()
    },
    customTag(val) {
      // 自定义与分类体系二者只能选一种保存：输入自定义内容时清空树选中
      if (val && String(val).trim()) this.clearTreeSelection()
    }
  },
  methods: {
    initOnOpen() {
      this.activeTab = 'custom'
      this.customTag = ''
      this.treeSelectionPath = []
      this.echoInitialTag()
      this.fetchProposalCategories()
      this.fetchJyfxByBm()
    },
    /** 每次打开标签弹框：GET getJyfxByBm，jcId=当前行 session(string)，jyBh=当前行 id(integer) */
    fetchJyfxByBm() {
      const jcId = this.session === undefined || this.session === null ? '' : String(this.session)
      const jyBhNum = Number(this.jyBh)
      const jyBh = this.jyBh !== '' && Number.isFinite(jyBhNum) ? Math.trunc(jyBhNum) : this.jyBh
      const params = { jcId, jyBh }
      console.log('[标签] getJyfxByBm 请求参数 =', params)
      return getJyfxByBm(params)
        .then(res => {
          console.log('[标签] getJyfxByBm 返回数据 =', res)
          return res
        })
        .catch(err => {
          console.error('[标签] getJyfxByBm 请求失败：', err)
        })
    },
    /** 再次打开时回显当前行标签：分类体系回显为树选中，自定义回显到输入框 */
    echoInitialTag() {
      const init = this.initialTag || {}
      const toText = value => (value === undefined || value === null ? '' : String(value).trim())
      const taglist = Array.isArray(init.taglist) ? init.taglist : []
      const tag1 = toText(init.tag1) || toText(taglist[0])
      const tag2 = toText(init.tag2) || toText(taglist[1])
      const tag3 = toText(init.tag3) || toText(taglist[2])
      const names = [tag1, tag2, tag3].filter(Boolean)
      const type = init.type === undefined || init.type === null ? '' : String(init.type)
      // 存在多级标签（tag2/tag3 有值）或分类体系保存（type=2）时，按分类体系树路径回显；
      // 仅单级 tag1 时回显到自定义输入框
      const useTree = names.length > 1 || type === '2'
      if (!names.length) {
        this.$nextTick(() => {
          if (this.$refs.tagTree) this.$refs.tagTree.setCurrentKey(null)
        })
        return
      }
      if (useTree) {
        this.activeTab = 'tree'
        this.treeSelectionPath = names
        const matched = this.findTreeNodeByPath(this.treeData, names)
        this.$nextTick(() => {
          if (this.$refs.tagTree) this.$refs.tagTree.setCurrentKey(matched ? matched.id : null)
        })
        return
      }
      this.activeTab = 'custom'
      this.customTag = tag1 || names[0] || ''
      this.$nextTick(() => {
        if (this.$refs.tagTree) this.$refs.tagTree.setCurrentKey(null)
      })
    },
    /** 按名称路径 [一级, 二级, 三级] 在分类体系树中查找节点 */
    findTreeNodeByPath(nodes, names) {
      const target = (Array.isArray(names) ? names : []).join('\u0000')
      if (!target) return null
      const walk = (list, prefix) => {
        const current = Array.isArray(list) ? list : []
        for (let i = 0; i < current.length; i++) {
          const node = current[i]
          if (!node) continue
          const name = String(node.name || '').trim()
          const path = name ? prefix.concat(name) : prefix
          if (path.join('\u0000') === target) return node
          const child = walk(node.children, path)
          if (child) return child
        }
        return null
      }
      return walk(nodes, [])
    },

    /* ==================== 建议分类：平台接口数据（getListTree?type=1，两级树） ==================== */
    fetchProposalCategories() {
      this.proposalLoading = true
      return getProposalCategoryTree()
        .then(res => {
          const rows = this.resolveProposalCategoryRows(res)
          this.proposalCategoryTree = rows.length ? this.buildProposalCategoryTree(rows) : []
        })
        .catch(() => {
          this.proposalCategoryTree = []
        })
        .finally(() => {
          this.proposalLoading = false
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
    /**
     * 将 getListTree 返回的扁平列表构建为两级树：
     * 根节点为 ttreeParentid 不在列表中的记录，子节点按 ttreeParentid = 父节点 ttreeId 挂载；
     * 同级按 ttreeOrder 升序（无 order 时按原顺序）。
     */
    buildProposalCategoryTree(rows) {
      const items = []
      rows.forEach((row, index) => {
        if (!row) return
        const name = String(row.ttreeName || '').trim()
        const id = row.ttreeId !== undefined && row.ttreeId !== null && row.ttreeId !== ''
          ? String(row.ttreeId).trim()
          : (row.pk !== undefined && row.pk !== null ? String(row.pk).trim() : '')
        if (!id || !name) return
        const parentId = row.ttreeParentid !== undefined && row.ttreeParentid !== null
          ? String(row.ttreeParentid).trim()
          : ''
        items.push({
          id,
          name,
          parentId,
          order: row.ttreeOrder === null || row.ttreeOrder === undefined || row.ttreeOrder === ''
            ? NaN
            : Number(row.ttreeOrder),
          index
        })
      })

      const ids = new Set(items.map(item => item.id))
      const rootItems = items.filter(item => !item.parentId || !ids.has(item.parentId))
      const rootIds = new Set(rootItems.map(item => item.id))
      const toNode = item => ({ id: item.id, name: item.name, children: [], order: item.order, index: item.index })
      const rootNodes = rootItems.map(toNode)
      const nodeMap = {}
      rootNodes.forEach(node => { nodeMap[node.id] = node })
      items.forEach(item => {
        if (!item.parentId || !rootIds.has(item.parentId) || item.id === item.parentId) return
        const parent = nodeMap[item.parentId]
        if (parent) parent.children.push(toNode(item))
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
          if (node.children.length) sortNodes(node.children)
        })
        return list
      }
      return sortNodes(rootNodes)
    },

    /* ==================== 分类体系：树单选 ==================== */
    clearTreeSelection() {
      this.treeSelectionPath = []
      if (this.$refs.tagTree) this.$refs.tagTree.setCurrentKey(null)
    },
    onTreeNodeClick(data, node) {
      // 自定义与分类体系二者只能选一种保存：选择树节点时清空自定义输入
      this.customTag = ''
      const path = []
      let current = node
      while (current && current.data) {
        const name = String(current.data.name || '').trim()
        if (name) path.unshift(name)
        current = current.parent
      }
      this.treeSelectionPath = path
    },

    /* ==================== 保存 / 关闭 ==================== */
    handleSave() {
      if (this.activeTab === 'custom') {
        const value = String(this.customTag || '').trim()
        if (!value) {
          this.warn('请输入标签')
          return
        }
        // type：1=自定义，2=分类体系
        this.$emit('save', {
          type: 1,
          tag1: value,
          tag2: '',
          tag3: '',
          treeData: this.treeData
        })
        return
      }
      if (this.activeTab === 'tree') {
        if (!this.treeSelectionPath.length) {
          this.warn('请选择分类体系节点')
          return
        }
        this.$emit('save', {
          type: 2,
          tag1: this.treeSelectionPath[0] || '',
          tag2: this.treeSelectionPath[1] || '',
          tag3: this.treeSelectionPath[2] || '',
          treeData: this.treeData
        })
      }
    },
    handleClose() {
      this.$emit('close')
    },
    warn(message) {
      this.$message && this.$message.warning(message)
    }
  }
}
</script>

<style scoped>
.tag-assign-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  z-index: 9998;
  display: none;
}
.tag-assign-mask.show {
  display: block;
}

.tag-assign-modal {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 760px;
  max-width: calc(100vw - 40px);
  height: 520px;
  max-height: calc(100vh - 60px);
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.2);
  z-index: 9999;
  display: none;
  flex-direction: column;
  overflow: hidden;
}
.tag-assign-modal.show {
  display: flex;
}

/* 头部 */
.tag-assign-header {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-color, #e5e7eb);
}
.tag-assign-title {
  font-size: 14px;
  font-weight: 700;
  color: #333;
}
.tag-assign-close {
  cursor: pointer;
  font-size: 20px;
  line-height: 1;
  color: #666;
}
.tag-assign-close:hover {
  color: var(--primary-red, #c9190b);
}

/* tabs */
.tag-assign-tabs {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  padding: 0 16px;
  border-bottom: 1px solid var(--border-color, #e5e7eb);
}
.tag-assign-tab {
  height: 40px;
  padding: 0 16px;
  border: 0;
  border-bottom: 2px solid transparent;
  background: transparent;
  color: #555;
  font-size: 13px;
  cursor: pointer;
}
.tag-assign-tab:hover {
  color: var(--primary-red, #c9190b);
}
.tag-assign-tab.active {
  color: var(--primary-red, #c9190b);
  font-weight: 600;
  border-bottom-color: var(--primary-red, #c9190b);
}

/* 已有标签回显条 */
.tag-assign-current {
  flex-shrink: 0;
  padding: 8px 16px;
  background: #fff7f6;
  border-bottom: 1px solid var(--border-color, #e5e7eb);
  font-size: 12px;
  color: #666;
  line-height: 1.5;
  word-break: break-all;
}

/* 内容区 */
.tag-assign-body {
  flex: 1;
  min-height: 0;
  padding: 16px;
  overflow: hidden;
  box-sizing: border-box;
}
.tag-assign-custom {
  display: flex;
  align-items: center;
  padding: 20px 12px;
}
.tag-assign-label {
  flex: 0 0 auto;
  margin-right: 8px;
  font-size: 13px;
  color: #333;
}
.tag-assign-input {
  flex: 1;
  min-width: 0;
  height: 32px;
  padding: 0 10px;
  border: 1px solid var(--border-color, #dcdfe6);
  border-radius: 4px;
  font-size: 13px;
  outline: none;
  box-sizing: border-box;
}
.tag-assign-input:focus {
  border-color: var(--primary-red, #c9190b);
}

.tag-assign-tree-wrap {
  height: 100%;
  padding: 8px;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 6px;
  box-sizing: border-box;
  overflow: auto;
}
.tag-assign-tree {
  width: 100%;
}
:deep(.tag-assign-tree .el-tree-node__content) {
  height: 30px;
  font-size: 13px;
}
:deep(.tag-assign-tree.el-tree--highlight-current .el-tree-node.is-current > .el-tree-node__content) {
  background: #fde8e6;
  color: var(--primary-red, #c9190b);
  font-weight: 600;
}

.tag-assign-empty {
  height: 100%;
  display: flex;
  align-items: center;
  justify-content: center;
  color: #999;
  font-size: 13px;
}

/* 建议分类：两级树（一级 / 二级，默认展开） */
.tag-assign-proposal {
  height: 100%;
  box-sizing: border-box;
}

/* 底部 */
.tag-assign-footer {
  flex-shrink: 0;
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 10px 16px;
  border-top: 1px solid var(--border-color, #e5e7eb);
  background: #fff;
}
.tag-assign-footer .btn {
  margin-left: 12px;
}
</style>
