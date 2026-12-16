<template>
  <div class="delegate-page">
    <div class="panel col-left">
      <div class="brand-bar" @click="toAIRetrieval">AI找代表</div>
      <div class="search_list">
        <div class="left-title">代表履职信息查询</div>
        <div class="left-desc">输入姓名或代表团进行检索，或直接从列表中选择</div>
        <div class="search-row">
          <el-input
            v-model="keyword"
            size="small"
            placeholder="陈立恒"
            prefix-icon="el-icon-search"
            clearable
            @keyup.enter.native="searchDelegate"
          ></el-input>
          <el-select
            v-model="selectedGroup"
            class="group-select"
            size="small"
            placeholder="代表团"
            clearable
          >
            <el-option v-for="group in groupOptions" :key="group.id" :label="group.label" :value="group.id"></el-option>
          </el-select>
          <el-button class="search-btn" type="danger" size="small" @click="searchDelegate">查询</el-button>
        </div>
        <div class="contact-list">
          <div
            v-for="item in delegateList"
            :key="item.id"
            class="contact-item"
            :class="{ active: currentId === item.id }"
            @click="getDbInfo(item)"
          >
            <div class="avatar" :style="{ backgroundColor: item.color }">{{ item.dbName.charAt(0) }}</div>
            <div class="contact-info">
              <div class="contact-name-row">
                <span class="contact-name">{{ item.dbName }}</span>
                <span class="delegate-tag">{{ item.dbtName }}</span>
              </div>
              <div class="contact-title">{{ item.xrzw }}</div>
            </div>
            <div class="contact-count">{{ item.count }}条</div>
          </div>
          <div v-if="delegateList.length === 0" class="empty-tip">未找到相关代表</div>
        </div>
      </div>
    </div>

    <div class="panel col-middle">
      <div class="card">
        <div class="card-title">基本信息</div>
        <div class="info-grid">
          <div class="info-col">
            <div v-for="row in baseInfoLeft" :key="row.label" class="info-row">
              <span class="info-label" :style="{width:row.width}">{{ row.label }}</span>
              <span class="info-value">{{ row.value }}</span>
            </div>
          </div>
          <div class="info-col">
            <div v-for="row in baseInfoRight" :key="row.label" class="info-row">
              <span class="info-label">{{ row.label }}</span>
              <span class="info-value">{{ row.value }}</span>
            </div>
          </div>
        </div>
        <div class="info-row info-row-full">
          <span class="info-label">现（原）任职务</span>
          <span class="info-value">{{ xrzw }}</span>
        </div>
      </div>

      <div class="card">
        <div class="stat-row">
          <div v-for="item in stats" :key="item.label" class="stat-item">
            <span class="stat-num" :style="{ color: item.color }">{{ item.value }}</span>
            <span class="stat-label">{{ item.label }}</span>
          </div>
        </div>
        <div class="tag-group">
          <div class="tag-label">代表关注问题（AI推荐）：</div>
          <div class="tags">
            <span v-for="tag in aiTags" :key="tag" class="tag">{{ tag }}</span>
          </div>
        </div>
        <div class="tag-group">
          <div class="tag-label">代表关注问题（代表自建）：</div>
          <div class="tags">
            <span v-for="tag in selfTags" :key="tag" class="tag">{{ tag }}</span>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-title with-action">
          <span>代表AI画像</span>
          <span class="feedback-btn" @click="openFeedback">问题反馈</span>
        </div>
        <div class="profile-text">{{ profile }}</div>
      </div>
    </div>

    <div class="panel col-right" v-loading="exportDbInfoLoading">
      <div class="type-tabs-header">
        <div class="type-tabs">
          <div
            v-for="tab in tabs"
            :key="tab.value"
            class="type-tab"
            :class="{ active: activeType === tab.value }"
            @click="activeType = tab.value"
          >
            {{ tab.label }}<span class="tab-num">{{ tab.count }}</span>
          </div>
        </div>
        <div class="export-btns">
          <el-button class="export-btn" size="mini" @click="exportDelegateInfo">代表个人信息导出</el-button>
          <el-button class="export-btn" size="mini" @click="openExport">代表履职信息导出</el-button>
        </div>
      </div> 
      <div class="timeline-scroll">
        <div class="timeline">
          <div v-for="group in filteredTimeline" :key="group.year" class="tl-group">
            <div class="tl-group-head">
              <div class="tl-year">{{ group.year }}</div>
              <div class="tl-year-count">{{ group.items.length }}条</div>
            </div>
            <div v-for="(item, index) in group.items" :key="index" class="tl-item">
              <div class="tl-date">{{ item.date }}</div>
              <div class="tl-axis"><span class="tl-dot"></span></div>
              <div class="tl-content">
                <span class="tl-type" :class="typeClass[item.itemType]">{{ item.itemType }}</span>
                <span class="tl-title" @click="timelineItemClick(item)">{{ item.title }}</span>
                <div class="tl-opinion" v-if="item.itemType == '法律草案提出意见'">
                  <div class="tl-opinion-item" v-for="op in item.childList">
                    <span>{{ item.glzqgwj }}：</span>
                    <span>{{ item.plnr }}</span>
                  </div>
                </div>
              </div>
            </div>
          </div>
          <div v-if="filteredTimeline.length === 0" class="empty-tip">暂无相关记录</div>
        </div>
      </div>
    </div>

    <el-dialog title="代表履职信息导出" :close-on-click-modal="false" v-loading="exportLzInfoLoading" :visible.sync="exportDialogVisible" width="500px" custom-class="delegate-info-dialog-class" :append-to-body="true" :destroy-on-close="true">
      <div class="dialog-tip">请选择导出方式</div>
      <el-radio-group v-model="exportMode" class="export-mode-group">
        <el-radio label="1">按时间导出</el-radio>
        <el-radio label="2">按类型导出</el-radio>
      </el-radio-group>
      <div slot="footer">
        <el-button size="small" @click="exportDialogVisible = false">取消</el-button>
        <el-button size="small" type="primary" @click="exportDutyInfo">确定</el-button>
      </div>
    </el-dialog>

    <el-dialog title="问题反馈" :close-on-click-modal="false" :visible.sync="feedbackDialogVisible" custom-class="delegate-info-dialog-class" :append-to-body="true" :destroy-on-close="true">
      <el-form :model="form" :rules="rules" ref="formRef">
        <el-form-item label="反馈问题" prop="feedbackText">
          <el-input v-model="form.feedbackText" type="textarea" rows="5" maxlength="5000" show-word-limit placeholder="请输入要反馈的问题">
          </el-input>
        </el-form-item>
      </el-form>
      <div slot="footer">
        <el-button size="small" @click="feedbackDialogVisible = false">取消</el-button>
        <el-button size="small" type="primary" @click="saveFeedback">确定</el-button>
      </div>
    </el-dialog>

    <el-dialog title="新闻报道" :close-on-click-modal="false" :visible.sync="reportDialogVisible" custom-class="delegate-info-dialog-class" :append-to-body="true" :destroy-on-close="true">
      <div class="report_container">
        <div class="report_title">{{ reportTitle }}</div>
        <div class="report_content" v-html="reportContent"></div>
      </div>
    </el-dialog>
  </div>
