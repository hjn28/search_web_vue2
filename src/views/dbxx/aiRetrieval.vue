<template>
  <div class="ai-page">
    <div class="left-panel">
      <div class="left-block query-block">
        <div class="page-title">确认检索内容</div>
        <div class="query-box">
          <el-input
            v-model="query"
            class="query-input"
            type="textarea"
            :rows="4"
            resize="none"
          ></el-input>
          <div v-if="!query" class="query-placeholder">
            <i class="el-icon-document"></i>
            <p>请输入检索条件，输入后可直接点击【检索相关代表】；</p>
            <p>也可先点击【查看和扩展搜索条件】，完善检索条件，再点击【检索相关代表】。</p>
          </div>
        </div>
        <el-button class="expand-btn" type="danger" @click="handleExpand">
          <i class="el-icon-search"></i>查看和扩展搜索条件
        </el-button>
      </div>

      <div class="left-block result-block" v-loading="leftLoading">
        <div class="result-scroll">
          <div class="block-title">AI对问题的理解：</div>
          <div class="ai-understand">
            <span v-if="expanded">{{ aiUnderstanding }}</span>
          </div>

          <div class="block-title">AI扩展的搜索词：</div>
          <div class="ai-words">
            <div
              v-for="word in aiWords"
              v-show="expanded"
              :key="word"
              class="word-item"
              :class="{ checked: checkedWords.indexOf(word) > -1 }"
              @click="toggleWord(word)"
            >
              <span class="word-check"><i v-if="checkedWords.indexOf(word) > -1" class="el-icon-check"></i></span>
              <span class="word-text">{{ word }}</span>
            </div>
          </div>

          <div class="block-title">您本人可进一步扩展搜索词：</div>
          <div class="custom-box">
            <el-input
              v-model="customWords"
              class="custom-input"
              type="textarea"
              :rows="4"
              resize="none"
              :placeholder="'1、您可从右侧政策文件中提取词汇/短句等作为检索内容。\n2、也可自行添加更多检索条件。\n3、每个检索条件占一行（不同检索条件需换行）'"
            ></el-input>
          </div>
        </div>
        <div class="left-footer">
          <el-button class="search-btn" type="danger" @click="handleSearch">
            <i class="el-icon-search"></i>检索相关代表
          </el-button>
        </div>
      </div>
    </div>

    <div class="panel right-panel" v-loading="rightLoading">
      <div class="right-panel-btn" v-if="rightView === 'docDetail'">
        <button class="btn btn-outline btn-sm" @click="backToTable">返回上级</button>
      </div>
      <div class="right-panel-content" ref="rightPanelContent">
        <!-- <search-result-panel v-if="rightView === 'doc'"></search-result-panel> -->
        <!-- 一次拓展结果 -->
        <ExpandResultsView v-if="rightView === 'doc'"
          :expand-results="expandResults"
          @expand-title-click="onExpandTitleClick"
          @expand-keyword-click="onExpandKeywordClick"
          @expand-segment-change="onExpandSegmentChange"
        />
        <DetailView v-else-if="rightView === 'docDetail'" :detail="detail" @back="backToTable" />
        <delegate-result-panel v-else-if="rightView === 'delegate'" :tableData="tableData" :ai_search="checkedWords.join(',')" :search="customWords" :query="query"></delegate-result-panel>
        <div v-else class="right-empty">
          <i class="el-icon-s-data"></i>
          <p>输入检索条件后，点击【查看和扩展搜索条件】查看一次检索结果</p>
        </div>
        <button v-if="showBackTop" class="back-top-btn" @click="scrollRightToTop">↑ 回到顶部</button>
      </div>
    </div>
  </div>
</template>

<script>
import searchResultPanel from './components/searchResultPanel.vue'
import ExpandResultsView from '../adviceSearch/components/ExpandResultsView.vue'
import delegateResultPanel from './components/delegateResultPanel.vue'
import { aiExtendedSearch, aiSearchDb } from "../../api/dbxx.js";
import { searchZF } from '../../api/login'
import DetailView from '../adviceSearch/components/DetailView.vue'

