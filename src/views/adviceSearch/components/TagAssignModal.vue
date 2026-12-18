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

        <!-- 建议分类（仅展示） -->
        <div v-show="activeTab === 'proposal'" class="tag-assign-proposal">
          <div v-if="proposalLoading" class="tag-assign-empty">正在加载中...</div>
          <div v-else-if="!proposalCategoryMenu.length" class="tag-assign-empty">暂无建议分类数据</div>
          <div v-else class="tag-assign-category-menu">
            <div class="tag-assign-category-col tag-assign-category-col--main">
              <div
                v-for="item in proposalCategoryMenu"
                :key="item.value"
                class="tag-assign-category-item"
                :class="{ active: activeCategoryCode === item.value }"
                @click="activeCategoryCode = item.value"
              >
                {{ item.label }}
              </div>
            </div>
            <div class="tag-assign-category-col tag-assign-category-col--sub">
              <div
                v-for="child in currentCategoryChildren"
                :key="child.value"
                class="tag-assign-category-sub-item"
              >
                <div class="tag-assign-category-sub-title">{{ child.label }}</div>
                <div v-if="child.children && child.children.length" class="tag-assign-category-leaf-list">
                  <span
                    v-for="leaf in child.children"
                    :key="leaf.value"
                    class="tag-assign-category-leaf"
                  >{{ leaf.label }}</span>
                </div>
              </div>
              <div v-if="!currentCategoryChildren.length" class="tag-assign-empty">暂无下级分类</div>
            </div>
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
import { getProposalCategoryList } from '../../../api/zhaiyao'

export default {
  name: 'TagAssignModal',
  props: {
    visible: { type: Boolean, default: false },
    /** 分类体系树（关键词 + 分类体系数据拼接） */
    treeData: { type: Array, default: () => [] }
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
      activeCategoryCode: ''
    }
  },
  computed: {
    proposalCategoryMenu() {
      return (this.proposalCategoryTree || []).map(node => ({
        value: node.value,
        label: node.label,
        children: (node.children || []).map(child => ({
          value: child.value,
          label: child.label,
          children: (child.children || []).map(leaf => ({
            value: leaf.value,
            label: leaf.label
          }))
        }))
      }))
    },
    currentCategoryChildren() {
      const current = this.proposalCategoryMenu.find(item => item.value === this.activeCategoryCode)
      return current ? current.children : []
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
      this.activeCategoryCode = ''
      this.$nextTick(() => {
        if (this.$refs.tagTree) this.$refs.tagTree.setCurrentKey(null)
      })
      this.fetchProposalCategories()
    },

    /* ==================== 建议分类：平台接口数据 ==================== */
    fetchProposalCategories() {
      this.proposalLoading = true
      return getProposalCategoryList()
        .then(res => {
          const rows = this.resolveProposalCategoryRows(res)
          this.proposalCategoryTree = rows.length ? this.buildProposalCategoryTree(rows) : []
          this.activeCategoryCode = this.proposalCategoryTree.length
            ? this.proposalCategoryTree[0].value
            : ''
        })
        .catch(() => {
          this.proposalCategoryTree = []
          this.activeCategoryCode = ''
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

/* 建议分类：二级菜单 */
.tag-assign-proposal {
  height: 100%;
  box-sizing: border-box;
}
.tag-assign-category-menu {
  display: flex;
  height: 100%;
  border: 1px solid var(--border-color, #e5e7eb);
  border-radius: 6px;
  overflow: hidden;
}
.tag-assign-category-col {
  overflow-y: auto;
  box-sizing: border-box;
}
.tag-assign-category-col--main {
  flex: 0 0 210px;
  border-right: 1px solid var(--border-color, #e5e7eb);
  background: #fafafa;
}
.tag-assign-category-col--sub {
  flex: 1;
  padding: 6px 0;
}
.tag-assign-category-item {
  padding: 10px 14px;
  font-size: 13px;
  color: #444;
  cursor: pointer;
  border-left: 3px solid transparent;
}
.tag-assign-category-item:hover {
  color: var(--primary-red, #c9190b);
  background: #fff;
}
.tag-assign-category-item.active {
  color: var(--primary-red, #c9190b);
  background: #fff;
  border-left-color: var(--primary-red, #c9190b);
  font-weight: 600;
}
.tag-assign-category-sub-item {
  padding: 8px 16px;
  border-bottom: 1px dashed #eee;
}
.tag-assign-category-sub-item:last-child {
  border-bottom: 0;
}
.tag-assign-category-sub-title {
  font-size: 13px;
  color: #333;
  line-height: 1.5;
}
.tag-assign-category-leaf-list {
  display: flex;
  flex-wrap: wrap;
  margin-top: 4px;
}
.tag-assign-category-leaf {
  margin: 2px 8px 2px 0;
  padding: 2px 8px;
  border-radius: 3px;
  background: #f5f7fa;
  color: #666;
  font-size: 12px;
  line-height: 1.5;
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
