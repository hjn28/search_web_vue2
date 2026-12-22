<template>
  <div class="cluster-result-table">
    <div v-if="tableData.length" ref="tableWrap" class="result-table-container">
      <table v-if="showStandardColumns" class="result-table">
        <thead>
          <tr>
            <th class="col-check"><input type="checkbox" :checked="isAllChecked" @change="toggleCheckAll($event)" />本页</th>
            <th class="col-seq">序号</th>
            <th class="col-id">建议编号</th>
            <th class="col-rep">代表</th>
            <th class="col-title">标题</th>
            <th class="col-session">届次</th>
            <th class="col-delegation">代表团</th>
            <th v-if="showCbxx" class="col-cbxx">承办信息</th>
            <th class="action-col">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, index) in pagedData" :key="item.id" :class="{ 'row-disabled': item.disabled }">
            <td class="col-check">
              <input type="checkbox" :checked="isRowChecked(item)" :disabled="item.disabled"
                @change="toggleRow(item.id, $event)" />
            </td>
            <td class="col-seq">{{ (pagination.page - 1) * pagination.page_size + index + 1 }}</td>
            <td class="col-id">{{ item.id }}</td>
            <td class="col-rep">{{ item.representative }}</td>
            <td class="col-title" :title="item.title">{{ shortTitle(item.title) }}</td>
            <td class="col-session">{{ item.session }}</td>
            <td class="col-delegation">{{ item.delegation }}</td>
            <td v-if="showCbxx" class="col-cbxx" :title="item.cbxx">{{ (item.cbxx && item.cbxx.length > 12) ? item.cbxx.slice(0, 12) + '...' : item.cbxx }}</td>
            <td class="action-col">
              <ActionButton v-if="isSuggestionDatabase" @click="onOpenBq(item)">标签</ActionButton>
              <ActionButton @click="onShowDetail(item)">详情</ActionButton>
              <img v-if="item.disabled" class="toggle-state-icon" src="~@/assets/img/qiyong.svg" alt="启用"
                title="点击启用" @click="enableRow(item)" />
              <img v-else class="toggle-state-icon" src="~@/assets/img/jinyong.svg" alt="禁用" title="点击禁用"
                @click="disableRow(item)" />
            </td>
          </tr>
        </tbody>
      </table>
      <table v-else class="result-table result-table-compact">
        <thead>
          <tr>
            <th class="col-check"><input type="checkbox" :checked="isAllChecked" @change="toggleCheckAll($event)" /></th>
            <th class="col-seq">序号</th>
            <th class="col-title">标题</th>
            <th class="action-col">操作</th>
          </tr>
        </thead>
        <tbody>
          <tr v-for="(item, index) in pagedData" :key="item.id" :class="{ 'row-disabled': item.disabled }">
            <td class="col-check">
              <input type="checkbox" :checked="isRowChecked(item)" :disabled="item.disabled"
                @change="toggleRow(item.id, $event)" />
            </td>
            <td class="col-seq">{{ (pagination.page - 1) * pagination.page_size + index + 1 }}</td>
            <td class="col-title" :title="item.title">{{ shortTitle(item.title) }}</td>
            <td class="action-col">
              <ActionButton v-if="isSuggestionDatabase" @click="onOpenBq(item)">标签</ActionButton>
              <ActionButton @click="onShowDetail(item)">详情</ActionButton>
              <img v-if="item.disabled" class="toggle-state-icon" src="~@/assets/img/qiyong.svg" alt="启用"
                title="点击启用" @click="enableRow(item)" />
              <img v-else class="toggle-state-icon" src="~@/assets/img/jinyong.svg" alt="禁用" title="点击禁用"
                @click="disableRow(item)" />
            </td>
          </tr>
        </tbody>
      </table>
    </div>
    <div v-else class="result-empty">
      <!-- {{ hasSearched ? '暂无数据' : '暂无数据，请先检索' }} -->
      <EmptyState :title="hasSearched ? '暂无数据' : '暂无数据，请先检索'" />
    </div>
    <div v-if="tableData.length" class="pagination">
      <el-pagination small background layout="total, prev, pager, next, sizes, jumper" :total="pagination.total"
        :current-page="pagination.page" :page-size="pagination.page_size" :page-sizes="[15, 30, 60, 100, 200, 400]"
        @current-change="handlePageChange" @size-change="handlePageSizeChange" />
    </div>
  </div>
