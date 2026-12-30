<template>
  <div class="local-test-page">
    <div class="local-test-header">
      <div class="local-test-title">本地数据渲染测试</div>
      <button type="button" class="btn-text" @click="goBack">返回主页面</button>
    </div>

    <div class="local-test-toolbar">
      <div class="type-group" role="radiogroup" aria-label="数据类型">
        <label class="type-item" :class="{ active: dataType === 'summary' }">
          <input v-model="dataType" type="radio" name="local-test-type" value="summary" />
          汇总要点
        </label>
        <label class="type-item" :class="{ active: dataType === 'report' }">
          <input v-model="dataType" type="radio" name="local-test-type" value="report" />
          分析报告
        </label>
      </div>
      <div class="toolbar-actions">
        <button type="button" class="btn btn-primary" @click="handleRender">去渲染</button>
        <button type="button" class="btn btn-plain" @click="handleClear">清空</button>
      </div>
    </div>

    <div class="local-test-tip">
      粘贴接口返回的原始 JSON（支持直接数组或 1～3 层 data 嵌套），选择数据类型后点击「去渲染」。
    </div>

    <textarea
      v-model="jsonText"
      class="json-textarea"
      spellcheck="false"
      placeholder="请粘贴接口返回的原始 JSON 数据..."
    ></textarea>
  </div>
</template>

<script>
import { extractDataArray, setPendingLocalTestPayload } from './utils/localTestPayload'

export default {
  name: 'LocalDataTest',
  data() {
    return {
      dataType: 'summary',
      jsonText: ''
    }
  },
  methods: {
    notify(message, type = 'warning') {
      if (this.$message) {
        this.$message({ message, type })
        return
      }
      window.alert(message)
    },
    handleClear() {
      this.jsonText = ''
    },
    goBack() {
      this.$router.push('/adviceCluster')
    },
    handleRender() {
      const text = String(this.jsonText || '').replace(/^\uFEFF/, '').trim()
      if (!text) {
        this.notify('请先粘贴接口返回的 JSON 数据', 'warning')
        return
      }

      let parsed
      try {
        parsed = JSON.parse(text)
      } catch (_) {
        this.notify('JSON 格式错误，请检查后重试', 'error')
        return
      }

      const data = extractDataArray(parsed)
      if (!Array.isArray(data) || !data.length) {
        this.notify('未解析到有效数据，请检查数据结构', 'error')
        return
      }

      setPendingLocalTestPayload({ type: this.dataType, data })
      this.$router.push('/adviceCluster')
    }
  }
}
</script>

<style scoped>
.local-test-page {
  height: 100vh;
  padding: 20px 24px;
  box-sizing: border-box;
  background: #f8fafc;
  display: flex;
  flex-direction: column;
}

.local-test-header {
  display: flex;
  align-items: center;
  justify-content: space-between;
  margin-bottom: 14px;
}

.local-test-title {
  color: #1f2d3d;
  font-size: 18px;
  font-weight: 700;
}

.btn-text {
  padding: 0;
  border: none;
  background: transparent;
  color: var(--primary-red, #c9190b);
  font-size: 13px;
  cursor: pointer;
}
.btn-text:hover {
  text-decoration: underline;
}

.local-test-toolbar {
  display: flex;
  align-items: center;
  justify-content: space-between;
  flex-wrap: wrap;
  margin-bottom: 10px;
}

.type-group {
  display: inline-flex;
  align-items: center;
  border: 1px solid #d8dde4;
  border-radius: 4px;
  background: #fff;
  overflow: hidden;
}

.type-item {
  display: inline-flex;
  align-items: center;
  padding: 8px 18px;
  color: #4d4d4d;
  font-size: 13px;
  cursor: pointer;
  user-select: none;
}
.type-item + .type-item {
  border-left: 1px solid #d8dde4;
}
.type-item input {
  margin: 0 6px 0 0;
}
.type-item.active {
  background: #fff4f4;
  color: var(--primary-red, #c9190b);
  font-weight: 600;
}

.toolbar-actions {
  display: flex;
  align-items: center;
}
.toolbar-actions .btn {
  margin-left: 12px;
}

.btn {
  padding: 8px 20px;
  border-radius: 4px;
  font-size: 13px;
  cursor: pointer;
}
.btn-primary {
  border: 1px solid var(--primary-red, #c9190b);
  background: var(--primary-red, #c9190b);
  color: #fff;
}
.btn-primary:hover {
  background: #a81609;
  border-color: #a81609;
}
.btn-plain {
  border: 1px solid #d8dde4;
  background: #fff;
  color: #4d4d4d;
}
.btn-plain:hover {
  border-color: var(--primary-red, #c9190b);
  color: var(--primary-red, #c9190b);
}

.local-test-tip {
  margin-bottom: 10px;
  color: #8a8f99;
  font-size: 12px;
  line-height: 1.6;
}

.json-textarea {
  flex: 1;
  width: 100%;
  min-height: 0;
  padding: 12px;
  box-sizing: border-box;
  border: 1px solid #d9d9d9;
  border-radius: 4px;
  resize: none;
  background: #fff;
  color: #1f2d3d;
  font-size: 13px;
  line-height: 1.6;
  font-family: Consolas, Menlo, Monaco, monospace;
}
.json-textarea:focus {
  outline: none;
  border-color: var(--primary-red, #c9190b);
  box-shadow: 0 0 0 2px rgba(201, 25, 11, 0.1);
}
</style>
