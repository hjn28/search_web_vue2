<template>
  <el-dialog
    title="履职信息"
    :visible="visible"
    width="760px"
    top="6vh"
    append-to-body
    :close-on-click-modal="false"
    custom-class="myspace-timeline-dialog"
    @update:visible="val => $emit('update:visible', val)"
  >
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
        <el-button class="export-btn" size="mini" @click="handleExport">导出</el-button>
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
              <span class="tl-title" @click="clickItem(item)">{{ item.title }}</span>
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

    <el-dialog title="导出PDF" :visible.sync="exportDialogVisible" :close-on-click-modal="false" width="400px" append-to-body>
      <div class="dialog-tip">请选择导出方式</div>
      <el-radio-group v-model="exportMode" class="export-mode-group">
        <el-radio label="1">按时间导出</el-radio>
        <el-radio label="2">按类型导出</el-radio>
      </el-radio-group>
      <span slot="footer">
        <el-button size="small" @click="exportDialogVisible = false">取消</el-button>
        <el-button size="small" type="primary" @click="confirmExport">确定</el-button>
      </span>
    </el-dialog>
  </el-dialog>
</template>

<script>
import { exportAll } from "../../../api/dbxx.js";
export default {
  name: 'delegateTimelineDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    timeline: {
      type: Array,
      default: () => []
    },
    tabs: {
      type: Array,
      default: () => []
    },
    baseInfo: {
      type: Object,
      default: () => {}
    }
  },
  data() {
    return {
      activeType: 'all',
      exportDialogVisible: false,
      exportMode: '1',
      typeClass: {
        "议案": 'bill',
        "建议": 'advice',
        "履职情况": 'duty',
        "新闻报道": 'report',
        "法律草案提出意见": 'opinion',
      },
    }
  },
  computed: {
    filteredTimeline() {
      const groups = this.timeline.map(group => ({
        year: group.year,
        items:
          this.activeType === 'all' ? group.items : group.items.filter(item => item.itemType === this.activeType)
      }))
      return groups.filter(group => group.items.length > 0)
    }
  },
  methods: {
    handleExport() {
      this.exportMode = '1'
      this.exportDialogVisible = true
    },
    confirmExport() {
      let that = this
      const data = {
        jcId: '14-4',
        dbId: this.baseInfo.id,
        dbtName: this.baseInfo.dbtName,
        dbName: this.baseInfo.dbName,
        bm: this.baseInfo.bm,
        userId: this.baseInfo.userId,
        type: this.exportMode
      }
      exportAll(data).then(res => {
        const url = window.URL.createObjectURL(res);
        const link = document.createElement('a');
        link.href = url;
        link.download = '履职信息.xlsx';
        document.body.appendChild(link);
        link.click();
        // 清理资源，避免内存泄漏
        document.body.removeChild(link);
        window.URL.revokeObjectURL(url);
        that.exportDialogVisible = false
        that.$message.success(`已按${this.exportMode === '1' ? '时间' : '类型'}导出PDF`)
      }).catch(err => {
        console.log(err)
      })
    },
    clickItem(item) {
      this.$emit('handleClick', item)
    }
  }
}
</script>

<style lang="scss" scoped>
.type-tabs-header {
  display: flex;
  align-items: center;
  padding-bottom: 12px;
  border-bottom: 1px solid #f0f1f3;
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

.type-tab {
  display: flex;
  align-items: center;
  margin: 0 6px 4px 0;
  padding: 3px 8px;
  background: #f5f6f8;
  border-radius: 12px;
  font-size: 11px;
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
  max-height: 58vh;
  padding: 6px 6px 0 0;
  overflow-y: auto;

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
}

.tl-opinion {
  padding-left: 145px;
  font-size: 12px;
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
.myspace-timeline-dialog .el-icon-close:before {
  top: 0;
  right: 0;
  color: #303133 !important;
}
.myspace-timeline-dialog .el-dialog__header {
  border-bottom: 1px solid #ddd;
}
.myspace-timeline-dialog .el-dialog__body {
  padding: 12px;
}
</style>