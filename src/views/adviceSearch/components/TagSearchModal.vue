<!--
 * @Description: 标签检索弹框 —— 检索条件 + 标签表格（一级/二级/三级标签列使用下拉框渲染）
 * 说明：接口返回每条记录含 tagList（多个 { tag1, tag2, tag3 } 组合），展开为表格行展示。
-->
<template>
  <div>
    <div class="tag-search-mask" :class="{ show: visible }" @click="$emit('close')"></div>
    <div class="tag-search-modal" :class="{ show: visible }">
      <!-- 头部 -->
      <div class="tag-search-header">
        <div class="tag-search-title">标签检索</div>
        <span class="tag-search-close" @click="$emit('close')">×</span>
      </div>

      <!-- 检索条件 -->
      <div class="tag-search-form">
        <div class="tag-search-query-box">
          <div class="tag-search-item">
          <label class="tag-search-label">全量标签检索：</label>
          <input v-model="query.allTag" class="tag-search-input" placeholder="请输入" type="text" @keyup.enter="handleSearch" />
          </div>
          <div class="tag-search-item">
          <label class="tag-search-label">操作时间：</label>
          <el-date-picker
            v-model="query.date"
            class="tag-search-date-picker"
            type="date"
            format="yyyy/MM/dd"
            value-format="yyyy/MM/dd"
            placeholder="请选择日期"
            clearable
          />
          </div>
          <div class="tag-search-item">
            <label class="tag-search-label">操作人：</label>
            <input v-model="query.operator" class="tag-search-input" placeholder="请输入" type="text" @keyup.enter="handleSearch" />
          </div>
          <div class="tag-search-item">
            <label class="tag-search-label">一级标签检索：</label>
            <input v-model="query.level1" class="tag-search-input" placeholder="请输入" type="text" @keyup.enter="handleSearch" />
          </div>
          <div class="tag-search-item">
            <label class="tag-search-label">二级标签检索：</label>
            <input v-model="query.level2" class="tag-search-input" placeholder="请输入" type="text" @keyup.enter="handleSearch" />
          </div>
          <div class="tag-search-item">
            <label class="tag-search-label">三级标签检索：</label>
            <input v-model="query.level3" class="tag-search-input" placeholder="请输入" type="text" @keyup.enter="handleSearch" />
          </div>
        </div>
        <div class="tag-search-actions-box">
          <button class="btn btn-sm" @click="handleSearch">开始检索</button>
        </div>
      </div>

      <!-- 标签表格 -->
      <div class="tag-search-table-wrap">
        <el-table v-loading="loading" element-loading-text="正在加载中" :data="pagedRows" border size="mini" empty-text="暂无数据" header-cell-class-name="tag-search-header-cell">
          <el-table-column type="index" label="序号" width="68" align="center"></el-table-column>
          <el-table-column label="一级标签" min-width="150">
            <template slot-scope="{ row }">
              <div class="tag-cell-selects">
                <el-select
                  v-for="(tag, tagIndex) in row.tagList"
                  :key="tagIndex"
                  v-model="tag.level1"
                  class="tag-row-select"
                  size="mini"
                  placeholder="请选择"
                  @change="onRowLevel1Change(tag)"
                >
                  <el-option v-for="opt in levelOptions.level1" :key="opt" :label="opt" :value="opt"></el-option>
                </el-select>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="二级标签" min-width="150">
            <template slot-scope="{ row }">
              <div class="tag-cell-selects">
                <el-select
                  v-for="(tag, tagIndex) in row.tagList"
                  :key="tagIndex"
                  v-model="tag.level2"
                  class="tag-row-select"
                  size="mini"
                  placeholder="请选择"
                  @change="onRowLevel2Change(tag)"
                >
                  <el-option v-for="opt in level2OptionsOf(tag)" :key="opt" :label="opt" :value="opt"></el-option>
                </el-select>
              </div>
            </template>
          </el-table-column>
          <el-table-column label="三级标签" min-width="150">
            <template slot-scope="{ row }">
              <div class="tag-cell-selects">
                <el-select
                  v-for="(tag, tagIndex) in row.tagList"
                  :key="tagIndex"
                  v-model="tag.level3"
                  class="tag-row-select"
                  size="mini"
                  placeholder="请选择"
                  @change="onRowLevel3Change(tag)"
                >
                  <el-option v-for="opt in level3OptionsOf(tag)" :key="opt" :label="opt" :value="opt"></el-option>
                </el-select>
              </div>
            </template>
          </el-table-column>
          <el-table-column prop="firstSaveTime" label="首次保存时间" width="108"></el-table-column>
          <el-table-column prop="operator" label="操作人" width="80"></el-table-column>
          <el-table-column label="操作" width="100" align="center">
            <template slot-scope="{ row }">
              <button class="btn btn-outline btn-sm" @click="handleDetail(row)">查看</button>
            </template>
          </el-table-column>
        </el-table>
      </div>

      <!-- 分页 + 底部操作 -->
      <div class="tag-search-footer">
        <el-pagination
          class="tag-search-pagination"
          :current-page="page"
          :page-size="pageSize"
          :total="rows.length"
          layout="total, prev, pager, next"
          background
          @current-change="handlePageChange"
        ></el-pagination>
        <!-- <button class="btn btn-outline btn-sm" @click="$emit('close')">取消</button> -->
      </div>
    </div>
  </div>