</template>

<script>
import { queryDelegateInfo, getDelegateBaseInfo, getAll, exportBase, exportAll, getDetaill, questionBack } from "../../api/dbxx.js";
import { mapState, mapGetters } from 'vuex'
import Time from '../../components/time.js'
export default {
  name: 'delegateInfo',
  data() {
    return {
      keyword: '',
      selectedGroup: '',
      currentId: 1,
      activeType: 'all',
      delegateList: [],
      typeClass: {
        "议案": 'bill',
        "建议": 'advice',
        "履职情况": 'duty',
        "新闻报道": 'report',
        "法律草案提出意见": 'opinion',
      },
      timeline: [],
      exportDialogVisible: false,
      exportMode: '1',
      feedbackDialogVisible: false,
      form: {
        feedbackText: ''
      },
      rules: {
        feedbackText: [
          { required: true, message: "请输入反馈建议", trigger: "blur" },
          { max: 5000, message: "反馈建议的最大长度限制为 5000 个字符，请您调整后再进行提交操作", trigger: "blur" }
        ]
      },
      aiTags: [],
      selfTags: [],
      profile: '',
      reportTitle: '',
      reportContent: '',
      reportDialogVisible: false,
      exportDbInfoLoading: false,
      exportLzInfoLoading: false,
      manageDepts: null
    }
  },
  computed: {
    ...mapState('dict', {
      cbdwList: 'allCbdw',
      delegationList: 'allDelegations'
    }),
    baseInfoLeft() {
      const info = this.delegateList.find(f => f.id === this.currentId)
      return [
        { label: '姓名', value: (info && info.dbName) ? info.dbName : '--' },
        { label: '性别', value: (info && info.sex) ? info.sex : '--' },
        { label: '民族', value: (info && info.nation) ? info.nation : '--' },
        { label: '出生年月', value: (info && info.birthday) ? Time.getLastDate(info.birthday) : '--' }
      ]
    },
    baseInfoRight() {
      const info = this.delegateList.find(f => f.id === this.currentId)
      return [
        { label: '党派', value: (info && info.dp) ? info.dp : '--' },
        { label: '代表团', value: (info && info.dbtName) ? info.dbtName : '--' },
        { label: '选举单位', value: (info && info.xjdw) ? info.xjdw : '--' },
        { label: '学历', value: (info && info.education) ? info.education : '--' }
      ]
    },
    xrzw() {
      const info = this.delegateList.find(f => f.id === this.currentId)
      return (info && info.xrzw) ? info.xrzw : '--' 
    },
    allItems() {
      return this.timeline.reduce((list, group) => list.concat(group.items), [])
    },
    typeCountMap() {
      const map = { 议案: 0, 建议: 0, 履职情况: 0, 新闻报道: 0, 法律草案提出意见: 0 }
      this.allItems.forEach(item => {
        if (map[item.itemType] !== undefined) map[item.itemType] += 1
      })
      return map
    },
    tabs() {
      return [
        { label: '全部', value: 'all', count: this.allItems.length },
        { label: '议案', value: '议案', count: this.typeCountMap['议案'] },
        { label: '建议', value: '建议', count: this.typeCountMap['建议'] },
        { label: '履职情况', value: '履职情况', count: this.typeCountMap['履职情况'] },
        { label: '新闻报道', value: '新闻报道', count: this.typeCountMap['新闻报道'] },
        { label: '法律草案提出意见', value: '法律草案提出意见', count: this.typeCountMap['法律草案提出意见'] }
      ]
    },
    stats() {
      return [
        { label: '建议', value: this.typeCountMap['建议'], color: '#e40001' },
        { label: '议案', value: this.typeCountMap['议案'], color: '#e40001' },
        { label: '履职情况', value: this.typeCountMap['履职情况'], color: '#e40001' },
        { label: '新闻报道', value: this.typeCountMap['新闻报道'], color: '#e40001' },
        { label: '法律草案提出意见', value: this.typeCountMap['法律草案提出意见'], color: '#e40001' }
      ]
    },
    groupOptions() {
//       this.manageDepts = [
//       {
//     "manageDbtId": "8a8d8f1181fa6d9401820f2e85ac03af",
//     "manageDbtName": "北京市",
//     "manageDbtCode": "140001",
//     "managePubDbtId": "8a8d8f1181fa6d9401820f2e853903ae"
// }
//       ]
      if (this.manageDepts && this.manageDepts.length) {
        const list = []
        this.manageDepts.forEach(f => {
          const item = this.delegationList.find(delegate => delegate.id === f.managePubDbtId)
          if (item) {
            list.push(item)
          }
        })
        console.log(this.delegationList, list, this.manageDepts)
        this.selectedGroup = list.length ? list[0].id : ''
        return list
      }
      return this.delegationList
    },
    filteredTimeline() {
      const groups = this.timeline.map(group => ({
        year: group.year,
        items:
          this.activeType === 'all' ? group.items : group.items.filter(item => item.itemType === this.activeType)
      }))
      return groups.filter(group => group.items.length > 0)
    }
  },
  created() {
    const name = this.$route.query.name
    if (!name) return
    this.keyword = name
  },
  mounted() {
    this.$store.dispatch('dict/fetchAll')
    const userInfo = JSON.parse(localStorage.getItem('userInfo'))
    this.manageDepts = userInfo.manageDepts ? userInfo.manageDepts : null
    this.searchDelegate()

    console.log('jh_ch', window.parent.npc.LocalSetting.param.jh, window.parent.npc.LocalSetting.param.ch)
  },
  methods: {
    sendToHost(type, data) {
      if (window.parent === window) return
      window.parent.postMessage(JSON.parse(JSON.stringify({ channel: 'delegateHome', type: type, data: data })), "*")
    },
    // 打开问题反馈弹框
    openFeedback() {
      this.feedbackDialogVisible = true
      this.form.feedbackText = ''
    },
    // 保存AI推荐画像问题反馈
    saveFeedback() {
      this.$refs.formRef.validate(v => {
        if (v) {
          const userInfo = JSON.parse(localStorage.getItem('userInfo'))
          const data = {
            ...userInfo,
            content: this.form.feedbackText,
            type: '2'
          }
          questionBack(data).then(res => {
            this.$message.success('问题反馈成功！')
            this.feedbackDialogVisible = false
          }).catch(err => {
            console.log(err)
          })
        }
      })
    },
    // 导出代表信息
    exportDelegateInfo() {
      let that = this
      this.exportDbInfoLoading = true
      const currentDb = this.delegateList.find(f => f.id === this.currentId)
      if (!currentDb) return
      const jh = window.parent.npc.LocalSetting.param.jh || '14'
      const data = {
        bm: currentDb.bm,
        jh: jh,
        gzwt: this.aiTags.join(',') + (this.selfTags.length ? ',' + this.selfTags.join(',') : ''),
        dbhx: this.profile,
        jyCount: currentDb.jyCount,
        yaCount: currentDb.yaCount,
        workCount: currentDb.workCount,
        articleCount: currentDb.articlesCount,
        zqyjCount: currentDb.zqyjCount
      }
      exportBase(data).then(res => {
        that.exportDbInfoLoading = false
        const url = window.URL.createObjectURL(res);
        const link = document.createElement('a');
        link.href = url;
        link.download = '个人信息.xlsx';
        document.body.appendChild(link);
        link.click();
        // 清理资源，避免内存泄漏
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        that.$message.success('已导出代表信息')
      }).catch(err => {
        that.exportDbInfoLoading = false
        console.log(err)
      })
    },
    // 打开导出履职信息弹框
    openExport() {
      this.exportMode = '1'
      this.exportDialogVisible = true
    },
    // 履职信息导出
    exportDutyInfo() {
      let that = this
      const currentDb = this.delegateList.find(f => f.id === this.currentId)
      if (!currentDb) return
      this.exportLzInfoLoading = true
      const jh = window.parent.npc.LocalSetting.param.jh || '14'
      const ch = window.parent.npc.LocalSetting.param.ch || '4'
      const data = {
        jcId: jh + '-' + ch,
        dbId: currentDb.id,
        dbtName: currentDb.dbtName,
        dbName: currentDb.dbName,
        bm: currentDb.bm,
        userId: currentDb.userId,
        type: this.exportMode
      }
      exportAll(data).then(res => {
        this.exportDialogVisible = false
        this.exportLzInfoLoading = false
        const url = window.URL.createObjectURL(res);
        const link = document.createElement('a');
        link.href = url;
        link.download = '履职信息.xlsx';
        document.body.appendChild(link);
        link.click();
        // 清理资源，避免内存泄漏
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        that.$message.success('已导出代表履职信息')
      }).catch(err => {
        this.exportLzInfoLoading = false
        console.log(err)
      })
    },
    // 代表查询
    searchDelegate() {
      const jh = window.parent.npc.LocalSetting.param.jh || '14'
      const ch = window.parent.npc.LocalSetting.param.ch || '4'
      const queryParams = {
        jcId: jh + '-' + ch,
        dbtId: this.selectedGroup,
        dbName: this.keyword
      }
      queryDelegateInfo(queryParams).then(res => {
        if (res.data && res.data.length) {
          this.delegateList = res.data.map(m => {
            m.color = this.getRandomColor()
            return m
          })
          this.getDbInfo(this.delegateList[0])
        }
      })
    },
    getDbInfo(item) {
      this.getAllInfo(item)
      this.getDbDetail(item)
    },
    getAllInfo(item) {
      this.currentId = item.id
      const jh = window.parent.npc.LocalSetting.param.jh || '14'
      const ch = window.parent.npc.LocalSetting.param.ch || '4'
      const queryParams = {
        jcId: jh + '-' + ch,
        dbId: item.id,
        dbtName: item.dbtName,
        dbName: item.dbName,
        userId: item.userId,
        bm: item.bm
      }
      getAll(queryParams).then(res => {
        if (res.data && res.data.length) {
          this.timeline = this.formatTimeline(res.data)
        } else {
          this.timeline = []
        }
      })
    },
    getDbDetail(item) {
      const jh = window.parent.npc.LocalSetting.param.jh || '14'
      const data = {
        bm: item.bm,
        jh: jh
      }
      getDetaill(data).then(res => {
        if (res.result === 0) {
          this.aiTags = res.data.ai_focus || []
          this.selfTags = res.data.custom_focus || []
          this.profile = res.data.portrait || ''
        } else {
          console.log(res)
        }
      })
    },
    getRandomColor: function () {
      var r = Math.floor(Math.random() * 256);
      var g = Math.floor(Math.random() * 256);
      var b = Math.floor(Math.random() * 256);
      // var color = `rgb(${r}, ${g}, ${b})`
      var color = 'rgb(' + r + ',' + g + ',' + b + ')'
      return color
    },
    
    formatTimeline(list) {
      const parseDate = value => {
        if (!value) return null
        const text = String(value).trim()
        if (/^\d{10}$|^\d{13}$/.test(text)) {
          const date = new Date(text.length === 10 ? Number(text) * 1000 : Number(text))
          if (isNaN(date.getTime())) return null
          return {
            year: String(date.getFullYear()),
            month: date.getMonth() + 1,
            day: date.getDate()
          }
        }
        const matched = text.match(/(\d{4})\D*(\d{1,2})?\D*(\d{1,2})?/)
        if (!matched) return null
        return {
          year: matched[1],
          month: matched[2] ? Number(matched[2]) : 0,
          day: matched[3] ? Number(matched[3]) : 0
        }
      }
      const groupMap = {};
      (list || []).forEach(raw => {
        const parsed = parseDate(raw.date || raw.time || raw.publishDate)
        const year = (parsed && parsed.year) || raw.year || '未知'
        let date = ''
        if (parsed && parsed.month) {
          date = parsed.day ? `${parsed.month}/${parsed.day < 10 ? '0' + parsed.day : parsed.day}` : `${parsed.month}`
        }
        if (!groupMap[year]) groupMap[year] = []
        groupMap[year].push({
          timeKey: parsed ? parsed.month * 100 + parsed.day : 9999,
          item: {
            ...raw,
            itemType: raw.type == "1" ? "建议" : raw.type == "2" ? "议案" : raw.type == "3" ? "履职情况" : raw.type == "4" ? "新闻报道" : "法律草案提出意见",
            date,
            title: raw.title || raw.content || ''
          }
        })
      })
      return Object.keys(groupMap)
        .sort((a, b) => (Number(b) || 0) - (Number(a) || 0))
        .map(year => ({
          year,
          items: groupMap[year]
            .sort((a, b) => b.timeKey - a.timeKey)
            .map(entry => entry.item)
        }))
    },

    timelineItemClick(item) {
      console.log('=========timelineItemClick===========', item)
      if (item.itemType === '新闻报道') {
        this.reportTitle = item.title;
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
        this.reportContent = html.body.innerHTML
        this.reportDialogVisible = true

        return
      }
      this.sendToHost(item.itemType, item)
    },
    toAIRetrieval() {
      this.$router.push({ name: 'aiRetrieval', query: { } })
    }

  }
}
</script>

