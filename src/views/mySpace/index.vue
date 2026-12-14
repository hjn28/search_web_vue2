<template>
  <div class="delegate-home">
    <div class="col-left">
      <div class="card delegate-card">
        <div class="delegate-head">
          <div class="delegate-name-wrap">
            <span class="delegate-name" @click="handleOpenBaseInfo">{{ baseInfo.dbName }}</span>
            <span class="delegate-group">{{ baseInfo.dbtName }}</span>
          </div>
          <el-button class="detail-btn" size="mini" @click="handleViewDetail">查看详情</el-button>
        </div>
        <div class="stat-row">
          <div v-for="item in statList" :key="item.label" class="stat-item">
            <span class="stat-num">{{ item.value }}</span>
            <span class="stat-label">{{ item.label }}</span>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="tag-group">
          <div class="tag-group-head">
            <span class="tag-group-title">代表关注问题（AI推荐）：</span>
            <span class="edit-link" @click="handleEditTags('ai')"><i class="el-icon-edit"></i> 编辑</span>
          </div>
          <div class="tags">
            <span v-for="tag in aiTags" :key="tag" class="tag">{{ tag }}</span>
          </div>
        </div>
        <div class="tag-group">
          <div class="tag-group-head">
            <span class="tag-group-title">代表关注问题（代表自建）：</span>
            <span class="edit-link" @click="handleEditTags('self')"><i class="el-icon-edit"></i> 编辑</span>
          </div>
          <div class="tags">
            <span v-for="tag in selfTags" :key="tag" class="tag">{{ tag }}</span>
          </div>
        </div>
      </div>

      <div class="card">
        <div class="card-head">
          <span class="card-title">代表AI画像</span>
          <span class="feedback-btn" @click="handleFeedback">问题反馈</span>
        </div>
        <div class="profile-text">{{ profile }}</div>
      </div>
    </div>

    <div class="col-right">
      <div class="card notice-panel">
        <div class="filter-tabs">
          <div
            v-for="tab in filterTabs"
            :key="tab.id"
            class="filter-tab"
            :class="{ active: activeTab === tab.id }"
            @click="handleTabChange(tab)"
          >{{ tab.label }}</div>
        </div>

        <div class="notice-list">
          <div
            v-for="item in pagedNotices"
            :key="item.id"
            class="notice-item"
            :style="{ borderLeftColor: getRandomColor() }"
            @click="handleNoticeClick(item)"
          >
            <div class="notice-title">{{ item.title }}</div>
            <div class="notice-meta">
              <span v-if="item.dbtName" class="notice-source">来源：{{ item.dbtName }}</span>
              <span>{{ item.date }}</span>
            </div>
          </div>
          <div v-if="filteredNotices.length === 0" class="empty-tip">暂无相关内容</div>
        </div>

        <el-pagination
          v-if="filteredNotices.length > 0"
          class="notice-pagination"
          background
          small
          layout="total, prev, pager, next"
          :current-page.sync="currentPage"
          :page-size="pageSize"
          :total="filteredNotices.length"
        ></el-pagination>
      </div>

      <div class="card">
        <div class="section-head">
          <div class="myspace-section-title-wrap">
            <span class="section-icon"><i class="el-icon-tickets"></i></span>
            <span class="section-badge">待办提醒</span>
          </div>
          <span class="more-link" @click="handleViewAllTodos">查看全部</span>
        </div>
        <div class="todo-list">
          <div
            v-for="item in todos"
            :key="item.id"
            class="todo-item"
            @click="handleTodoClick(item)"
          >{{ item.name }}</div>
          <div v-if="todos.length === 0" class="empty-tip">暂无待办事项</div>
        </div>
      </div>

      <div class="card">
        <div class="section-head">
          <div class="myspace-section-title-wrap">
            <span class="section-icon"><i class="el-icon-notebook-2"></i></span>
            <span class="myspace-section-title">学习与培训中心</span>
          </div>
          <span class="more-link" @click="handleViewTraining">查看详情</span>
        </div>
        <div class="study-list">
          <div v-if="studyList.length" class="study-total">
            <div class="study-total-header">
              <div class="title">年度学习时长</div>
              <div class="num">48h</div>
            </div>
            <div class="progress-container">
              <div class="progress-bar" :style="'width:' + (48 / 100 * 100) + '%'"></div>
            </div>
          </div>
          <div
            v-for="item in studyList"
            :key="item.id"
            class="study-item"
          >
            <div class="item-icon"></div>
            <div class="item-content">
              <div class="title">{{ item.title }}</div>
              <div class="progress">
                <div class="progress-container">
                  <div class="progress-bar" :style="'width:' + item.percent + '%'"></div>
                </div>
                <div class="progress-text">{{ item.percent + '%' }}</div>
              </div>
              <div class="deadline">{{ item.deadline }}</div>
            </div>
            <div class="item-btn">{{ item.percent > 0 ? '继续学习' : '开始学习' }}</div>
          </div>
          <div v-if="studyList.length === 0" class="empty-tip">暂无学习与培训</div>
        </div>
      </div>
    </div>

    <el-dialog title="问题反馈" :close-on-click-modal="false" :visible.sync="feedbackDialogVisible" custom-class="myspace-dialog" :append-to-body="true" :destroy-on-close="true">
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

    <delegate-base-info-dialog
      :visible.sync="baseInfoDialogVisible"
      :base-info="baseInfo"
    ></delegate-base-info-dialog>
    <delegate-timeline-dialog
      :visible.sync="timelineDialogVisible"
      :timeline="timeline"
      :base-info="baseInfo"
      :tabs="tabs"
      @handleClick="timelineItemClick"
    ></delegate-timeline-dialog>

    <el-dialog
      :visible.sync="tagDialogVisible"
      :title="tagDialogTitle"
      width="520px"
      append-to-body
      custom-class="myspace-dialog"
      :close-on-click-modal="false"
      @closed="handleTagDialogClosed"
    >
      <div class="tag-edit-tip">点击标签右侧 × 可移除，输入内容后回车或点击“新增标签”添加</div>
      <div class="tag-edit-list">
        <el-tag
          v-for="tag in tagEditList"
          :key="tag"
          class="tag-edit-item"
          closable
          @close="handleRemoveTag(tag)"
        >{{ tag }}</el-tag>
        <div v-if="tagEditField != 'ai'">
          <el-input
            v-if="tagInputVisible"
            ref="tagInput"
            v-model="tagInputValue"
            class="tag-edit-input"
            size="small"
            placeholder="请输入关注问题"
            @keyup.enter.native="handleConfirmTag"
            @blur="handleConfirmTag"
          ></el-input>
          <el-button
            v-else
            class="tag-add-btn"
            size="small"
            icon="el-icon-plus"
            @click="handleShowTagInput"
          >新增标签</el-button>
        </div>
      </div>
      <div v-if="tagEditList.length === 0" class="tag-edit-empty">暂无关注问题，请点击“新增标签”添加</div>
      <span slot="footer">
        <el-button size="small" @click="tagDialogVisible = false">取消</el-button>
        <el-button size="small" type="primary" class="tag-confirm-btn" @click="handleSaveTags">确定</el-button>
      </span>
    </el-dialog>
  </div>
