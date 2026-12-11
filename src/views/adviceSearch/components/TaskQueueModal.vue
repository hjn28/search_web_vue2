<template>
  <div>
    <div class="task-queue-mask" :class="{ show: visible }" @click="handleClose"></div>
    <div class="task-queue-modal" :class="{ show: visible }">
      <div class="task-queue-header">
        <div class="task-queue-header-left">
          <div class="task-queue-title">任务队列&nbsp;&nbsp;
            <button class="btn btn-outline btn-sm" :disabled="refreshing || !!exportingTaskId" @click="$emit('refresh')">
              {{ refreshing ? '刷新中...' : '刷新' }}
            </button>
          </div>
        </div>
        <span class="task-queue-close" @click="handleClose">×</span>
      </div>
      <div
        class="task-queue-body"
        v-loading="detailLoading || !!exportingTaskId"
        :element-loading-text="exportingTaskId ? '正在导出，请稍候...' : '正在加载任务详情...'"
        element-loading-background="rgba(255, 255, 255, 0.82)"
      >
        <table class="task-queue-table">
          <thead>
            <tr>
              <th>序号</th>
              <th>分类体系</th>
              <th>类型</th>
              <th>创建时间</th>
              <th>结束时间</th>
              <th>状态</th>
              <th>操作</th>
            </tr>
          </thead>
          <tbody>
            <tr v-if="!items.length">
              <td colspan="7" class="task-queue-empty">暂无任务</td>
            </tr>
            <tr v-for="(item, index) in items" :key="item.id">
              <td>{{ index + 1 }}</td>
              <td class="task-name-cell">
                <span class="task-name-text" :title="taskWordDisplay(item)">{{ taskWordDisplay(item) }}</span>
              </td>
              <td class="task-type-cell">
                <el-tag size="mini" class="task-tag task-tag--type" :class="taskTypeTagClass(item)">{{ taskTypeText(item) }}</el-tag>
              </td>
              <td>{{ item.time }}</td>
              <td>{{ item.endTime || item.qdNeedObj.time }}</td>
              <td>
                <el-tag v-show="item.status === '0'" size="mini" class="task-tag task-tag--status-running">处理中</el-tag>
                <el-tag v-show="item.status === '1'" size="mini" class="task-tag task-tag--status-done">完成</el-tag>
                <el-tag v-show="item.status === '2'" size="mini" class="task-tag task-tag--status-failed">失败</el-tag>
              </td>
              <td class="task-action-cell">
                <ActionButton
                  :disabled="item.status === '0' || isDeleting(item.id)"
                  @click="handleDelete(item.id)"
                >删除</ActionButton>
                <ActionButton
                  :disabled="detailLoading || !!exportingTaskId || item.status === '0' || item.status === '2'"
                  @click="handleView(item)"
                >查看</ActionButton>
                <ActionButton
                  :disabled="detailLoading || !!exportingTaskId || item.status === '0' || item.status === '2'"
                  @click="handleExport(item)"
                >导出</ActionButton>
              </td>
            </tr>
          </tbody>
        </table>
      </div>
    </div>
  </div>
</template>

<script>
import ActionButton from '@/components/ActionButton.vue'

