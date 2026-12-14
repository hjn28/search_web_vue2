<template>
  <div class="delegate-panel" v-loading="exportLoading">
    <div class="table-scroll">
      <el-table
        ref="mainTable"
        :data="rows"
        row-key="_id"
        stripe
        :default-expand-all="true"
        border
        style="width: 100%"
        height="100%"
        :header-cell-style="{ background: '#fafafa', color: '#606266', fontWeight: 'normal', textAlign: 'center', fontSize: '12px' }"
        :cell-style="{ fontSize: '12px' }"
        @selection-change="handleSelectionChange"
      >
        <el-table-column type="expand">
          <template slot-scope="props">
            <div class="expand-wrap">
              <div class="expand-label">推荐理由：<span style="color: #606266;">{{ props.row.reason.summary }}</span></div>
              <el-table
                v-if="getTjReason(props.row).length"
                :data="getTjReason(props.row)"
                border
                size="mini"
                :header-cell-style="{ background: '#fff', color: '#606266', fontWeight: 'normal', fontSize: '11px' }"
                :cell-style="{ fontSize: '11px' }"
              >
                <el-table-column type="index" label="序号" width="60" align="center"></el-table-column>
                <el-table-column prop="title" label="文件名及相关内容" align="center">
                  <template slot-scope="scope">
                    <div style="text-align: left;">
                      <div>
                        <span class="link" @click="viewFile(scope.row)">{{ scope.row.title }}</span>
                        <span class="file_type">{{ typeMap[scope.row.source_type] }}</span>
                      </div>
                      <div>{{ scope.row.text }}</div>
                    </div>
                  </template>
                </el-table-column>
                <!-- <el-table-column prop="text" label="文件名及相关内容" align="center"></el-table-column> -->
                <el-table-column label="操作" width="60" align="center">
                  <template slot-scope="scope">
                    <span class="link" @click="viewFile(scope.row)">查看</span>
                  </template>
                </el-table-column>
              </el-table>
            </div>
          </template>
        </el-table-column>
        <el-table-column type="selection" width="50" align="center"></el-table-column>
        <el-table-column type="index" label="序号" width="50" align="center"></el-table-column>
        <el-table-column prop="name" label="代表" width="100" align="center">
          <template slot-scope="{ row }">
            <div class="nameAnddbt">
              <div class="db_name">{{ row.name }}</div>
              <div class="db_group">{{ row.dbt + '代表团' }}</div>
            </div>
          </template>
        </el-table-column>
        <el-table-column prop="gender" label="性别" width="55" align="center"></el-table-column>
        <el-table-column prop="xianrenzhiwu" label="现任职务" width="160"></el-table-column>
        <el-table-column label="关注问题标签" width="200">
          <template slot-scope="{ row }">
            <!-- <span v-for="(tag, index) in row.tags" :key="index" class="tag">{{ tag.tag }}</span> -->
            <el-tooltip effect="dark" :content="getTagsDetail(row.ai_focus)" placement="top" popper-class="desc-tooltip-popper">
              <div class="tags-cell">
                <span v-for="(tag, index) in row.ai_focus" :key="index" class="tag">{{ tag }}</span>
              </div>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column label="代表画像" min-width="240">
          <template slot-scope="{ row }">
            <!-- <span class="desc-text">{{ row.profile_text }}</span> -->
            <el-tooltip effect="dark" :content="row.profile_text" placement="top" popper-class="desc-tooltip-popper">
              <span class="desc-text">{{ row.profile_text }}</span>
            </el-tooltip>
          </template>
        </el-table-column>
        <el-table-column label="操作" width="70" align="center">
          <template slot-scope="{ row }">
            <el-button class="archive-btn" size="mini" @click="viewArchive(row)">查看完整档案</el-button>
          </template>
        </el-table-column>
      </el-table>
    </div>
    <div class="panel-footer">
      <div class="total-num">
        共<span style="color: #D40001;margin: 0 5px;">{{ tableData.length }}</span>条
      </div>
      <el-button class="export-btn" size="small" @click="handleExport">导出</el-button>
    </div>
    
    
    <el-dialog title="详情" :close-on-click-modal="false" :visible.sync="reportDialogVisible" custom-class="delegate-info-dialog-class" :append-to-body="true" :destroy-on-close="true">
      <div class="report_container">
        <div class="report_title">{{ reportTitle }}</div>
        <div class="report_content" v-html="reportContent"></div>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { exportAiSearch } from "../../../api/dbxx.js";
