#!/usr/bin/env node
/**
 * 文档索引检查脚本
 *
 * 功能:
 * 1. 检查 docs/ 下的所有 .md 文件是否在 README.md 中注册
 * 2. 检查 README.md 中索引的文档路径是否有效
 */

import { readFileSync, readdirSync, statSync, existsSync } from 'fs'
import { join, relative, dirname } from 'path'
import { fileURLToPath } from 'url'

const __filename = fileURLToPath(import.meta.url)
const __dirname = dirname(__filename)

// 颜色输出
const colors = {
  reset: '\x1b[0m',
  red: '\x1b[31m',
  green: '\x1b[32m',
  yellow: '\x1b[33m',
  blue: '\x1b[34m',
  cyan: '\x1b[36m',
}

function log(color, ...args) {
  console.log(color + args.join(' ') + colors.reset)
}

/**
 * 递归获取目录下所有 .md 文件
 */
function getAllMarkdownFiles(dir, baseDir = dir) {
  const files = []
  const items = readdirSync(dir)

  for (const item of items) {
    const fullPath = join(dir, item)
    const stat = statSync(fullPath)

    if (stat.isDirectory()) {
      files.push(...getAllMarkdownFiles(fullPath, baseDir))
    } else if (item.endsWith('.md')) {
      const relativePath = relative(baseDir, fullPath).replace(/\\/g, '/')
      files.push(relativePath)
    }
  }

  return files
}

/**
 * 从 README.md 中提取所有文档链接
 */
function extractLinksFromReadme(readmePath) {
  const content = readFileSync(readmePath, 'utf-8')
  const links = []

  // 匹配 markdown 链接: [text](path)
  const linkRegex = /\[([^\]]+)\]\(([^)]+)\)/g
  let match

  while ((match = linkRegex.exec(content)) !== null) {
    const [, text, path] = match
    // 只处理相对路径的 .md 文件链接
    if (path.endsWith('.md') && !path.startsWith('http') && !path.startsWith('#')) {
      links.push({ text, path })
    }
  }

  return links
}

/**
 * 规范化路径以便比较
 */
function normalizePath(path) {
  return path.replace(/\\/g, '/').replace(/^\.\.\//, '')
}

/**
 * 主检查函数
 */
function checkDocIndex() {
  const docsDir = __dirname
  const readmePath = join(docsDir, 'README.md')

  log(colors.cyan, '\n📚 开始检查文档索引...\n')

  // 1. 获取所有实际存在的 .md 文件
  const allFiles = getAllMarkdownFiles(docsDir).filter((file) => file !== 'README.md')

  log(colors.blue, `✓ 发现 ${allFiles.length} 个文档文件`)

  // 2. 从 README.md 提取所有链接
  const links = extractLinksFromReadme(readmePath)
  const indexedPaths = links.map((link) => normalizePath(link.path))

  log(colors.blue, `✓ README.md 中索引了 ${links.length} 个文档\n`)

  // 3. 检查未注册的文档
  log(colors.cyan, '🔍 检查未注册的文档:')
  const unindexedFiles = allFiles.filter((file) => {
    const normalized = normalizePath(file)
    return !indexedPaths.some(
      (indexed) => indexed.includes(normalized) || normalized.includes(indexed),
    )
  })

  if (unindexedFiles.length === 0) {
    log(colors.green, '  ✓ 所有文档都已注册')
  } else {
    log(colors.yellow, `  ⚠ 发现 ${unindexedFiles.length} 个未注册的文档:`)
    unindexedFiles.forEach((file) => {
      log(colors.yellow, `    - ${file}`)
    })
  }

  // 4. 检查无效的索引
  log(colors.cyan, '\n🔍 检查无效的索引:')
  const invalidLinks = []

  for (const link of links) {
    const fullPath = join(docsDir, link.path)
    if (!existsSync(fullPath)) {
      invalidLinks.push(link)
    }
  }

  if (invalidLinks.length === 0) {
    log(colors.green, '  ✓ 所有索引都有效')
  } else {
    log(colors.red, `  ✗ 发现 ${invalidLinks.length} 个无效索引:`)
    invalidLinks.forEach((link) => {
      log(colors.red, `    - [${link.text}](${link.path})`)
    })
  }

  // 5. 总结
  log(colors.cyan, '\n📊 检查结果:')
  log(colors.blue, `  总文档数: ${allFiles.length}`)
  log(colors.blue, `  索引数量: ${links.length}`)

  if (unindexedFiles.length > 0) {
    log(colors.yellow, `  未注册: ${unindexedFiles.length}`)
  } else {
    log(colors.green, `  未注册: 0`)
  }

  if (invalidLinks.length > 0) {
    log(colors.red, `  无效索引: ${invalidLinks.length}`)
  } else {
    log(colors.green, `  无效索引: 0`)
  }

  // 6. 退出码
  const hasIssues = unindexedFiles.length > 0 || invalidLinks.length > 0
  if (hasIssues) {
    log(colors.yellow, '\n⚠️  发现问题,请检查上述输出')
    process.exit(1)
  } else {
    log(colors.green, '\n✅ 文档索引检查通过!')
    process.exit(0)
  }
}

// 运行检查
checkDocIndex()