<style lang="scss" scoped>
.delegate-page {
  display: flex;
  align-items: stretch;
  box-sizing: border-box;
  width: 100%;
  height: 100vh;
  padding: 12px;
  overflow: hidden;
  background: #f2f4f7 !important;
  font-family: 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif;
  color: #303133;
}

.panel {
  display: flex;
  flex-direction: column;
  box-sizing: border-box;
  min-height: 0;
  background: unset;
  padding: unset;
  // background: #fff;
  // border: 1px solid #ebeef2;
  // border-radius: 8px;
  // box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
}

.col-left {
  flex: 0 0 310px;
  width: 310px;
  margin-right: 12px;
  // padding: 14px;
  // background-color: #fbfcfe;
  .search_list {
    margin-top: 15px;
    padding: 14px;
    box-sizing: border-box;
    background-color: #fbfcfe;
    border: 1px solid #ebeef2;
    border-radius: 8px;
    box-shadow: 0 2px 8px rgba(0, 0, 0, 0.04);
    height: calc(100% - 74px);
    display: flex;
    flex-direction: column;
  }
}

.col-middle {
  flex: 0 0 400px;
  width: 400px;
  margin-right: 12px;
  background: #f2f4f7;
  border: none;
  box-shadow: none;
  overflow-y: auto;
}

