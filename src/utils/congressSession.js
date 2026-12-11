import { getjc } from '../api/zhaiyao'
import { ensureBzSession } from './session'

let sessionInfoPromise = null

export function getCongressSessionInfo() {
  if (!sessionInfoPromise) {
    sessionInfoPromise = ensureBzSession()
      .then(() => getjc())
      .then(res => {
        const jh = Number(res && res.data && res.data.jh)
        const ch = Number(res && res.data && res.data.ch)
        if (!res || res.result !== 0 || !Number.isInteger(jh) || jh < 13 ||
          !Number.isInteger(ch) || ch < 1 || ch > 5) {
          throw new Error('获取届次信息失败：响应中的jh/ch无效')
        }
        return { jh, ch, session: `${jh}-${ch}` }
      })
      .catch(err => {
        sessionInfoPromise = null
        throw err
      })
  }
  return sessionInfoPromise
}

export function getCongressSessionList() {
  return getCongressSessionInfo().then(({ jh, ch }) => {
    const sessions = []
    for (let sessionJH = jh; sessionJH >= 13; sessionJH -= 1) {
      const lastCH = sessionJH === jh ? ch : 5
      for (let sessionCH = lastCH; sessionCH >= 1; sessionCH -= 1) {
        const value = `${sessionJH}-${sessionCH}`
        sessions.push({ value, label: value })
      }
    }
    return sessions
  })
}

export function getCongressSessionYear(session) {
  const match = String(session || '').match(/^(\d+)-(\d+)$/)
  if (!match) return null
  const jh = Number(match[1])
  const ch = Number(match[2])
  if (!Number.isInteger(jh) || jh < 13 || !Number.isInteger(ch) || ch < 1 || ch > 5) {
    return null
  }
  return 2018 + (jh - 13) * 5 + ch - 1
}

if (typeof window !== 'undefined') {
  window.getCongressSessionInfo = getCongressSessionInfo
  window.getCongressSessionList = getCongressSessionList
  window.getCongressSessionYear = getCongressSessionYear
}