export default {
  name: 'TaskQueueModal',
  components: { ActionButton },
  props: {
    visible: { type: Boolean, default: false },
    items: { type: Array, default: () => [] },
    refreshing: { type: Boolean, default: false },
    deletingTaskIds: { type: Array, default: () => [] },
    detailLoading: { type: Boolean, default: false },
    exportingTaskId: { type: String, default: '' }
  },
  emits: ['close', 'refresh', 'delete-task', 'view-detail', 'export-task'],
  methods: {
    taskWordText(item) {
      if (!item) return ''
      const words = item.qdNeedObj && item.qdNeedObj.words
      if (Array.isArray(words)) return words.join('、')
      return String(words || '')
    },
    taskWordDisplay(item) {
      const qdNeedObj = item && item.qdNeedObj
      if (String(qdNeedObj && qdNeedObj.type) === '4') {
        return [qdNeedObj.session, qdNeedObj.date].filter(Boolean).join(' ')
      }
      const zhaiyaoType = qdNeedObj ? String(qdNeedObj.zhaiyao_type || '') : ''
      if (zhaiyaoType === 'sww' || zhaiyaoType === 'yfp') return '十五五'
      return this.taskWordText(item)
    },
    taskTypeText(item) {
      const type = String(item && item.type)
      if (type === '1') return '汇总要点'
      if (type === '4') return '每日建议情况'
      return '分析报告'
    },
    taskTypeTagClass(item) {
      return String(item && item.type) === '1' ? 'task-tag--summary' : 'task-tag--overview'
    },
    isDeleting(id) {
      return this.deletingTaskIds.includes(String(id))
    },
    isExporting(id) {
      return String(id) === String(this.exportingTaskId)
    },
    handleDelete(id) {
      if (this.isDeleting(id)) return
      this.$emit('delete-task', id)
    },
    handleClose() {
      if (this.exportingTaskId) return
      this.$emit('close')
    },
    handleView(item) {
      if (this.detailLoading) return
      const qdNeedObj = item.qdNeedObj || {}
      this.$emit('view-detail', {
        id: item.id,
        type: item.type,
        words: qdNeedObj.words,
        tree: qdNeedObj.tree,
        // 完整 qdNeedObj 透传给生成报告弹窗（判断 zhaiyao_type 是否为 sww）
        qdNeedObj
      })
    },
    handleExport(item) {
      if (this.detailLoading || this.exportingTaskId || item.status === '0' || item.status === '2') return
      this.$emit('export-task', { id: item.id, type: item.type, words: item.qdNeedObj && item.qdNeedObj.words, tree: item.qdNeedObj && item.qdNeedObj.tree })
    }
  }
}
</script>

<style scoped>
.task-queue-table {
  width: 100%;
  border-collapse: collapse;
  font-size: 12px;
}

.task-queue-table th,
.task-queue-table td {
  border: 1px solid var(--border-color);
  padding: 6px 8px;
  text-align: center;
}

.task-queue-table th {
  background: #f6f6f6;
  font-weight: 600;
}

.task-queue-empty {
  text-align: center;
  color: #888;
  padding: 16px 0;
}

.task-queue-header-left { display: flex; align-items: center; }
.task-queue-header-left > * {
  margin-right: 20px;
}
.task-queue-header-left > *:last-child {
  margin-right: 0;
}
.task-name-cell { width: 260px; max-width: 260px; }
.task-name-text { display: inline-block; width: 260px; max-width: 260px; white-space: nowrap; overflow: hidden; text-overflow: ellipsis; vertical-align: middle; }
.task-type-cell { white-space: nowrap; }
.task-queue-body {
  position: relative;
  flex: 1;
  min-height: 0;
  padding: 12px 16px 16px;
  overflow: auto;
}

:deep(.task-tag) {
  border-radius: 12px;
  border: 1px solid transparent;
  font-weight: 500;
}

:deep(.task-tag--type.task-tag--summary) {
  color: #c9190b;
  background-color: #f8e8e6;
  border-color: #e6b7b1;
}

:deep(.task-tag--type.task-tag--overview) {
  color: #8a3f38;
  background-color: #f6efee;
  border-color: #e2cecb;
}

:deep(.task-tag--status-running) {
  color: #9a5d00;
  background-color: #fff6e6;
  border-color: #f3d59f;
}

:deep(.task-tag--status-done) {
  color: #2f6b3b;
  background-color: #eef8f1;
  border-color: #bfdcc8;
}

:deep(.task-tag--status-failed) {
  color: #c9190b;
  background-color: #fdeceb;
  border-color: #f0bbb6;
}
.task-action-cell .btn {
  margin-right: 5px;
}
</style>