.col-right {
  flex: 1;
  min-width: 0;
  padding: 12px 14px;
  background: #FFFFFF;
}

.contact-list,
.col-middle,
.timeline-scroll {
  &::-webkit-scrollbar {
    width: 5px;
  }

  &::-webkit-scrollbar-thumb {
    background: #dcdfe6;
    border-radius: 3px;
  }

  &::-webkit-scrollbar-track {
    background: transparent;
  }
}

.brand-bar {
  align-self: flex-start;
  // padding: 5px 18px;
  background: #2f7ef7;
  border-radius: 6px;
  font-size: 14px;
  font-weight: 600;
  color: #fff;
  height: 60px;
  line-height: 60px;
  width: 100%;
  text-align: center;
  cursor: pointer;
}

.left-title {
  margin-top: 12px;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.4;
}

.left-desc {
  margin: 8px 0 12px;
  font-size: 12px;
  line-height: 1.6;
  color: #909399;
}

.search-row {
  display: flex;
  align-items: center;
  margin-bottom: 10px;

  ::v-deep .el-input {
    flex: 1;
  }

  ::v-deep .el-input__inner {
    height: 30px;
    line-height: 30px;
    font-size: 12px;
    border-radius: 4px;
    padding-right: 12px;
  }

  .group-select {
    width: 110px;
    height: 30px;
    margin-left: 6px;
    padding: 0;
    border-radius: 4px;
    font-size: 14px;
    background-color: #e40001;
    border-color: #e40001;
  }

  .search-btn {
    width: 58px;
    height: 30px;
    margin-left: 8px;
    padding: 0;
    border-radius: 4px;
    font-size: 12px;
    background: #e40001;
    border-color: #e40001;
  }
}

