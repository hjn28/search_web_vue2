<template>
  <div class="daily-proposals">
    <div v-if="!hasData" class="result-empty">暂无每日建议情况数据</div>
    <div v-else class="daily-proposals-paper">
      <!-- 文档标题：取数据第一项的 name，居中 -->
      <h1 class="dp-title">{{ title }}</h1>

      <!-- 正文：数据第一项的 content（引言），章节从数组第二项开始渲染 -->
      <p v-for="(text, index) in introParagraphs" :key="'intro-' + index" class="dp-paragraph">{{ text }}</p>

      <div v-for="(node, index) in renderNodes" :key="index" class="dp-node">
        <!-- 一级标题（数组第二项起的 name） -->
        <div v-if="node.type === 'heading'" class="dp-heading-l1">{{ node.name }}</div>

        <!-- 子级名称加粗，与正文首段拼接展示 -->
        <p v-else-if="node.type === 'named-paragraph'" class="dp-paragraph dp-named" :style="indentStyle(node.level)">
          <strong class="dp-named-name">{{ node.name }}</strong><template v-if="node.text">{{ node.text }}</template>
        </p>

        <!-- 无正文的子级名称：单独一行加粗 -->
        <p v-else-if="node.type === 'named-title'" class="dp-bold-line" :style="indentStyle(node.level)">
          <strong>{{ node.name }}</strong>
        </p>

        <!-- 普通正文段落 -->
        <p v-else-if="node.type === 'paragraph'" class="dp-paragraph" :style="indentStyle(node.level)">{{ node.text }}</p>

        <!-- count → 表格 -->
        <div v-else-if="node.type === 'count-table'" class="dp-table-wrap" :style="indentStyle(node.level)">
          <table class="dp-count-table" style="table-layout:fixed;width:100%;">
            <thead>
              <tr>
                <th :style="colWidthStyle(node, 0)">序号</th>
                <th v-for="(col, ci) in node.columns" :key="col.key" :style="colWidthStyle(node, ci + 1)">{{ col.label }}</th>
              </tr>
            </thead>
            <tbody>
              <tr v-for="(row, rowIndex) in node.rows" :key="rowIndex">
                <td :style="colWidthStyle(node, 0)">{{ rowIndex + 1 }}</td>
                <td v-for="(col, ci) in node.columns" :key="col.key" :style="colWidthStyle(node, ci + 1)">{{ row[col.key] }}</td>
              </tr>
            </tbody>
          </table>
        </div>

        <!-- otherData → 图表：按 props.type 选择渲染组件 -->
        <div v-else-if="node.type === 'chart'" class="dp-chart-block" :data-export-chart-index="index">
          <component :is="node.component" v-bind="node.props" />
        </div>
      </div>
    </div>
  </div>
</template>

<script>
/**
 * 每日建议情况（建议专报）
 *
 * 数据来源：
 *   ① 任务队列（type=4）查看任务结果时，由父组件通过 data 传入任务返回的数据；
 *   ② 未传入 data 时，使用本地样例 ../data/dailyProposals.json。
 * 渲染规则：
 *   1. 第一项的 name 作为文档标题（居中），其 content 作为正文引言；
 *   2. 从数组第二项开始渲染章节：name → 一级标题，content → 正文段落；
 *   3. children 递归遍历：name 加粗展示，并与 content 首段拼接；
 *   4. count → 表格；otherData → 图表（按 props.type 区分 circle / bar / map）。
 *      已有图表组件直接复用，缺失的类型在 src/Echarts 下新增。
 */
import dailyProposalsData from '../data/dailyProposals.json'
import ReportBuilder from '../../../utils/classes/ReportBuilder'
import BarChartWithTable from '@/Echarts/BarChartWithTable.vue'
import MapChart from '@/Echarts/mapChart.vue'
import CircleChart from '@/Echarts/CircleChart.vue'

const PROPOSAL_LIST = dailyProposalsData && Array.isArray(dailyProposalsData.data)
  ? dailyProposalsData.data
  : []
const DEFAULT_TITLE = '每日建议情况'