</template>

<script>
import EmptyState from './empty.vue'
import ActionButton from '@/components/ActionButton.vue'
const sourceList = ['jianyi', 'yian', 'yusuan']
export default {
  name: 'ClusterResultTable',
  components: { EmptyState, ActionButton },
  props: {
    tableData: { type: Array, default: () => [] },
    dataBase: { type: [String, Array], default: '' },
    pagination: { type: Object, default: () => ({ page: 1, page_size: 15, total: 0 }) },
    selectedIds: { type: Array, default: () => [] },
    taggingMap: { type: Object, default: () => ({}) },
    hasSearched: { type: Boolean, default: false },
    /** 「全选」开关：开启时所有行默认选中，未勾选的行记录在 unselectedUniqueIds 中 */
    isAll: { type: Boolean, default: false },
    unselectedUniqueIds: { type: Array, default: () => [] },
    /** 是否为建议库来源：仅建议库有承办信息，其他来源库隐藏该列（表头与单元格一起隐藏） */
    showCbxx: { type: Boolean, default: true }
  },
  emits: ['update:selected-ids', 'update:unselected-unique-ids', 'update:pagination', 'view-detail', 'open-bq'],
  data() {
    return {
      suggestionSortOrder: 'asc'
    }
  },
  computed: {
    showStandardColumns() {
      const dataBases = Array.isArray(this.dataBase) ? this.dataBase : [this.dataBase]
      return dataBases.length > 0 && dataBases.every(dataBase => sourceList.includes(dataBase))
    },
    /** 建议库才展示行内「标签」按钮 */
    isSuggestionDatabase() {
      const dataBases = Array.isArray(this.dataBase) ? this.dataBase : [this.dataBase]
      return dataBases.includes('jianyi')
    },
    unselectedKeySet() {
      return new Set((Array.isArray(this.unselectedUniqueIds) ? this.unselectedUniqueIds : []).map(v => String(v)))
    },
    isAllChecked() {
      const enabled = this.pagedData.filter(item => !item.disabled)
      return enabled.length > 0 && enabled.every(item => this.isRowChecked(item))
    },
    pagedData() {
      // 服务端分页：接口已按 page/page_size 返回当前页数据（行数小于 total），直接展示；
      // 否则沿用前端切片（接口返回全量数据时）
      if (this.tableData.length < this.pagination.total) return this.tableData
      const start = (this.pagination.page - 1) * this.pagination.page_size
      return this.tableData.slice(start, start + this.pagination.page_size)
    }
  },
  watch: {
    tableData: {
      immediate: true,
      handler(val) {
        // console.log('[标签查看] 8. ClusterResultTable 渲染表格数据，条数 =', (val || []).length,
        //   'pagination =', this.pagination, 'dataBase =', this.dataBase,
        //   'showStandardColumns =', this.showStandardColumns, '数据 =', val)
      }
    }
  },
  methods: {
    /** 行在「全选」模式下用于记录未选中的 key：优先 uniqueId，缺失时回退 id */
    rowUniqueKey(row) {
      if (!row) return ''
      const uid = row.uniqueId
      if (uid !== undefined && uid !== null && uid !== '') return String(uid)
      return row.id !== undefined && row.id !== null ? String(row.id) : ''
    },
    isRowChecked(item) {
      if (!item) return false
      if (this.isAll) {
        const key = this.rowUniqueKey(item)
        return !key || !this.unselectedKeySet.has(key)
      }
      return this.selectedIds.includes(item.id)
    },
    toggleRow(id, e) {
      // 当 id 为 undefined/null 时，selectedIds.includes(item.id) 会匹配所有行
      if (id == null) {
        console.warn('[toggleRow] 跳过无效 id:', id)
        return
      }
      const row = this.tableData.find(item => item.id === id)
      if (row && row.disabled) return
      if (this.isAll) {
        // 全选模式：勾选 = 从「未选中」里移除；取消勾选 = 记录到「未选中」
        const key = this.rowUniqueKey(row)
        if (!key) return
        const updated = [...(this.unselectedUniqueIds || [])].map(v => String(v))
        if (e.target.checked) {
          const idx = updated.indexOf(key)
          if (idx > -1) updated.splice(idx, 1)
        } else if (!updated.includes(key)) {
          updated.push(key)
        }
        this.$emit('update:unselected-unique-ids', updated)
        return
      }
      const updated = [...this.selectedIds]
      if (e.target.checked) {
        if (!updated.includes(id)) updated.push(id)
      } else {
        const idx = updated.indexOf(id)
        if (idx > -1) updated.splice(idx, 1)
      }
      this.$emit('update:selected-ids', updated)
    },
    toggleCheckAll(e) {
      const rows = this.pagedData.filter(item => !item.disabled)
      if (this.isAll) {
        const keys = rows.map(item => this.rowUniqueKey(item)).filter(Boolean)
        let updated = [...(this.unselectedUniqueIds || [])].map(v => String(v))
        if (e.target.checked) {
          updated = updated.filter(key => !keys.includes(key))
        } else {
          updated = [...new Set([...updated, ...keys])]
        }
        this.$emit('update:unselected-unique-ids', updated)
        return
      }
      let updated = [...this.selectedIds]
      const currentIds = rows.map(item => item.id).filter(Boolean)
      if (e.target.checked) {
        updated = [...new Set([...updated, ...currentIds])]
      } else {
        const set = new Set(currentIds)
        updated = updated.filter(id => !set.has(id))
      }
      this.$emit('update:selected-ids', updated)
    },
    shortTitle(title) {
      const t = String(title || '')
      // 标题展示限定 25 字，超出部分由 :title 提示完整标题
      return t.length > 25 ? t.slice(0, 25) + '…' : t
    },
    setSuggestionSort(order) {
      this.suggestionSortOrder = order
      this.$emit('update:pagination', { ...this.pagination, page: 1 })
    },
    handlePageChange(page) {
      this.$emit('update:pagination', { ...this.pagination, page })
    },
    handlePageSizeChange(size) {
      // 切换每页条数时，高度由 CSS flex 自动计算，分页始终贴底，数据仅在表格容器内滚动
      this.$emit('update:pagination', { ...this.pagination, page: 1, page_size: size })
    },
    onOpenBq(item) {
      // 打开标签弹窗，传递当前行数据
      this.$emit('open-bq', item)
    },
    onShowDetail(item) {
      this.$emit('view-detail', item)
    },
    enableRow(row) {
      if (!row) return
      row.disabled = false
      if (this.isAll) {
        const key = this.rowUniqueKey(row)
        const list = (this.unselectedUniqueIds || []).map(v => String(v))
        if (key && list.includes(key)) {
          this.$emit('update:unselected-unique-ids', list.filter(k => k !== key))
        }
      }
    },
    disableRow(row) {
      if (!row) return
      row.disabled = true
      if (this.isAll) {
        const key = this.rowUniqueKey(row)
        if (key && !(this.unselectedUniqueIds || []).map(v => String(v)).includes(key)) {
          this.$emit('update:unselected-unique-ids', [...(this.unselectedUniqueIds || []), key])
        }
        return
      }
      if (row.id && this.selectedIds.includes(row.id)) {
        this.$emit('update:selected-ids', this.selectedIds.filter(v => v !== row.id))
      }
    }
  }
}
</script>

