/**
 * 本地数据测试页的数据解包与临时载荷通道
 *
 * 测试页粘贴的是接口返回的原始 JSON，业务数组可能位于 1~3 层（甚至更多层）
 * data 嵌套中，或被 result / list / records / rows / items / tree 等字段包裹。
 * extractDataArray 统一递归解包成业务数组，供汇总要点/分析报告渲染复用。
 */

const WRAPPER_KEYS = ['data', 'result', 'list', 'records', 'rows', 'items', 'tree']
const MAX_UNWRAP_DEPTH = 5

/** 判断对象本身是否像一条业务数据（避免无限向下找包裹字段） */
function isLikelyBusinessObject(node) {
  if (!node || typeof node !== 'object' || Array.isArray(node)) return false
  return (
    Object.prototype.hasOwnProperty.call(node, 'yuyi') ||
    Object.prototype.hasOwnProperty.call(node, 'arr') ||
    Object.prototype.hasOwnProperty.call(node, 'level') ||
    Object.prototype.hasOwnProperty.call(node, 'children') ||
    Object.prototype.hasOwnProperty.call(node, 'name')
  )
}

/** 兼容 [ [ ...业务数组 ] ] 这种多包了一层数组的情况 */
function unwrapNestedArray(node) {
  if (!Array.isArray(node)) return node
  if (node.length === 1 && Array.isArray(node[0])) return unwrapNestedArray(node[0])
  return node
}

/**
 * 从接口原始返回中提取业务数据数组
 * @param {any} raw - 接口原始返回（已 JSON.parse 后的对象/数组）
 * @param {number} depth - 当前递归深度
 * @returns {Array|null} 业务数据数组，无法提取时返回 null
 */
export function extractDataArray(raw, depth = 0) {
  if (Array.isArray(raw)) return unwrapNestedArray(raw)
  if (depth >= MAX_UNWRAP_DEPTH || !raw || typeof raw !== 'object') return null

  for (let i = 0; i < WRAPPER_KEYS.length; i += 1) {
    const key = WRAPPER_KEYS[i]
    if (!Object.prototype.hasOwnProperty.call(raw, key)) continue
    const found = extractDataArray(raw[key], depth + 1)
    if (Array.isArray(found)) return found
  }

  // 兜底：data 里直接是单条业务对象（如单个汇总要点或单个报告树节点）
  if (isLikelyBusinessObject(raw)) return [raw]
  return null
}

/** 待渲染数据（SPA 内页面跳转无需序列化，避免 localStorage 容量限制） */
let pendingPayload = null

/**
 * 保存待渲染数据（测试页点击「去渲染」后调用）
 * @param {{ type: 'summary'|'report', data: Array }} payload
 */
export function setPendingLocalTestPayload(payload) {
  if (!payload || !Array.isArray(payload.data) || !payload.data.length) {
    pendingPayload = null
    return
  }
  pendingPayload = {
    type: payload.type === 'report' ? 'report' : 'summary',
    data: payload.data
  }
}

/**
 * 一次性取出待渲染数据（主页面挂载时消费）
 * @returns {{ type: string, data: Array }|null}
 */
export function consumePendingLocalTestPayload() {
  const payload = pendingPayload
  pendingPayload = null
  return payload
}