export default {
  name: 'DailyProposals',
  components: { BarChartWithTable, MapChart, CircleChart },
  props: {
    /**
     * 任务返回的每日建议情况数据。
     * 为 null/undefined 时使用本地样例；传入后（即使为空数组）以传入数据为准。
     */
    data: { type: [Array, Object], default: null }
  },
  computed: {
    /** 统一数据源：优先使用任务返回的数据，兼容 { data: [...] } 包裹结构 */
    proposalList() {
      const source = this.data
      if (source === null || source === undefined) return PROPOSAL_LIST
      if (Array.isArray(source)) return source
      return Array.isArray(source.data) ? source.data : []
    },
    hasData() {
      return this.proposalList.length > 0
    },
    /** 文档标题：数据第一项的 name */
    title() {
      const first = this.proposalList[0]
      return String((first && first.name) || '').trim() || DEFAULT_TITLE
    },
    /** 正文引言：数据第一项的 content */
    introParagraphs() {
      return this.extractParagraphs(this.proposalList[0] && this.proposalList[0].content)
    },
    /** 章节渲染节点：从数组第二项开始，按层级拍平 */
    renderNodes() {
      return this.buildNodes(this.proposalList.slice(1))
    }
  },
  methods: {
    /**
     * 供父组件导出时读取：标题、引言段落与拍平后的渲染节点。
     * 节点中的 chart 项与模板里的 data-export-chart-index 一一对应。
     */
    getExportData() {
      return {
        title: this.title,
        introParagraphs: this.introParagraphs,
        nodes: this.renderNodes
      }
    },

    /** content → 纯文本段落（兼容字符串与 { keypoints, tally } 结构） */
    extractParagraphs(content) {
      return ReportBuilder.normalizeContent(content)
        .map(item => String(item.text || '').trim() + String(item.tally || '').trim())
        .filter(Boolean)
    },

    /**
     * 把章节树拍平为可顺序渲染的节点列表：
     *   level 1：name 为一级标题，content 为正文段落；
     *   level ≥2：name 加粗，有正文时与首段拼接，其余段落依次展示；
     *   每个节点依次输出 count 表格 / otherData 图表，再递归 children。
     */
    buildNodes(items) {
      const nodes = []
      const walk = (list, level) => {
        ;(Array.isArray(list) ? list : []).forEach(item => {
          if (!item || typeof item !== 'object') return
          const name = String(item.name || '').trim()
          const paragraphs = this.extractParagraphs(item.content)

          if (level === 1) {
            if (name) nodes.push({ type: 'heading', level, name })
            paragraphs.forEach(text => nodes.push({ type: 'paragraph', level, text }))
          } else if (name && paragraphs.length) {
            nodes.push({ type: 'named-paragraph', level, name, text: paragraphs[0] })
            paragraphs.slice(1).forEach(text => nodes.push({ type: 'paragraph', level, text }))
          } else if (name) {
            nodes.push({ type: 'named-title', level, name })
          } else {
            paragraphs.forEach(text => nodes.push({ type: 'paragraph', level, text }))
          }

          const tableNode = ReportBuilder.buildCountTableNode(item.count, level)
          if (tableNode) nodes.push(tableNode)

          this.buildChartNodes(item.otherData, name, level).forEach(chart => nodes.push(chart))

          walk(item.children, level + 1)
        })
      }
      walk(items, 1)
      return nodes
    },

    /** otherData 数组 → 图表节点 */
    buildChartNodes(otherData, fallbackTitle, level) {
      if (!Array.isArray(otherData)) return []
      return otherData
        .map((chart, index) => this.buildChartNode(chart, fallbackTitle, level, index))
        .filter(Boolean)
    },

    /** 单个图表项：按 props.type 选择组件并整理入参 */
    buildChartNode(chart, fallbackTitle, level, index) {
      if (!chart || typeof chart !== 'object') return null
      const props = chart.props && typeof chart.props === 'object' ? chart.props : {}
      const type = String(props.type || '').toLowerCase()
      const chartName = String(chart.chart || '').trim() || `${fallbackTitle || '建议情况'}图表${index + 1}`

      if (type === 'circle') {
        const data = Array.isArray(props.data) ? props.data : []
        if (!data.length) return null
        return { type: 'chart', level, component: 'CircleChart', props: { chartName, data } }
      }

      if (type === 'map') {
        const data = Array.isArray(props.data)
          ? props.data
          : (Array.isArray(props.mapData) ? props.mapData : [])
        if (!data.length) return null
        return { type: 'chart', level, component: 'MapChart', props: { chartName, mapData: data } }
      }

      if (type === 'bar') {
        const barProps = this.normalizeBarChart(chartName, props)
        if (!barProps) return null
        return { type: 'chart', level, component: 'BarChartWithTable', props: barProps }
      }

      return null
    },

    /**
     * bar 兼容两种入参：
     *   ① { years, seriesData } 直接传入；
     *   ② { data: [{ label, num }] } 转为 years + seriesData。
     */
    normalizeBarChart(chartName, props) {
      const years = Array.isArray(props.years) ? props.years : []
      const seriesData = Array.isArray(props.seriesData) ? props.seriesData : []
      if (years.length && seriesData.length) {
        return { chartName, years, seriesData }
      }

      const rows = Array.isArray(props.data) ? props.data : []
      if (!rows.length) return null
      return {
        chartName,
        years: rows.map(row => String((row && (row.label !== undefined ? row.label : row.name)) || '').trim()),
        seriesData: [{
          name: '建议数',
          data: rows.map(row => {
            const value = row && (row.num !== undefined ? row.num : row.value)
            return Number(value) || 0
          })
        }]
      }
    },

    /** 子级缩进：level 2 起逐级增加 24px */
    indentStyle(level) {
      return level > 1 ? { paddingLeft: (level - 1) * 24 + 'px' } : {}
    },

    /** 表格列宽：按 ReportBuilder 给出的权重分配百分比 */
    colWidthStyle(node, colIndex) {
      const weights = Array.isArray(node.colWidthWeights) ? node.colWidthWeights : []
      if (!weights.length) return {}
      const sum = weights.reduce((total, weight) => total + Number(weight || 0), 0)
      if (!sum || !weights[colIndex]) return {}
      return { width: (weights[colIndex] / sum * 100).toFixed(1) + '%' }
    }
  }
}
</script>

