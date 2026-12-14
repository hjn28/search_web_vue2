<template>
  <div class="doc-panel">
    <div class="panel-hint">一次检索结果（勾选可作为检索案件的条件）</div>
    <div class="doc-list">
      <div v-for="(doc, index) in list" :key="index" class="doc-item">
        <div class="doc-head">
          <el-checkbox v-model="doc.checked" class="doc-check"></el-checkbox>
          <span class="doc-title">{{ doc.title }}</span>
          <span class="origin-link" @click="viewOrigin(doc)">查看原文</span>
        </div>
        <div class="doc-meta">
          <span>来源：{{ doc.source }}</span>
          <span class="meta-split">|</span>
          <span>年份：{{ doc.year }}</span>
        </div>
        <div class="doc-keywords">
          <span class="kw-label">关键词：</span>
          <span v-for="kw in doc.keywords" class="kw">{{ kw }}</span>
        </div>
        <div class="doc-snippet">
          <el-checkbox v-model="doc.snippetChecked" class="snippet-check"></el-checkbox>
          <div class="snippet-body">
            <div class="snippet-line">
              <span class="snippet-label">{{ doc.snippetLabel }}</span>{{ doc.snippetText }}
            </div>
          </div>
        </div>
      </div>
    </div>
  </div>
</template>

<script>
export default {
  name: 'searchResultPanel',
  props: {
    docs: {
      type: Array,
      default: () => []
    }
  },
  data() {
    return {
      list: (this.docs.length ? this.docs : []).map(item => ({
        ...item,
        checked: false,
        snippetChecked: false
      }))
    }
  },
  methods: {
    viewOrigin(doc) {
      this.$message.info(`查看原文：${doc.title}`)
    }
  }
}
</script>

<style lang="scss" scoped>
.doc-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.panel-hint {
  flex: 0 0 auto;
  padding: 12px 16px;
  font-size: 12px;
  color: #606266;
}

.doc-list {
  flex: 1;
  min-height: 0;
  padding: 0 16px 16px;
  overflow-y: auto;
}

.doc-item {
  margin-bottom: 12px;
  padding: 10px 12px;
  border: 1px solid #ebeef5;
  border-radius: 4px;

  &:last-child {
    margin-bottom: 0;
  }
}

.doc-head {
  display: flex;
  align-items: flex-start;
}

.doc-check {
  flex: 0 0 auto;
  margin-right: 6px;

  ::v-deep .el-checkbox__label {
    display: none;
  }
}

.doc-title {
  flex: 1;
  min-width: 0;
  font-size: 12px;
  line-height: 1.6;
  color: #303133;
  cursor: pointer;
}

.origin-link {
  flex: 0 0 auto;
  margin-left: 10px;
  padding: 0 8px;
  height: 20px;
  line-height: 20px;
  font-size: 11px;
  color: #fff;
  background: #409eff;
  border-radius: 2px;
  cursor: pointer;
}

.doc-meta {
  margin: 8px 0;
  font-size: 11px;
  color: #909399;
}

.meta-split {
  margin: 0 8px;
  color: #dcdfe6;
}

.doc-keywords {
  display: flex;
  flex-wrap: wrap;
  align-items: center;
  font-size: 11px;
  color: #606266;
}

.kw-label {
  margin-right: 4px;
}

.kw {
  margin: 2px 6px 2px 0;
  padding: 0 6px;
  line-height: 18px;
  color: #606266;
  background: #fafafa;
  border: 1px solid #dcdfe6;
  border-radius: 2px;
}

.doc-snippet {
  display: flex;
  align-items: flex-start;
  margin-top: 10px;
  padding-top: 10px;
  font-size: 11px;
  line-height: 1.9;
  border-top: 1px dashed #ebeef5;
}

.snippet-check {
  flex: 0 0 auto;
  margin-right: 6px;

  ::v-deep .el-checkbox__label {
    display: none;
  }
}

.snippet-body {
  flex: 1;
  min-width: 0;
  color: #606266;
}

.snippet-label {
  margin-right: 4px;
  font-weight: 600;
  color: #303133;
}
</style>