.contact-list {
  flex: 1;
  min-height: 0;
  margin: 0 -6px;
  padding: 0 6px;
  overflow-y: auto;
}

.contact-item {
  position: relative;
  display: flex;
  align-items: center;
  padding: 9px 8px;
  border-radius: 6px;
  cursor: pointer;
  transition: background 0.2s;

  & + .contact-item {
    margin-top: 2px;
  }

  &:hover {
    background: #f7f8fa;
  }

  &.active {
    background: #f7ecec;

    // &::before {
    //   content: '';
    //   position: absolute;
    //   top: 8px;
    //   bottom: 8px;
    //   left: 0;
    //   width: 3px;
    //   background: #e40001;
    //   border-radius: 2px;
    // }

    // .contact-count {
    //   color: #e40001;
    // }
  }
}

.avatar {
  display: flex;
  flex: 0 0 34px;
  align-items: center;
  justify-content: center;
  width: 34px;
  height: 34px;
  border-radius: 50%;
  font-size: 14px;
  color: #fff;
}

.contact-info {
  flex: 1;
  min-width: 0;
  margin-left: 9px;
}

.contact-name-row {
  display: flex;
  align-items: center;
}

.contact-name {
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.delegate-tag {
  flex: 0 0 auto;
  margin-left: 6px;
  padding: 0 5px;
  height: 16px;
  line-height: 16px;
  font-size: 11px;
  color: #606266;
  background: #f2f3f5;
  border-radius: 2px;
  white-space: nowrap;
}

.contact-title {
  margin-top: 4px;
  overflow: hidden;
  font-size: 12px;
  color: #909399;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.contact-count {
  flex: 0 0 auto;
  margin-left: 6px;
  font-size: 11px;
  white-space: nowrap;
  padding: 0 5px;
  height: 16px;
  line-height: 16px;
  color: #606266;
  background: #f2f3f5;
  border-radius: 2px;
}

.empty-tip {
  padding: 24px 0;
  font-size: 12px;
  color: #a8abb2;
  text-align: center;
}

.card {
  flex: 0 0 auto;
  padding: 12px 14px;
  background: #fff;
  border-left: 3px solid #e40001;
  border-radius: 6px;

  & + .card {
    margin-top: 12px;
  }
}

.card-title {
  margin-bottom: 10px;
  padding-bottom: 9px;
  border-bottom: 1px solid #f0f1f3;
  font-size: 16px;
  font-weight: 700;
  line-height: 1.4;

  &.with-action {
    display: flex;
    align-items: center;
    justify-content: space-between;
    margin-bottom: 0;
  }
}

.feedback-btn {
  padding: 3px 12px;
  background: #e40001;
  border-radius: 12px;
  font-size: 12px;
  font-weight: 400;
  color: #fff;
  white-space: nowrap;
  cursor: pointer;
}

.info-grid {
  display: flex;
}

.info-col {
  flex: 1 1 0;
  & + .info-col {
    margin-left: 14px;
  }
}

.info-row {
  display: flex;
  font-size: 14px;
  line-height: 2;
}

.info-label {
  flex: 0 0 auto;
  width: 66px;
  padding-right: 4px;
  color: #909399;
  white-space: nowrap;
}

.info-row-full {
  .info-label {
    width: auto;
    padding-right: 12px;
  }

  .info-value {
    white-space: normal;
  }
}

.info-value {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: #303133;
  white-space: nowrap;
  text-overflow: ellipsis;
}

.stat-row {
  display: flex;
  align-items: baseline;
  margin-bottom: 16px;
  flex-wrap: wrap;
}

.stat-item {
  display: flex;
  align-items: baseline;
  margin-right: 20px;

  // & + .stat-item {
  //   margin-left: 20px;
  // }
}

.stat-num {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.2;
}

.stat-label {
  margin-left: 5px;
  font-size: 16px;
  font-weight: 600;
  color: #303133;
}

.tag-group {
  & + .tag-group {
    margin-top: 12px;
  }
}

.tag-label {
  margin-bottom: 8px;
  font-size: 14px;
  font-weight: 600;
  color: #606266;
}

.tags {
  display: flex;
  flex-wrap: wrap;
}

.tag {
  margin: 0 8px 8px 0;
  padding: 5px 7px;
  background: #ecf5ff;
  border-radius: 2px;
  font-size: 14px;
  color: #409eff;
}

.profile-text {
  padding-top: 10px;
  font-size: 14px;
  line-height: 1.95;
  color: #303133;
  text-align: justify;
}

.type-tabs-header {
  // display: flex;
  // justify-content: space-between;
  // align-items: center;
}

.type-tabs {
  display: flex;
  flex-wrap: wrap;
  flex: 1;
  min-width: 0;
  margin-bottom: -4px;
}

.export-btns {
  display: flex;
  align-items: center;
  justify-content: end;
  margin-top: 12px;
  flex: 0 0 auto;
  margin-left: 10px;
}

.export-btn {
  height: 24px;
  margin: 0;
  padding: 0 12px;
  line-height: 22px;
  color: #606266;
  border-color: #dcdfe6;
  border-radius: 12px;
  font-size: 12px;

  & + & {
    margin-left: 8px;
  }

  &:hover,
  &:focus {
    color: #e40001;
    border-color: #e40001;
    background: #fff;
  }
}

.dialog-tip {
  margin-bottom: 14px;
  font-size: 13px;
  color: #606266;
}

.export-mode-group {
  display: flex;
  flex-direction: column;

  ::v-deep .el-radio {
    margin: 0 0 12px;
  }
}

.type-tab {
  display: flex;
  align-items: center;
  margin: 0 5px 4px 0;
  padding: 3px 7px;
  background: #f5f6f8;
  border-radius: 12px;
  font-size: 10px;
  color: #606266;
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.2s;

  .tab-num {
    margin-left: 4px;
    color: #909399;
  }

  &:hover {
    background: #eceef2;
  }

  &.active {
    background: #2f3640;
    color: #fff;

    .tab-num {
      color: #fff;
    }
  }
}

.timeline-scroll {
  flex: 1;
  min-height: 0;
  padding: 6px 6px 6px 0;
  overflow-y: auto;
}

.timeline {
  position: relative;

  &::before {
    content: '';
    position: absolute;
    top: 16px;
    bottom: 16px;
    left: 55px;
    width: 1px;
    background: #ebeef2;
  }
}

.tl-group + .tl-group {
  margin-top: 6px;
}

.tl-group-head {
  display: flex;
  flex-direction: column;
  padding: 6px 0;
}

.tl-year {
  font-size: 22px;
  font-weight: 700;
  line-height: 1.2;
  color: #1f2329;
}

.tl-year-count {
  margin-top: 2px;
  font-size: 12px;
  color: #909399;
}

.tl-item {
  display: flex;
  align-items: flex-start;
  padding: 9px 6px 9px 0;
  border-radius: 4px;
  transition: background 0.2s;

  &:hover {
    background: #fafafa;
  }
}

.tl-date {
  flex: 0 0 46px;
  width: 46px;
  padding-top: 4px;
  font-size: 12px;
  color: #909399;
}

.tl-axis {
  position: relative;
  display: flex;
  flex: 0 0 20px;
  justify-content: center;
  width: 20px;
  padding-top: 6px;
}

.tl-dot {
  position: relative;
  z-index: 1;
  width: 8px;
  height: 8px;
  background: #e40001;
  border-radius: 50%;
  box-shadow: 0 0 0 3px rgba(228, 0, 1, 0.1);
}

.tl-content {
  flex: 1;
  min-width: 0;
  padding-left: 2px;
  font-size: 14px;
  line-height: 1.6;
  color: #303133;
}

.tl-type {
  margin-right: 10px;
  font-size: 12px;
  font-weight: 600;
  padding: 5px 10px;
  border-radius: 3px;
}

.tl-type.bill {
  background-color: #fdf6ec;
  border-color: #faecd8;
  color: #e6a23c;
}

.tl-type.advice {
  background-color: #ecf5ff;
  border-color: #d9ecff;
  color: #409eff;
}

.tl-type.duty {
  background-color: #f0f9eb;
  border-color: #e1f3d8;
  color: #67c23a;
}

.tl-type.report {
  background-color: #fef0f0;
  border-color: #fde2e2;
  color: #f56c6c;
}

.tl-type.opinion {
  background-color: #f4f4f5;
  border-color: #e9e9eb;
  color: #909399;
}
.tl-title {
  // display: -webkit-box;
  overflow: hidden;
  -webkit-line-clamp: 2;
  -webkit-box-orient: vertical;
  font-weight: 600;
  cursor: pointer;
}
.tl-opinion {
  padding-left: 145px;
  font-size: 12px;
}
</style>
<style>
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
</style>