export default {
  name: 'aiRetrieval',
  components: {
    searchResultPanel,
    delegateResultPanel,
    ExpandResultsView,
    DetailView
  },
  data() {
    return {
      query: '',
      expanded: false,
      rightView: '',
      checkedWords: [],
      customWords: '',
      aiUnderstanding: '',
      aiWords: [],
      expandResults: [],
      expandSelection: [],
      detail: '',
      showBackTop: false,
      tableData: [],
      rightLoading: false,
      leftLoading: false,
      prevQuery: ''
    }
  },
  mounted() {
    const el = this.$refs.rightPanelContent
    if (el) {
      el.addEventListener('scroll', this.handleRightScroll)
      this.handleRightScroll()
    }
  },
  beforeDestroy() {
    const el = this.$refs.rightPanelContent
    if (el) el.removeEventListener('scroll', this.handleRightScroll)
  },
  methods: {
    toggleWord(word) {
      const index = this.checkedWords.indexOf(word)
      if (index > -1) {
        this.checkedWords.splice(index, 1)
      } else {
        this.checkedWords.push(word)
      }
    },
    handleExpand() {
      if (!this.query.trim()) {
        this.$message.warning('请先输入检索条件')
        return
      }
      this.leftLoading = true
      this.expanded = true
      this.rightView = 'doc'
      aiExtendedSearch({ content: this.query }).then(res => {
        this.leftLoading = false
        this.prevQuery = this.query.trim()
        if (res.result === 0) {
          this.aiWords = res.data.search_terms || []
          this.checkedWords = this.aiWords.slice(0)
          this.aiUnderstanding = res.data.understanding || ''
        } else {
          console.log('=====res=====', res)
        }
      })

      searchZF({ text: this.query, content: '' })
        .then(res => {
          this.expandResults = Array.isArray(res && res.data) ? res.data : []
        })
        .catch(() => {
          // this.$store.commit('adviceCluster/SET_EXPAND_RESULTS', [])
          // this.addHistory('一次拓展（接口异常）', `关键词：${text}`)
          // this.showAlert('一次拓展接口异常')
        })
    },
    backToTable() {
      this.rightView = 'doc'
    },
    handleSearch() {
      if (!this.query.trim()) {
        this.$message.warning('请先输入检索条件')
        return
      }
      this.rightLoading = true
      this.leftLoading = true
      const aikeyword = this.checkedWords.join(',')
      const customkeyword = this.customWords.split('/n').join(',')
      aiSearchDb({terms: aikeyword + customkeyword, content: this.query.trim()}).then(res => {
        this.prevQuery = this.query.trim()
        this.rightLoading = false
        this.expanded = true
        this.rightView = 'delegate'
        if (res.data && res.data.deputies) {
          this.tableData = res.data.deputies
        } else {
          this.$message.error(res.message)
        }
      })

      if (this.prevQuery === this.query.trim()) {
        this.leftLoading = false
        return
      }

      aiExtendedSearch({ content: this.query }).then(res => {
        this.leftLoading = false
        if (res.result === 0) {
          this.aiWords = res.data.search_terms || []
          this.checkedWords = []
          this.aiUnderstanding = res.data.understanding || ''
        } else {
          console.log('=====res=====', res)
        }
      })
    },
    onExpandTitleClick(item) {
      this.detail = {
        visible: true,
        html: item.content_html ? String(item.content_html) : '暂无正文内容',
        matchType: '正文'
      }
      this.rightView = 'docDetail'
    },
    onExpandKeywordClick() {},
    onExpandSegmentChange() {},
    handleRightScroll() {
      if (this._rafPending) return
      this._rafPending = true
      requestAnimationFrame(() => {
        const el = this.$refs.rightPanelContent
        if (el) this.showBackTop = el.scrollTop > 0
        this._rafPending = false
      })
    },
    scrollRightToTop() {
      const el = this.$refs.rightPanelContent
      el && el.scrollTo({ top: 0, behavior: 'smooth' })
    },
  }
}
</script>

<style lang="scss" scoped>
.ai-page {
  display: flex;
  box-sizing: border-box;
  width: 100%;
  height: 100vh;
  padding: 12px;
  overflow: hidden;
  background: #f2f4f7;
  font-family: 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif;
  color: #303133;
}

.panel {
  box-sizing: border-box;
  height: 100%;
  background: #fff;
  border-radius: 6px;
  overflow: hidden;
}

.left-panel {
  flex: 0 0 46%;
  max-width: 405px;
  min-width: 380px;
  display: flex;
  flex-direction: column;
  margin-right: 12px;
}

