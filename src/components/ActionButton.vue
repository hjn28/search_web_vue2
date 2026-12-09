<template>
  <button
    type="button"
    class="btn btn-outline btn-sm action-btn"
    :disabled="disabled"
    @click="$emit('click', $event)"
  >
    <slot></slot>
  </button>
</template>

<script>
/**
 * ActionButton - 表格操作列通用按钮
 *
 * 统一「详情 / 置顶 / 删除 / 查看 / 导出」等操作按钮的尺寸：
 * 表格（尤其 el-table）的 .cell 默认 line-height 会撑高内部按钮，
 * 这里显式固定高度与行高，保证普通 table 与 el-table 中外观一致。
 */
export default {
  name: 'ActionButton',
  props: {
    disabled: { type: Boolean, default: false }
  },
  emits: ['click']
}
</script>

<style scoped>
.action-btn {
  display: inline-flex;
  align-items: center;
  justify-content: center;
  height: 24px;
  padding: 0 10px;
  box-sizing: border-box;
  font-size: 10px;
  line-height: 1;
  vertical-align: middle;
}
</style>