<style scoped>
/* 结果表格 */
.result-table-container {
  flex: 1;
  min-height: 0;
  overflow: auto;
  margin-top: 10px;
}

.result-table {
  /* 容器比 min-width 宽时铺满容器，多出的宽度只由标题列吸收；更窄时按 min-width 撑开并横向滚动 */
  width: 100%;
  /* 操作列加宽（140px → 190px，新增「标签」按钮）后，min-width 相应增加 50px */
  min-width: 993px;
  border-collapse: collapse;
  font-size: 11px;
  table-layout: fixed;
}

/* 列宽绑定到列的语义类名（不依赖列顺序）；fixed 布局以首行 th 宽度为准。
   标题列（.col-title）刻意不设宽度：它是唯一弹性列，只在其它列撑不满表格宽度时补足差额。
   注意：若给标题列设固定 width，剩余宽度会被按比例分摊到所有列，承办信息等固定列会跟着变宽 */
.result-table .col-check { width: 60px; }
.result-table .col-seq { width: 60px; }
.result-table .col-id { width: 70px; }
.result-table .col-rep { width: 70px; }
.result-table .col-session { width: 70px; }
.result-table .col-delegation { width: 70px; }
.result-table .col-cbxx { width: 160px; }

/* 标题 / 承办信息内容左对齐（表头保持居中） */
.result-table td.col-title,
.result-table td.col-cbxx {
  text-align: left;
}

