<template>
  <el-dialog
    title="基本信息"
    :visible="visible"
    width="560px"
    append-to-body
    :close-on-click-modal="false"
    custom-class="myspace-bseinfo-dialog"
    @update:visible="val => $emit('update:visible', val)"
  >
    <div class="info-grid">
      <div class="info-col">
        <div v-for="row in leftRows" :key="row.label" class="info-row">
          <span class="info-label">{{ row.label }}</span>
          <span class="info-value">{{ row.value }}</span>
        </div>
      </div>
      <div class="info-col">
        <div v-for="row in rightRows" :key="row.label" class="info-row">
          <span class="info-label">{{ row.label }}</span>
          <span class="info-value">{{ row.value }}</span>
        </div>
      </div>
    </div>
    <div class="info-row info-row-full">
      <span class="info-label">现（原）任职务</span>
      <span class="info-value">{{ baseInfo.xrzw }}</span>
    </div>
    <span slot="footer">
      <el-button size="small" @click="$emit('update:visible', false)">关闭</el-button>
    </span>
  </el-dialog>
</template>

<script>
import Time from '../../../components/time.js'
export default {
  name: 'delegateBaseInfoDialog',
  props: {
    visible: {
      type: Boolean,
      default: false
    },
    baseInfo: {
      type: Object,
      default: () => ({})
    }
  },
  computed: {
    leftRows() {
      const info = this.baseInfo
      return [
        { label: '姓名', value: info.dbName || '--' },
        { label: '性别', value: info.sex || '--' },
        { label: '民族', value: info.nation || '--' },
        { label: '出生年月', value: info.birthday ? Time.getLastDate(info.birthday) : '--' }
      ]
    },
    rightRows() {
      const info = this.baseInfo
      return [
        { label: '党派', value: info.dp || '--' },
        { label: '代表团', value: info.dbtName || '--' },
        { label: '选举单位', value: info.xjdw || '--' },
        { label: '学历', value: info.education || '--' }
      ]
    }
  }
}
</script>

<style lang="scss" scoped>
.info-grid {
  display: flex;
}

.info-col {
  flex: 1 1 0;

  & + .info-col {
    margin-left: 24px;
  }
}

.info-row {
  display: flex;
  font-size: 13px;
  line-height: 2.2;
}

.info-label {
  flex: 0 0 auto;
  width: 70px;
  padding-right: 6px;
  color: #909399;
  white-space: nowrap;
}

.info-value {
  flex: 1;
  min-width: 0;
  overflow: hidden;
  color: #303133;
  word-break: break-all;
}

.info-row-full {
  margin-top: 4px;
  padding-top: 10px;
  border-top: 1px solid #f0f1f3;

  .info-label {
    width: auto;
    padding-right: 10px;
  }
}
</style>
<style>
.el-dialog__wrapper {
  z-index: 10005 !important;
}
.myspace-bseinfo-dialog .el-icon-close:before {
  top: 0;
  right: 0;
  color: #303133 !important;
}
</style>