</template>

<script>
import { tagTaskSearch, tagTaskDetail } from '../../../api/zytask'

export default {
  name: 'TagSearchModal',
  props: {
    visible: { type: Boolean, default: false }
  },
  emits: ['close'],
  data() {
    return {
      rows: [],
      /** 接口返回的全部标签组合快照，用于生成下拉选项（避免编辑行内下拉时选项丢失） */
      tagOptionList: [],
      loading: false,
      query: { allTag: '', date: '', operator: '', level1: '', level2: '', level3: '' },
      page: 1,
      pageSize: 10
    }
  },
  watch: {
    visible(val) {
      // 每次打开重置到初始状态并加载列表
      if (val) {
        this.handleReset()
        this.handleSearch()
      }
    }
  },
  computed: {
    pagedRows() {
      const start = (this.page - 1) * this.pageSize
      return this.rows.slice(start, start + this.pageSize)
    },
    /**
     * 由检索结果汇总标签层级选项：
     * 一级选项取所有 tag1；二级按 tag1 → tag2 的对应关系归类；
     * 三级按 (tag1, tag2) → tag3 的对应关系归类。
     */
    levelOptions() {
      const level1 = []
      const level2Map = {}
      const level3Map = {}
      const addUnique = (list, value) => {
        const val = String(value || '').trim()
        if (val && !list.includes(val)) list.push(val)
      }
      this.tagOptionList.forEach(tag => {
        const l1 = tag && tag.level1 !== undefined && tag.level1 !== null ? String(tag.level1).trim() : ''
        const l2 = tag && tag.level2 !== undefined && tag.level2 !== null ? String(tag.level2).trim() : ''
        const l3 = tag && tag.level3 !== undefined && tag.level3 !== null ? String(tag.level3).trim() : ''
        if (l1) addUnique(level1, l1)
        if (l1 && l2) {
          if (!level2Map[l1]) level2Map[l1] = []
          addUnique(level2Map[l1], l2)
        }
        if (l1 && l2 && l3) {
          const key = `${l1}\u0000${l2}`
          if (!level3Map[key]) level3Map[key] = []
          addUnique(level3Map[key], l3)
        }
      })
      return { level1, level2Map, level3Map }
    }
  },
  methods: {
    /* ====== 标签层级选项 ====== */
    // 某一级标签下的二级标签选项（仅返回该行层级对应选项）
    level2OptionsOf(row) {
      const data = row || {}
      const level1 = String(data.level1 || '').trim()
      const options = this.levelOptions.level2Map[level1]
        ? [...this.levelOptions.level2Map[level1]]
        : []
      const current = String(data.level2 || '').trim()
      if (current && !options.includes(current)) options.unshift(current)
      return options
    },
    // 某一级标签下的三级标签选项（仅返回该行层级对应选项）
    level3OptionsOf(row) {
      const data = row || {}
      const level1 = String(data.level1 || '').trim()
      const level2 = String(data.level2 || '').trim()
      const key = `${level1}\u0000${level2}`
      const options = this.levelOptions.level3Map[key]
        ? [...this.levelOptions.level3Map[key]]
        : []
      const current = String(data.level3 || '').trim()
      if (current && !options.includes(current)) options.unshift(current)
      return options
    },

    /* ====== 表格内下拉变更：选中上一级后清空下一级，避免层级不匹配 ====== */
    onRowLevel1Change(row) {
      row.level2 = ''
      row.level3 = ''
    },
    onRowLevel2Change(row) {
      row.level3 = ''
    },
    onRowLevel3Change() {},

    /* ====== 接口检索 ====== */
    pickResponseList(res) {
      const data = res && res.data !== undefined ? res.data : res
      if (Array.isArray(data)) return data
      if (data && typeof data === 'object') {
        for (const key of ['list', 'items', 'records', 'data']) {
          if (Array.isArray(data[key])) return data[key]
        }
      }
      return []
    },
    /**
     * 接口单条记录渲染为表格一行（与接口返回条数一致）：
     * 记录形如 { date, tagList: [{ tag1, tag2, tag3 }, ...], taskId, userName }，
     * 该记录的多个标签组合保存在 row.tagList 中，在标签列内逐个展示下拉框。
     */
    normalizeRows(list) {
      const toText = value => (value === undefined || value === null ? '' : String(value).trim())
      const optionTags = []
      const rows = (Array.isArray(list) ? list : []).map((item, index) => {
        const record = item || {}
        const rawTagList = Array.isArray(record.tagList) ? record.tagList : []
        const tagList = rawTagList.map(tag => {
          const t = tag || {}
          const entry = {
            level1: toText(t.tag1 !== undefined && t.tag1 !== null ? t.tag1 : t.level1),
            level2: toText(t.tag2 !== undefined && t.tag2 !== null ? t.tag2 : t.level2),
            level3: toText(t.tag3 !== undefined && t.tag3 !== null ? t.tag3 : t.level3)
          }
          optionTags.push({ ...entry })
          return entry
        })
        if (!tagList.length) {
          tagList.push({ level1: '', level2: '', level3: '' })
        }
        const operator = record.username !== undefined
          ? record.username
          : (record.userName !== undefined ? record.userName : (record.operator || ''))
        const firstSaveTime = record.firstSaveTime !== undefined
          ? record.firstSaveTime
          : (record.date !== undefined ? record.date : (record.createTime || ''))
        const taskId = record.taskId !== undefined && record.taskId !== null ? record.taskId : ''
        return {
          ...record,
          id: record.id !== undefined && record.id !== null ? record.id : (taskId || `tag_${index + 1}`),
          taskId,
          tagList,
          tagName: record.tagName || record.tagAll || (tagList[0] && tagList[0].level1) || '',
          firstSaveTime,
          operator
        }
      })
      this.tagOptionList = optionTags
      return rows
    },
    fetchData() {
      this.loading = true
      const params = {
        tagAll: this.query.allTag || '',
        date: this.query.date || '',
        username: this.query.operator || '',
        tag1: this.query.level1 || '',
        tag2: this.query.level2 || '',
        tag3: this.query.level3 || ''
      }
      return tagTaskSearch(params)
        .then(res => {
          const hasStatus = res && (
            res.code !== undefined ||
            res.success !== undefined ||
            typeof res.result === 'number'
          )
          if (hasStatus && res.code !== 0 && res.success !== true && res.result !== 0) {
            throw new Error((res && (res.message || res.msg)) || '标签检索失败')
          }
          this.rows = this.normalizeRows(this.pickResponseList(res))
        })
        .catch(err => {
          this.rows = []
          this.tagOptionList = []
          this.$message && this.$message.error((err && err.message) || '标签检索失败')
        })
        .finally(() => {
          this.loading = false
        })
    },
    handleSearch() {
      this.page = 1
      return this.fetchData()
    },
    handleReset() {
      this.query = { allTag: '', date: '', operator: '', level1: '', level2: '', level3: '' }
      this.page = 1
    },
    handlePageChange(page) {
      this.page = page
    },
    /**
     * 解析详情接口返回：
     * 数据结构为 { date, list: [{ adviceId, tag1, tag2, tag3, taglist, type, title, session,
     * representative, delegation, cbxx, data_base, uniqueId, ... }], taskId, userName }
     */
    extractDetailData(res) {
      const unwrap = value => {
        if (typeof value === 'string') {
          try {
            return unwrap(JSON.parse(value))
          } catch (e) {
            return { list: [], meta: {} }
          }
        }
        if (!value || typeof value !== 'object') return { list: [], meta: {} }
        if (Array.isArray(value)) {
          // 分组数组 [{ date, list: [...] }]：合并各组 list
          if (value.some(v => v && typeof v === 'object' && Array.isArray(v.list))) {
            const merged = []
            let meta = {}
            value.forEach(v => {
              if (v && Array.isArray(v.list)) {
                merged.push(...v.list)
                if (!Object.keys(meta).length) meta = v
              } else if (v) {
                merged.push(v)
              }
            })
            return { list: merged, meta }
          }
          return { list: value, meta: {} }
        }
        if (Array.isArray(value.list)) return { list: value.list, meta: value }
        // 兼容外层再包一层 data 的情况
        if (value.data !== undefined && value.data !== value) {
          const inner = unwrap(value.data)
          if (inner.list.length) return { list: inner.list, meta: { ...value, ...inner.meta } }
        }
        return { list: [], meta: {} }
      }
      const body = res && res.data !== undefined ? res.data : res
      return unwrap(body)
    },
    /** 查看/详情：调用 task/tagTaskDetail，取返回数据中的 list 渲染到右侧 ClusterResultTable */
    async handleDetail(row) {
      if (!row) return
      const taskId = row.taskId !== undefined && row.taskId !== null ? row.taskId : ''
      try {
        const res = await tagTaskDetail({ taskId })
        if (res && res.code !== undefined && res.code !== 0) {
          throw new Error(res.message || res.msg || '获取标签详情失败')
        }
        const { list, meta } = this.extractDetailData(res)
        if (!list.length) {
          this.$message && this.$message.warning('该标签任务暂无数据')
          return
        }
        // 用详情 list 替换右侧结果表格数据
        this.$store.dispatch('adviceCluster/showTagDetailResults', { list, meta, taskId })
        this.$emit('close')
      } catch (err) {
        this.$message && this.$message.error((err && err.message) || '获取标签详情失败')
      }
    }
  }
}
</script>