/* 简表：列宽同样由语义类名控制；操作列加宽后 min-width 相应增加 50px */
.result-table-compact {
  min-width: 628px;
}

.result-table th,
.result-table td {
  padding: 6.6px 8px;
  text-align: center;
  border: 1px solid var(--border-color);
  overflow: hidden;
  text-overflow: ellipsis;
  white-space: nowrap;
  background: #fff;
}

.result-table th {
  background: var(--table-header);
  font-weight: bold;
  position: sticky;
  top: 0;
  z-index: 10;
}

.result-table tr:hover {
  background: var(--light-red);
}

.result-table .row-disabled {
  opacity: 0.6;
}

.result-table .row-disabled td {
  color: var(--text-muted);
}

.result-table th.action-col,
.result-table td.action-col {
  position: sticky;
  right: 0;
  background: #fff;
}

.result-table th.action-col {
  z-index: 12;
  box-shadow: -4px 0 8px rgba(0, 0, 0, 0.06);
}

.result-table td.action-col {
  z-index: 11;
  box-shadow: -4px 0 8px rgba(0, 0, 0, 0.06);
}

/* 组件根节点：占满 result-content 的剩余高度，纵向 flex 布局 */
.cluster-result-table {
  flex: 1 1 0;
  min-height: 0;
  display: flex;
  flex-direction: column;
  overflow: hidden;
  /* 外层不滚，只让内部表格容器滚 */
}

/* 表格容器：吃掉剩余高度，超出部分内部滚动 */
.cluster-result-table>.result-table-container {
  flex: 0 1 auto;    /* 关键：从 1 1 0 改为 0 1 auto */
  min-height: 0;
  max-height: 100%;  /* 关键：上限不超过父容器，内容多时被压缩触发滚动 */
  overflow: auto;
  margin-top: 10px;
}

/* 空状态：也撑满剩余空间，避免分页跳到中间 */
.cluster-result-table>.result-empty {
  flex: 1 1 0;
  min-height: 0;
  overflow: auto;
}

/* 分页：固定在底部，始终可见，不被压缩 */
.cluster-result-table>.pagination {
  display: flex;
  align-items: center;
  flex-shrink: 0;
  padding: 8px 0;
}

/* 启用/禁用胶囊图标：按比例缩小并垂直居中，与相邻按钮间距一致 */
.toggle-state-icon {
  height: 20px;
  width: auto;
  cursor: pointer;
  vertical-align: middle;
  margin-right: 8px;
}

.action-col {
  width: 190px;
}

.action-col .btn {
  margin-right: 10px;
}
</style>
