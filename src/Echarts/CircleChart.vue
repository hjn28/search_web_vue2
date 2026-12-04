<template>
  <div class="circle-chart">
    <div ref="chartRef" class="chart-canvas" :style="{ height: resolvedChartHeight + 'px' }"></div>
  </div>
</template>

<script>
import * as echarts from 'echarts'

/** 与报告其它图表保持一致的配色池 */
const FALLBACK_COLORS = ['#4A86C5', '#C0504D', '#89B34A', '#8064A2', '#4BACC6', '#F79646', '#9BBB59', '#1F77B4']

export default {
  name: 'CircleChart',
  props: {
    chartName: {
      type: String,
      default: ''
    },
    // 0 表示按数据条数自适应高度
    chartHeight: {
      type: Number,
      default: 0
    },
    /** 饼图数据：[{ name, value }] */
    data: {
      type: Array,
      default: function() {
        return []
      }
    },
    valueSuffix: {
      type: String,
      default: '件'
    }
  },
  data() {
    return {
      chartInstance: null
    }
  },
  computed: {
    normalizedData() {
      return (this.data || [])
        .filter(item => item && String(item.name || '').trim())
        .map(item => ({
          name: String(item.name).trim(),
          value: Number(item.value) || 0
        }))
    },
    resolvedChartHeight() {
      if (this.chartHeight) return this.chartHeight
      return this.normalizedData.length > 8 ? 480 : 420
    }
  },
  watch: {
    data: {
      deep: true,
      handler() {
        this.renderChart()
      }
    },
    chartName() {
      this.renderChart()
    },
    resolvedChartHeight() {
      this.$nextTick(this.handleResize)
    }
  },
  mounted() {
    this.initChart()
    window.addEventListener('resize', this.handleResize)
  },
  beforeDestroy() {
    window.removeEventListener('resize', this.handleResize)
    this.disposeChart()
  },
  methods: {
    initChart() {
      if (!this.$refs.chartRef) return
      this.chartInstance = echarts.init(this.$refs.chartRef)
      this.renderChart()
    },
    renderChart() {
      if (!this.chartInstance) return
      this.chartInstance.setOption(this.buildOption(), true)
    },
    buildOption() {
      return {
        color: FALLBACK_COLORS,
        backgroundColor: 'transparent',
        title: this.chartName ? {
          text: this.chartName,
          left: 'center',
          bottom: 0,
          textStyle: { fontSize: 14, color: '#333', fontWeight: 500 }
        } : null,
        tooltip: {
          trigger: 'item',
          formatter: params => `${params.marker}${params.name}<br/>${params.value}${this.valueSuffix}（${params.percent}%）`
        },
        legend: {
          type: 'scroll',
          orient: 'vertical',
          right: 10,
          top: 'middle',
          itemWidth: 10,
          itemHeight: 10,
          itemGap: 10,
          textStyle: { color: '#666', fontSize: 13 }
        },
        series: [{
          type: 'pie',
          radius: ['32%', '58%'],
          center: ['36%', '46%'],
          avoidLabelOverlap: true,
          // itemStyle: { borderColor: '#fff', borderWidth: 2 },
          // 占比过小的扇区不显示标签，避免文字重叠
          label: {
            show: true,
            color: '#555',
            fontSize: 12,
            formatter: params => (params.percent >= 4 ? `${params.percent}%` : '')
          },
          labelLine: { length: 10, length2: 8 },
          emphasis: {
            label: { show: true, fontSize: 13, fontWeight: 'bold' }
          },
          data: this.normalizedData
        }]
      }
    },
    handleResize() {
      if (this.chartInstance) this.chartInstance.resize()
    },
    disposeChart() {
      if (this.chartInstance) {
        this.chartInstance.dispose()
        this.chartInstance = null
      }
    }
  }
}
</script>

<style scoped>
.circle-chart {
  width: 100%;
  padding: 8px 12px;
  /* border: 2px solid #999; */
  box-sizing: border-box;
  background: #fff;
}

.chart-canvas {
  width: 100%;
}
</style>