<style scoped>
.daily-proposals {
  width: 100%;
  min-height: 100%;
  box-sizing: border-box;
  padding: 20px 24px 48px;
  background: #fff;
}

.daily-proposals-paper {
  max-width: 860px;
  margin: 0 auto;
}

/* 文档标题（参照专报模板：宋体加粗居中） */
.dp-title {
  margin: 8px 0 26px;
  text-align: center;
  font-size: 28px;
  font-weight: 700;
  color: #1f1f1f;
  letter-spacing: 2px;
  font-family: 'SimSun', '宋体', serif;
}

/* 一级标题（参照专报模板：黑体） */
.dp-heading-l1 {
  margin: 22px 0 10px;
  font-size: 18px;
  font-weight: 700;
  color: #1f1f1f;
  line-height: 1.6;
  font-family: 'SimHei', '黑体', 'Microsoft YaHei', sans-serif;
}

/* 正文段落（参照专报模板：仿宋） */
.dp-paragraph {
  margin: 6px 0;
  color: #333;
  font-size: 16px;
  line-height: 1.9;
  text-indent: 2em;
  word-break: break-word;
  font-family: 'FangSong', 'STFangsong', '仿宋', serif;
}

/* 子级名称加粗 + 正文拼接 */
.dp-named {
  text-indent: 0;
}

.dp-named strong {
  color: #1f1f1f;
  font-family: 'KaiTi', 'STKaiti', '楷体', serif;
}

/* 名称与拼接正文之间留出间距 */
.dp-named-name {
  margin-right: 0.5em;
}

/* 仅有名称的子级 */
.dp-bold-line {
  margin: 12px 0 6px;
  color: #1f1f1f;
  font-size: 16px;
  line-height: 1.8;
  font-family: 'FangSong', 'STFangsong', '仿宋', serif;
}

.dp-bold-line strong {
  font-family: 'KaiTi', 'STKaiti', '楷体', serif;
}

/* count 表格 */
.dp-table-wrap {
  margin: 10px 0 16px;
}

.dp-count-table {
  border-collapse: collapse;
  background: #fff;
}

.dp-count-table th,
.dp-count-table td {
  border: 1px solid #e6e8ef;
  padding: 4px 6px;
  font-size: 13px;
  color: #3d4a5d;
  text-align: center;
  word-break: break-word;
}

.dp-count-table thead th {
  background: #f6f8fb;
  color: #2b4a6b;
  font-weight: 600;
}

/* 图表 */
.dp-chart-block {
  margin: 14px 0 20px;
  width: 100%;
}

.dp-chart-block ::v-deep .chart-canvas {
  width: 100% !important;
  max-width: 100%;
}
</style>