<style scoped>
/* ------ mask ------ */
.tag-search-mask {
  position: fixed;
  top: 0;
  left: 0;
  right: 0;
  bottom: 0;
  background: rgba(0, 0, 0, 0.4);
  z-index: 9998;
  display: none;
}
.tag-search-mask.show {
  display: block;
}

/* ------ modal ------ */
.tag-search-modal {
  position: fixed;
  top: 50%;
  left: 50%;
  transform: translate(-50%, -50%);
  width: 1140px;
  max-width: calc(100vw - 40px);
  max-height: 90vh;
  background: #fff;
  border-radius: 10px;
  box-shadow: 0 8px 40px rgba(0, 0, 0, 0.2);
  z-index: 9999;
  display: none;
  flex-direction: column;
  overflow: hidden;
}
.tag-search-modal.show {
  display: flex;
}

/* ------ header ------ */
.tag-search-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding: 12px 16px;
  border-bottom: 1px solid var(--border-color, #e5e7eb);
  background: #fff;
}
.tag-search-title {
  font-size: 14px;
  font-weight: 700;
  color: #333;
}
.tag-search-close {
  cursor: pointer;
  font-size: 20px;
  color: #666;
  line-height: 1;
}
.tag-search-close:hover {
  color: var(--primary-red, #c9190b);
}

/* ------ 检索条件 ------ */
.tag-search-form {
  display: grid;
  grid-template-columns: minmax(0, 1fr) 120px;
  align-items: center;
  padding: 2px 34px 2px;
}
.tag-search-form > * {
  margin-right: 16px;
}
.tag-search-form > *:last-child {
  /* margin-right: 0; */
}
.tag-search-query-box,
.tag-search-actions-box {
  /* border: 1px solid #e5e7eb; */
  background: #fff;
  min-height: 94px;
}
.tag-search-query-box {
  display: grid;
  grid-template-columns: repeat(3, minmax(0, 1fr));
  align-items: center;
  padding: 12px 18px;
}
.tag-search-query-box > * {
  margin-right: 20px;
  margin-bottom: 14px;
}
.tag-search-query-box > *:nth-child(3n) {
  margin-right: 0;
}
.tag-search-query-box > *:last-child {
  margin-bottom: 0;
}
.tag-search-item {
  display: flex;
  align-items: center;
  justify-content: center;
  min-width: 0;
}
.tag-search-label {
  flex: 0 0 92px;
  font-size: 12px;
  color: #333;
  white-space: nowrap;
  text-align: right;
  margin-right: 8px;
}
.tag-search-input {
  flex: 1;
  min-width: 0;
  max-width: 166px;
  height: 28px;
  padding: 0 8px;
  border: 1px solid var(--border-color, #dcdfe6);
  border-radius: 4px;
  font-size: 12px;
  outline: none;
}
.tag-search-input:focus {
  border-color: var(--primary-red, #c9190b);
}
.tag-search-date-picker {
  flex: 1;
  min-width: 0;
  max-width: 166px;
}
:deep(.tag-search-date-picker.el-date-editor) {
  width: 166px;
}
:deep(.tag-search-date-picker .el-input__inner) {
  height: 28px;
  line-height: 28px;
  padding: 0 30px 0 30px;
  font-size: 12px;
  border-radius: 4px;
}
:deep(.tag-search-date-picker .el-input__icon) {
  line-height: 28px;
}
.tag-search-select {
  width: 150px;
}
.tag-search-actions-box {
  display: flex;
  align-items: center;
  justify-content: center;
}

/* ------ 表格 ------ */
.tag-search-table-wrap {
  flex: 1;
  overflow: auto;
  padding: 4px 14px 0;
  min-height: 300px;
}
:deep(.el-table) {
  width: 100% !important;
  table-layout: fixed;
}
.tag-name-text {
  font-weight: 600;
}
.tag-row-select {
  width: 100%;
}
.tag-cell-selects .tag-row-select + .tag-row-select {
  margin-top: 4px;
}
:deep(.tag-search-header-cell) {
  background: var(--table-header, #f7f8fa) !important;
  color: #333;
  font-weight: bold;
  text-align: center;
}
:deep(.el-table th),
:deep(.el-table td) {
  text-align: center;
}
:deep(.tag-row-select .el-input__inner) {
  text-align: center;
}

/* ------ 底部 ------ */
.tag-search-footer {
  display: flex;
  align-items: center;
  justify-content: flex-end;
  padding: 12px 16px;
  border-top: 1px solid var(--border-color, #e5e7eb);
}

@media (max-width: 900px) {
  .tag-search-form {
    grid-template-columns: 1fr;
  }
  .tag-search-query-box {
    grid-template-columns: repeat(2, minmax(0, 1fr));
  }
  .tag-search-actions-box {
    min-height: 52px;
  }
}

@media (max-width: 560px) {
  .tag-search-query-box {
    grid-template-columns: 1fr;
  }
  .tag-search-modal {
    max-width: calc(100vw - 16px);
  }
}
</style>