import { generateUUID } from '../../../utils/util.js'
export default {
  name: 'delegateResultPanel',
  props: {
    tableData: {
      type: Array,
      default: () => []
    },
    ai_search: {
      type: String,
      default: ''
    },
    search: {
      type: String,
      default: ''
    },
    query: {
      type: String,
      default: ''
    }
  },
  data() {
    return {
      multipleSelection: [],
      exportLoading: false,
      reportDialogVisible: false,
      reportTitle: '',
      reportContent: '',
      typeMap: {
        'suggestion': '建议',
        'proposal': '议案',
        'news': '新闻报道',
        'xindetihui': '心得体会'
      }
    }
  },
  computed: {
    rows() {  
      const list = (this.tableData.length ? this.tableData : []).map(item => ({
        ...item,
        _id: item._id ? item._id : generateUUID(),
        checked: false
      }))
      return list;
    } 
  },
  methods: {
    getTagsDetail(tags) {
      // const list = tags.map(m => m)
      return tags.join('、')
    },
    handleSelectionChange(val) {
      this.multipleSelection = val
    },
    sendToHost(type, data) {
      if (window.parent === window) return
      window.parent.postMessage(JSON.parse(JSON.stringify({ channel: 'delegateHome', type: type, data: data })), "*")
    },
    getTjReason(row) {
      const data = (row.reason && row.reason.source_snippets) ? row.reason.source_snippets : []
      return data
    },
    viewArchive(row) {
      this.$router.push({ name: 'delegateInfo', query: { name: row.name } })
    },
    jumpToTarget() {
      this.$nextTick(_ => {
        const targetEl = document.getElementById('dialog-highlight-dom')
        if (targetEl) {
          targetEl.scrollIntoView({
            behavior: 'smooth',
            block: 'center'
          })
        }
      })
    },
    textToParagraphs(text) {
      if (!text) return ''
      return text
        .split('\n')
        .map(line => line.trim())
        .filter(line => line.length > 0)
        .map(line => `<p>${this.escapeHtml(line)}</p>`)
        .join('');
    },
    escapeHtml(str) {
      return str
        .replace(/&/g, '&amp;')
        .replace(/</g, '&lt;')
        .replace(/>/g, '&gt;')
        .replace(/"/g, '&quot;')
        .replace(/'/g, '&#39;')
    },
    viewFile(item) {
      if (item.source_type === "news" || item.source_type === "xindetihui") {
        this.reportTitle = item.title
        let ta = document.createElement('textarea');
        ta.innerHTML = item.full_text;
        let decode = ta.value;
        let html = new DOMParser().parseFromString(decode, 'text/html')
        let DOMAIN_RE = /^https?:\/\/[^/]+/i;
        for(let i = 0; i < html.querySelectorAll('img').length; i++) {
          let s = html.querySelectorAll('img')[i].getAttribute('src')
          if (!s) return
          if (DOMAIN_RE.test(s)) {
            html.querySelectorAll('img')[i].setAttribute('src', s.replace(DOMAIN_RE, window.location.href.split('?')[0]))
          }
        }
        for(let j = 0; j < html.querySelectorAll('video').length; i++) {
          let s = html.querySelectorAll('video')[j].getAttribute('src')
          if (!s) return
          if (DOMAIN_RE.test(s)) {
            html.querySelectorAll('video')[j].setAttribute('src', s.replace(DOMAIN_RE, window.location.href.split('?')[0]))
          }
        }
        this.reportContent = this.textToParagraphs(html.body.innerHTML)
        const textList = item.text.split('\n')
        textList.forEach(f => {
          debugger
          this.reportContent = this.reportContent.replace(f, `<span id="dialog-highlight-dom">${f}</span>`)
        })
        this.reportDialogVisible = true
        this.jumpToTarget();

        return
      }
      let data = {
        ...item,
        id: item.doc_id
      };
      if (item.source_type === "proposal") {
        data.itemType = '议案'
      }
      if (item.source_type === "suggestion") {
        data.itemType = '建议'
      }
      this.sendToHost(data.itemType, data)
    },
    handleExport() {
      let that = this
      this.exportLoading = true
      const data = {
        ai_search: this.ai_search,
        search: this.query + (this.search ? ',' + this.search.split('/n').join(',') : ''),
        list: this.multipleSelection.length ? this.multipleSelection : this.tableData
      }
      exportAiSearch(data).then(res => {
        that.exportLoading = false
        const url = window.URL.createObjectURL(res);
        const link = document.createElement('a');
        link.href = url;
        link.download = 'AI推荐代表.xlsx';
        document.body.appendChild(link);
        link.click();
        // 清理资源，避免内存泄漏
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        that.$message.success('已导出检索结果')
      }).catch(err => {
        that.exportLoading = false
        console.log(err)
      })
    }
  }
}
</script>

<style lang="scss" scoped>
.delegate-panel {
  display: flex;
  flex-direction: column;
  height: 100%;
  min-height: 0;
}

.table-scroll {
  flex: 1;
  min-height: 0;
  padding: 8px 12px 0;
  overflow: auto;

  ::v-deep .el-table__body tr.el-table__row--striped td {
    background: #f5f9ff;
  }
  ::v-deep .el-table__body tr.el-table__row--striped:hover > td {
    background: #eaf3ff;
  }
  // ::v-deep .el-table__body tr.el-table__expanded-row > td {
  //   background: #fff;
  // }
  ::v-deep .el-table__body tr.el-table__row--striped + tr > td.el-table__expanded-cell {
    background: #f5f9ff;
  }
  ::v-deep .el-table__body tr.el-table__row--striped + tr > td.el-table__expanded-cell:hover {
    background: #eaf3ff !important;
  }
  ::v-deep .expand-wrap .el-table,
  ::v-deep .expand-wrap .el-table tr,
  ::v-deep .expand-wrap .el-table th,
  ::v-deep .expand-wrap .el-table td {
    background: transparent !important;
  }
}

.tags-cell {
  display: flex;
  flex-wrap: wrap;
  align-content: flex-start;
  max-height: 72px;
  overflow: hidden;
}

.db_name {
  font-weight: bold;
}

.db_group,
.file_type {
  // margin-left: 10px;
  // padding: 2px 8px;
  background: #eaf2ff;
  border-radius: 3px;
  // font-size: 12px;
  font-weight: 600;
  color: #2f7ef7;
  white-space: nowrap;
}
.file_type {
  padding: 2px 5px;
  margin-left: 10px;
}
.tag {
  display: inline-block;
  margin: 2px 4px 2px 0;
  padding: 0 6px;
  line-height: 18px;
  font-size: 11px;
  color: #409eff;
  background: #ecf5ff;
  border: 1px solid #b3d8ff;
  border-radius: 2px;
}

.desc-text {
  // display: block;
  display: -webkit-box;
  overflow: hidden;
  font-size: 11px;
  line-height: 1.7;
  color: #606266;
  word-break: break-all;
  -webkit-line-clamp: 3;
  -webkit-box-orient: vertical;
}

.archive-btn {
  width: 32px;
  white-space: pre-wrap;
  padding: 4px 8px;
  font-size: 11px;
  color: #606266;
  border-color: #dcdfe6;
}

.expand-wrap {
  padding: 8px 12px 10px 28px;
}

.expand-label {
  margin-bottom: 6px;
  font-size: 12px;
  color: #e40001;
}

.link {
  color: #409eff;
  cursor: pointer;
}

.panel-footer {
  flex: 0 0 auto;
  display: flex;
  justify-content: space-between;
  align-items: center;
  padding: 10px 16px;
}

.export-btn {
  padding: 6px 16px;
  font-size: 12px;
  color: #fff;
  background: #409eff;
  border-color: #409eff;
  border-radius: 2px;
}
</style>
<style>
.desc-tooltip-popper {
  max-width: 420px;
  line-height: 1.7;
  word-break: break-all;
}
.el-dialog__wrapper {
  z-index: 10005 !important;
}
.delegate-info-dialog-class .el-icon-close:before {
  top: 0;
  right: 0;
  color: #303133 !important;
}
.delegate-info-dialog-class .el-dialog__body {
  padding-top: 0;
}
.delegate-info-dialog-class .el-dialog__body .report_container {
  height: 500px;
  overflow-y: auto;
}
.delegate-info-dialog-class .el-dialog__body .report_container .report_title {
  text-align: center;
  font-weight: bold;
}
.delegate-info-dialog-class .el-dialog__body .report_container .report_content p {
  text-indent: 2em;
}
.delegate-info-dialog-class .el-dialog__body .report_container .report_content #dialog-highlight-dom {
  color: #D40001;
}
</style>