</template>

<script>
import delegateBaseInfoDialog from './components/delegateBaseInfoDialog.vue'
import delegateTimelineDialog from './components/delegateTimelineDialog.vue'
import { todoTip, getDelegateBaseInfo, getAll, delAiFocusQuestion, focusQuestion, getDetaill, getNotice } from "../../api/dbxx.js";

const CHANNEL = 'my_space_iframe'

const FILTER_TABS = [
  { id: 'all', label: '全部' },
  { id: '8', label: '我的关注（由系统推送）'},
  { id: '2', label: '我的媒体报道' },
  { id: '6', label: '我的审议发言（大会简报|常委会简报）' },
  { id: '7', label: '与我相关文件（包含代表名称）' },
  { id: '4', label: '我的学习心得' },
  { id: '1', label: '我的发言材料' },
  { id: '3', label: '履职日志相关信息' },
  { id: '5,10', label: '对法律草案提出的意见' }
]

export default {
  name: 'delegateHome',
  components: {
    delegateBaseInfoDialog,
    delegateTimelineDialog
  },
  data() {
    return {
      targetOrigin: '*',
      aiTags: [],
      selfTags: [],
      profile: '',
      filterTabs: FILTER_TABS,
      activeTab: 'all',
      currentPage: 1,
      pageSize: 5,
      notices: [],
      todos: [],
      baseInfo: {},
      timeline: [],
      baseInfoDialogVisible: false,
      timelineDialogVisible: false,
      form: {
        feedbackText: ''
      },
      rules: {
        feedbackText: [
          { required: true, message: "请输入反馈建议", trigger: "blur" },
          { max: 5000, message: "反馈建议的最大长度限制为 5000 个字符，请您调整后再进行提交操作", trigger: "blur" }
        ]
      },
      feedbackDialogVisible: false,
      tagDialogVisible: false,
      tagEditField: 'ai',
      tagEditList: [],
      tagInputVisible: false,
      tagInputValue: '',
      studyList: [
        { id: '1', icon: '', title: '人大代表履职能力提升与专题培训', percent: 60, deadline: '2024-03-15(剩余3天)' },
        { id: '2', icon: '', title: '政策解读与建议撰写实务', percent: 30, deadline: '2024-03-20' },
        { id: '3', icon: '', title: '宪法与人大制度专题讲座', percent: 0, deadline: '2024-04-01' }
      ]
    }
  },
  computed: {
    tagDialogTitle() {
      return this.tagEditField === 'ai' ? '编辑代表关注问题（AI推荐）' : '编辑代表关注问题（代表自建）'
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
    statList() {
      return [
        { label: '建议', value: this.typeCountMap['建议'] || 0 },
        { label: '议案', value: this.typeCountMap['议案'] || 0 },
        { label: '履职情况', value: this.typeCountMap['履职情况'] || 0 },
        { label: '新闻报道', value: this.typeCountMap['新闻报道'] || 0 },
        { label: '法律草案提出意见', value: this.typeCountMap['法律草案提出意见'] || 0 },
      ]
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
    filteredTimeline() {
      const groups = this.timeline.map(group => ({
        year: group.year,
        items:
          this.activeType === 'all' ? group.items : group.items.filter(item => item.itemType === this.activeType)
      }))
      return groups.filter(group => group.items.length > 0)
    },
    filteredNotices() {
      if (this.activeTab === 'all') return this.notices
      return this.notices.filter(item => item.type === this.activeTab)
    },
    pagedNotices() {
      const start = (this.currentPage - 1) * this.pageSize
      return this.filteredNotices.slice(start, start + this.pageSize)
    }
  },
  watch: {
    filteredNotices(val) {
      const maxPage = Math.max(1, Math.ceil(val.length / this.pageSize))
      if (this.currentPage > maxPage) this.currentPage = maxPage
    }
  },
  created() {
    const origin = this.$route.query.targetOrigin
    if (origin) this.targetOrigin = origin
  },
  mounted() {
    window.addEventListener('message', this.onHostMessage)
    const userInfo = JSON.parse(localStorage.getItem('userInfo'))
    const userId = new URLSearchParams(window.location.hash.split('?')[1] || '').get('userid') || userInfo.userId
    const userName = new URLSearchParams(window.location.hash.split('?')[1] || '').get('username') || userInfo.user_name
    const dbtName = new URLSearchParams(window.location.hash.split('?')[1] || '').get('dbtName') || userInfo.dbtName
    const dbtId = new URLSearchParams(window.location.hash.split('?')[1] || '').get('dbtId') || userInfo.dbtId  
    const dbId = new URLSearchParams(window.location.hash.split('?')[1] || '').get('dbId') || userInfo.dbId
    const dbzh = new URLSearchParams(window.location.hash.split('?')[1] || '').get('dbzh') || userInfo.badge_number
    this.getUserInfo(dbzh)
    this.getDbDetail(dbzh)
    this.getAllInfo(dbId, dbtName, userName, dbzh)
    this.getTodoList(dbtId)
    this.getNoticeList(userName, dbId, userId, dbtName, dbzh)
  },
  beforeDestroy() {
    window.removeEventListener('message', this.onHostMessage)
  },
  methods: {
    sendToHost(type, data) {
      if (window.parent === window) return
      window.parent.postMessage(JSON.parse(JSON.stringify({ channel: CHANNEL, type: type, data: data })), this.targetOrigin)
    },
    getSnapshot() {
      return {
        aiTags: this.aiTags,
        selfTags: this.selfTags,
        profile: this.profile,
        activeTab: this.activeTab,
        notices: this.notices,
        todos: this.todos
      }
    },
    applyHostData(data) {
      if (!data || typeof data !== 'object') return
      if (Array.isArray(data.aiTags)) this.aiTags = data.aiTags
      if (Array.isArray(data.selfTags)) this.selfTags = data.selfTags
      if (data.profile) this.profile = data.profile
      if (Array.isArray(data.notices)) this.notices = data.notices
      if (Array.isArray(data.todos)) this.todos = data.todos
      if (data.baseInfo) this.baseInfo = Object.assign({}, this.baseInfo, data.baseInfo)
      if (Array.isArray(data.timeline)) this.timeline = data.timeline
    },
    onHostMessage(event) {
      console.log(event)
      const msg = event.data
      if (!msg || msg.channel !== CHANNEL) return
      if (msg.type === 'init') {
        debugger
        this.applyHostData(msg.data)
        this.sendToHost('ready', this.getSnapshot())
      } else if (msg.type === 'update') {
        this.applyHostData(msg.data)
      } else if (msg.type === 'setTab' && this.filterTabs.indexOf(msg.data) > -1) {
        this.activeTab = msg.data
        this.currentPage = 1
      }
    },
    handleViewDetail() {
      this.timelineDialogVisible = true
    },
    handleOpenBaseInfo() {
      this.baseInfoDialogVisible = true
    },
    handleEditTags(field) {
      this.tagEditField = field
      this.tagEditList = (field === 'ai' ? this.aiTags : this.selfTags).slice()
      this.tagInputVisible = false
      this.tagInputValue = ''
      this.tagDialogVisible = true
    },
    handleRemoveTag(tag) {
      this.tagEditList = this.tagEditList.filter(item => item !== tag)
    },
    handleShowTagInput() {
      this.tagInputVisible = true
      this.tagInputValue = ''
      this.$nextTick(() => {
        if (this.$refs.tagInput) this.$refs.tagInput.focus()
      })
    },
    handleConfirmTag() {
      const value = this.tagInputValue.trim()
      this.tagInputVisible = false
      this.tagInputValue = ''
      if (!value || this.tagEditList.indexOf(value) > -1) return
      this.tagEditList.push(value)
    },
    handleSaveTags() {
      if (this.tagInputVisible) this.handleConfirmTag()
      const tags = this.tagEditList.slice()
      const userInfo = JSON.parse(localStorage.getItem('userInfo'))
      if (this.tagEditField === 'ai') {
        const delTags = this.aiTags.filter(f => !tags.includes(f))
        const data = {
          bm: this.baseInfo.bm,
          jc: userInfo.jh,
          tags: delTags
        }
        delAiFocusQuestion(data).then(res => {
          this.aiTags = tags
          this.$message.success('操作成功！')
          this.tagDialogVisible = false
        }).catch(err => {
          this.$message.error(err);
        })
      } else {
        const data = {
          bm: this.baseInfo.bm,
          jc: userInfo.jh,
          tags: tags,
          operator: this.baseInfo.dbName
        }
        focusQuestion(data).then(res => {
          if (res.result === 0) {
            if (this.tagEditField === 'ai') {
              this.aiTags = tags
            } else {
              this.selfTags = tags
            }
            this.$message.success('操作成功！')
            this.tagDialogVisible = false
          } else {
            this.$message.error(res.message);
          }
        }).catch(err => {
          this.$message.error(err);
        })
      }
    },
    handleTagDialogClosed() {
      this.tagInputVisible = false
      this.tagInputValue = ''
    },
    handleFeedback() {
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
    handleTabChange(tab) {
      if (this.activeTab === tab.id) return
      this.activeTab = tab.id
      this.currentPage = 1
    },
    handleNoticeClick(item) {

    },
    handleTodoClick(item) {
      if (item.type === '1') {
        this.sendToHost('建议', { ...item, title: item.name })
      } else if (item.type === '2') {
        this.sendToHost('议案', { ...item, title: item.name })
      } else {
        this.sendToHost('法律草案提出意见', { ...item, title: item.name })
      }
    },
    handleViewAllTodos() {

    },
    handleViewTraining() {

    },
    handleStudyClick() {},
    // 获取代表信息
    getUserInfo(dbzh) {
      const queryParams = {
        bm: dbzh,
        jh: '14'
      }
      getDelegateBaseInfo(queryParams).then(res => {
        this.baseInfo = res.data || {}
      })
    },
    // 代表画像和ai推荐代表
    getDbDetail(dbzh) {
      const data = {
        bm: dbzh,
        jh: '14'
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
    // 获取全部信息
    getAllInfo(dbId, dbtName, dbName, dbzh) {
      const jh = window.parent?.npc?.LocalSetting?.param?.jh || '14'
      const ch = window.parent?.npc?.LocalSetting?.param?.ch || '14'
      const queryParams = {
        jcId: jh + '-' + ch,
        dbId: dbId,
        dbtName: dbtName,
        dbName: dbName,
        bm: dbzh
      }
      getAll(queryParams).then(res => {
        if (res.data && res.data.length) {
          this.timeline = this.formatTimeline(res.data)
        }
      })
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
            itemType: raw.type == "1" ? "建议" : raw.type == "2" ? "议案" : raw.type == "3" ? "履职情况" : raw.type == "4" ? "新闻报道" : "法律草案提出建议",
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
      this.sendToHost(item.itemType, item)
    },
    // 获取代办提醒
    getTodoList(dbtId) {
      const userInfo = JSON.parse(localStorage.getItem('userInfo'))
      const data = {
        jh: userInfo.jh,
        dbId: dbtId,
        zqType: 1,
        ryType: 1
      }
      todoTip(data).then(res => {
        if (res.result === 0) {
          this.todos = res.data
        } else {
          this.$message.error(res.message)
        }
      }).catch(err => {
        this.$message.error(err)
      })
    },
    uniqueById(arr) {
      const map = new Map();
      arr.forEach(item => map.set(item.id, item))
      return [...map.values()]
    },
    // 获取最上方关注内容
    getNoticeList(userName, dbId, userId, dbtName, dbzh) {
      const jh = window.parent?.npc?.LocalSetting?.param?.jh || '14'
      const data = {
        bm: dbzh,
        jh: jh,
        dbName: userName,
        dbId: dbId,
        userId: userId,
        dbtName: dbtName
      }
      getNotice(data).then(res => {
        if (res.result === 0) {
          this.notices = this.uniqueById(res.data)
        } else {
          this.$message.error(res.message)
        }
      }).catch(err => {
        this.$message.error(err)
      })
    },
    getRandomColor() {
      var r = Math.floor(Math.random() * 256);
      var g = Math.floor(Math.random() * 256);
      var b = Math.floor(Math.random() * 256);
      // var color = `rgb(${r}, ${g}, ${b})`
      var color = 'rgb(' + r + ',' + g + ',' + b + ')'
      return color
    },
  }
}
</script>

<style lang="scss" scoped>
.delegate-home {
  display: flex;
  align-items: stretch;
  box-sizing: border-box;
  width: 100%;
  height: 100vh;
  padding: 14px;
  overflow: hidden;
  background: #f7f8fa;
  font-family: 'PingFang SC', 'Microsoft YaHei', Arial, sans-serif;
  color: #303133;
}

.col-left {
  display: flex;
  flex-direction: column;
  flex: 0 0 340px;
  width: 340px;
  min-height: 0;
  margin-right: 14px;
  overflow-y: auto;
}

.col-right {
  flex: 1;
  min-width: 0;
  min-height: 0;
  overflow-y: auto;
}

.col-left,
.col-right {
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

.card {
  padding: 14px 16px;
  background: #fff;
  border: 1px solid #e3e9f3;
  border-radius: 8px;

  & + .card {
    margin-top: 14px;
  }
}

.delegate-head {
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
}

.delegate-name-wrap {
  display: flex;
  align-items: center;
}

.delegate-name {
  font-size: 22px;
  font-weight: 700;
  line-height: 1.3;
  color: #2f7ef7;
  cursor: pointer;

  &:hover {
    text-decoration: underline;
  }
}

.delegate-group {
  margin-left: 10px;
  padding: 2px 8px;
  background: #eaf2ff;
  border-radius: 3px;
  font-size: 13px;
  font-weight: 600;
  color: #2f7ef7;
  white-space: nowrap;
}

.detail-btn {
  height: 26px;
  padding: 0 14px;
  background: #e40001;
  border-color: #e40001;
  border-radius: 4px;
  font-size: 12px;
  color: #fff;

  &:hover,
  &:focus {
    background: #c50001;
    border-color: #c50001;
    color: #fff;
  }
}

.stat-row {
  display: flex;
  flex-wrap: wrap;
  align-items: baseline;
  margin-top: 14px;
}

.stat-item {
  display: flex;
  align-items: baseline;
  margin-right: 16px;
  // & + .stat-item {
  //   margin-left: 16px;
  // }
}

.stat-num {
  font-size: 20px;
  font-weight: 700;
  line-height: 1.2;
  color: #e40001;
}

.stat-label {
  margin-left: 4px;
  font-size: 14px;
  font-weight: 600;
  color: #303133;
}

.tag-group {
  & + .tag-group {
    margin-top: 4px;
  }
}

.tag-group-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 10px;
}

.tag-group-title {
  font-size: 14px;
  font-weight: 700;
  color: #303133;
}

.edit-link {
  flex: 0 0 auto;
  font-size: 13px;
  color: #2f7ef7;
  cursor: pointer;

  i {
    margin-right: 3px;
  }

  &:hover {
    opacity: 0.8;
  }
}

.tags {
  display: flex;
  flex-wrap: wrap;
}

.tag {
  margin: 0 8px 8px 0;
  padding: 3px 10px;
  background: #f2f3f5;
  border-radius: 3px;
  font-size: 12px;
  color: #606266;
}

.card-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 12px;
}

.card-title {
  font-size: 15px;
  font-weight: 700;
}

.feedback-btn {
  padding: 3px 14px;
  background: #e40001;
  border-radius: 12px;
  font-size: 12px;
  color: #fff;
  cursor: pointer;

  &:hover {
    background: #c50001;
  }
}

.profile-text {
  font-size: 13px;
  line-height: 2;
  color: #303133;
  text-align: justify;
}

.filter-tabs {
  display: flex;
  flex-wrap: wrap;
  margin-bottom: 4px;
}

.filter-tab {
  margin: 0 10px 10px 0;
  padding: 5px 14px;
  background: #f2f4f7;
  border: 1px solid #e8ecf3;
  border-radius: 16px;
  font-size: 12px;
  color: #606266;
  white-space: nowrap;
  cursor: pointer;
  transition: all 0.2s;

  &:hover {
    color: #e40001;
    border-color: #f3b8b8;
  }

  &.active {
    background: #e40001;
    border-color: #e40001;
    font-size: 13px;
    font-weight: 600;
    color: #fff;

    &:hover {
      color: #fff;
    }
  }
}

.notice-panel {
  padding-bottom: 10px;
}

.notice-list {
  margin-bottom: 12px;
}

.notice-pagination {
  display: flex;
  justify-content: flex-end;
  padding-top: 4px;
  align-items: center;

  ::v-deep .el-pagination__total {
    font-size: 12px;
    color: #909399;
  }

  ::v-deep .el-pager li,
  ::v-deep .btn-prev,
  ::v-deep .btn-next {
    min-width: 26px;
    height: 26px;
    line-height: 26px;
    font-size: 12px;
  }
}

.notice-item {
  padding: 12px 20px;
  background: #fceeee;
  border-left: 5px solid #e40001;
  border-radius: 12px;
  cursor: pointer;
  transition: box-shadow 0.2s;

  & + .notice-item {  
    margin-top: 12px;
  }

  &:hover {
    box-shadow: 0 2px 10px rgba(228, 0, 1, 0.12);
  }
}

.notice-title {
  font-size: 16px;
  line-height: 1.6;
  font-weight: 700;
  color: #333333;
}

.notice-meta {
  display: flex;
  align-items: center;
  margin-top: 6px;
  font-size: 12px;
  color: #a8abb2;

  .notice-source {
    margin-right: 14px;
  }
}

.section-head {
  display: flex;
  align-items: center;
  justify-content: space-between;
  padding-bottom: 12px;
  border-bottom: 1px dashed #dfe3ea;
}

.myspace-section-title-wrap {
  display: flex;
  align-items: center;
}

.section-icon {
  display: flex;
  align-items: center;
  justify-content: center;
  width: 24px;
  height: 24px;
  margin-right: 8px;
  background: #fff1f0;
  border-radius: 4px;
  font-size: 14px;
  color: #e40001;
}

.section-badge {
  padding: 3px 12px;
  background: #e40001;
  border-radius: 4px;
  font-size: 14px;
  font-weight: 700;
  color: #fff;
}

.myspace-section-title {
  font-size: 15px;
  font-weight: 700;
  color: #303133;
}

.more-link {
  font-size: 13px;
  color: #2f7ef7;
  cursor: pointer;

  &:hover {
    opacity: 0.8;
  }
}

.todo-list,
.study-list {
  padding-top: 12px;
}

.todo-item {
  padding: 14px 16px;
  border-left: 5px solid #e40001;
  background: #fdf1f0;
  border-radius: 10px;
  font-family: 'SourceHanSansSC-Regular';
  font-size: 18px; 
  color: #333333;
  font-weight: 700;
  line-height: 1.6;
  cursor: pointer;
  transition: box-shadow 0.2s;

  & + .todo-item {
    margin-top: 12px;
  }

  &:hover {
    box-shadow: 0 2px 10px rgba(228, 0, 1, 0.12);
  }
}

.study-total {
  vertical-align: top;
  position: relative;
  border-radius: 12px;
  background-color: rgb(252, 238, 238);
  padding: 20px;
  margin-top: 12px;
  .study-total-header {
    vertical-align: top;
    position: relative;
    display: flex;
    justify-content: space-between;
    .title {
      vertical-align: top;
      position: relative;
      font-family: SourceHanSansSC-Regular;
      font-size: 14px;
      color: rgb(51, 51, 51);
    }
    .num {
      vertical-align: top;
      position: relative;
      font-family: SourceHanSansSC-Regular;
      font-size: 28px;
      color: rgb(196, 31, 58);
      font-weight: bold;
    }
  }
}

.progress-container {
  vertical-align: top;
  position: relative;
  width: 100%;
  background-color: rgb(221, 221, 221);
  border-radius: 10px;
  margin-top: 12px;
  .progress-bar {
    vertical-align: top;
    position: relative;
    height: 10px;
    width: 48%;
    background-color: rgb(196, 31, 58);
    border-radius: 10px;
    transition: width 0.4s ease-in-out 0s;
  }
}

.study-item {
  vertical-align: top;
  position: relative;
  border: none;
  padding: 20px;
  border-radius: 12px;
  display: flex;
  background-color: rgb(252, 238, 238);
  align-items: center;
  gap: 20px;
  margin-top: 12px;
  .item-icon {
    vertical-align: top;
    position: relative;
    border: none;
    width: 60px;
    height: 60px;
    border-radius: 12px;
    background-color: rgb(196, 31, 58);
  }
  .item-content {
    vertical-align: top;
    position: relative;
    border: none;
    flex: 1 1 0%;
    .title {
      vertical-align: top;
      position: relative;
      font-family: SourceHanSansSC-Regular;
      font-size: 14px;
      color: rgb(51, 51, 51);
    }
    .progress {
      vertical-align: top;
      position: relative;
      display: flex;
      gap: 12px;
      margin: 10px 0px;
      align-items: center;
      .progress-text {
        vertical-align: top;
        position: relative;
        font-family: SourceHanSansSC-Regular;
        font-size: 12px;
        color: rgb(196, 31, 58);
      }
    }
    .deadline {
      vertical-align: top;
      position: relative;
      font-family: SourceHanSansSC-Regular;
      font-size: 12px;
      color: rgb(51, 51, 51);
    }
  }
  .item-btn {
    vertical-align: top;
    position: relative;
    display: inline-block;
    width: 100px;
    height: 28px;
    line-height: 28px;
    border: 1px solid rgb(233, 233, 233);
    border-radius: 5px;
    color: rgb(255, 255, 255);
    background-color: rgb(196, 31, 58);
    cursor: pointer;
    text-align: center;
  }
}

.empty-tip {
  padding: 24px 0;
  font-size: 12px;
  color: #a8abb2;
  text-align: center;
}
</style>
<style>
.el-dialog__wrapper {
  z-index: 10005 !important;
}
.myspace-dialog .el-dialog__close.el-icon-close:before {
  top: 0;
  right: 0;
  color: #303133 !important;
}
.myspace-dialog .el-dialog__body {
  padding-top: 0;
  padding-bottom: 0;
}
.myspace-dialog .el-dialog__body .tag-edit-list {
  min-height: 240px;
  max-height: 240px;
  overflow-y: auto;
}
.myspace-dialog .el-dialog__body .el-tag {
  margin-right: 12px;
  margin-bottom: 5px;
}
.myspace-dialog .el-dialog__body .el-tag .el-icon-close:before {
  position: relative;
  color: unset !important;
  font-size: 12px;
  top: unset;
  right: unset;
}
</style>