.left-block {
  box-sizing: border-box;
  border-radius: 6px;
}

.query-block {
  flex: 0 0 auto;
  // padding: 14px 16px;
  background: #fff;
}

.result-block {
  flex: 1;
  min-height: 0;
  display: flex;
  flex-direction: column;
  margin-top: 12px;
  background: #fff;
}

.result-scroll {
  flex: 1;
  min-height: 0;
  padding: 8px 12px 0;
  overflow-y: auto;
}

.page-title {
  // margin-bottom: 12px;
  font-size: 14px;
  font-weight: 600;
  height: 35px;
  line-height: 35px;
  background-color: #F56C6C;
  border-radius: 6px 6px 0 0;
  padding-left: 25px;
}

.query-box {
  position: relative;
  // margin-bottom: 12px;
  padding: 8px 12px;
}

.query-input {
  ::v-deep .el-textarea__inner {
    height: 150px;
    padding: 14px;
    font-size: 12px;
    line-height: 1.9;
    color: #303133;
    border-radius: 4px;
    resize: none;
  }
}

.query-placeholder {
  position: absolute;
  top: 0;
  right: 0;
  bottom: 0;
  left: 0;
  display: flex;
  flex-direction: column;
  align-items: center;
  justify-content: center;
  padding: 0 24px;
  font-size: 12px;
  line-height: 1.9;
  color: #606266;
  text-align: center;
  pointer-events: none;
  cursor: text;

  i {
    margin-bottom: 8px;
    font-size: 30px;
    color: #c0c4cc;
  }

  p {
    margin: 0;
  }
}

.expand-btn {
  height: 32px;
  margin-left: 12px;
  margin-bottom: 10px;
  padding: 0 14px;
  font-size: 12px;
  background: #e40001;
  border-color: #e40001;
  border-radius: 4px;
}

.block-title {
  margin-bottom: 8px;
  font-size: 12px;
  font-weight: 600;
  color: #303133;
}

.ai-understand {
  min-height: 18px;
  max-height: 70px;
  overflow-y: auto;
  margin-bottom: 5px;
  padding-bottom: 10px;
  font-size: 12px;
  line-height: 1.9;
  color: #606266;
  border-bottom: 1px solid #ebeef5;
}

.ai-words {
  display: flex;
  flex-wrap: wrap;
  min-height: 24px;
  max-height: 130px;
  overflow-y: auto;
  margin-bottom: 8px;
  // padding-bottom: 10px;
  border-bottom: 1px solid #ebeef5;
}

.word-item {
  display: flex;
  align-items: center;
  height: 24px;
  margin: 0 10px 10px 0;
  padding: 0 10px;
  font-size: 12px;
  color: #409eff;
  background: #fff;
  border: 1px solid #409eff;
  border-radius: 4px;
  cursor: pointer;
  user-select: none;

  &.checked {
    color: #e40001;
    background: #fff5f5;
    border-color: #e40001;
  }
}

.word-check {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  width: 12px;
  height: 12px;
  margin-right: 8px;
  font-size: 10px;
  border: 1px solid currentColor;
  border-radius: 2px;
}

.custom-box {
  // margin-bottom: 14px;
  // padding: 12px;
  // background: #fff;
  // border: 1px solid #dcdfe6;
  // border-radius: 4px;
}

.custom-input {
  ::v-deep .el-textarea__inner {
    font-size: 12px;
    line-height: 1.9;
    border-radius: 4px;
    resize: none;
  }
}

.left-footer {
  flex: 0 0 auto;
  display: flex;
  justify-content: flex-end;
  padding: 10px 16px;
}

.search-btn {
  height: 34px;
  padding: 0 18px;
  font-size: 13px;
  background: #e40001;
  border-color: #e40001;
  border-radius: 4px;
}

.right-panel {
  flex: 1;
  min-width: 0;
  display: flex;
  flex-direction: column;

  .right-panel-content {
    flex: 1;
    display: flex;
    flex-direction: column;
    overflow-y: auto;
  }
}

.right-empty {
  margin: auto;
  font-size: 12px;
  color: #909399;
  text-align: center;

  i {
    font-size: 40px;
    color: #c0c4cc;
  }

  p {
    margin: 10px 0 0;
  }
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
</style>
