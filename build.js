const fs = require('fs')
const path = require('path')
const { execSync } = require('child_process')
const AdmZip = require('adm-zip')

const rootDir = __dirname
const sourceDir = path.join(rootDir, 'search_web')
const outputZip = path.join(rootDir, 'search_web.zip')

// 0. 清除旧产物
console.log('0. 清除旧产物...')
if (fs.existsSync(outputZip)) {
  fs.rmSync(outputZip, { force: true })
  console.log(`   已删除旧压缩包: ${outputZip}`)
}
if (fs.existsSync(sourceDir)) {
  fs.rmSync(sourceDir, { recursive: true, force: true })
  console.log(`   已删除旧目录: ${sourceDir}`)
}

// 1. 执行 Vue 构建（配置输出到 search_web 目录）
console.log('1. 正在执行 Vue 构建...')
try {
  execSync('npx vue-cli-service build', { stdio: 'inherit', cwd: rootDir, shell: true })
} catch (e) {
  console.error('❌ Vue 构建失败，终止。')
  process.exit(1)
}

// 2. 检查 search_web 目录是否成功生成
if (!fs.existsSync(sourceDir)) {
  console.error(`❌ 构建完成但找不到 search_web 目录: ${sourceDir}`)
  process.exit(1)
}

// 3. 直接压缩 search_web
console.log('2. 正在打包 search_web.zip ...')
const zip = new AdmZip()
zip.addLocalFolder(sourceDir)
zip.writeZip(outputZip)
console.log(`✅ 完成: ${outputZip}`)
