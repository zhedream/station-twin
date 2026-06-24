import * as THREE from 'three'
import type { GasAnalyzerScreenData } from '../types/device'
import type { GasAnalyzerTextureMetrics, GasAnalyzerScreenTypography } from '../utils/texture'
import {
  getGasAnalyzerTextureMetrics,
  getGasAnalyzerScreenTypography,
  createCanvasWithDpr,
} from '../utils/texture'

const GAS_ANALYZER_FONT_FAMILY = ', , sans-serif'

let domTextureMount: HTMLDivElement | null = null
let rendererRef: THREE.WebGLRenderer | null = null

export function initGasAnalyzerScreenRenderer(
  mount: HTMLDivElement,
  renderer: THREE.WebGLRenderer,
): void {
  domTextureMount = mount
  rendererRef = renderer
}

function createGasAnalyzerScreenDom(
  data: GasAnalyzerScreenData,
  typography: GasAnalyzerScreenTypography,
) {
  const card = document.createElement('div')
  card.className = `gas-analyzer-screen gas-analyzer-screen--${data.layout}`
  card.style.cssText = [
    'box-sizing:border-box',
    'display:flex',
    'flex-direction:column',
    'width:100%',
    'height:100%',
    `padding:${typography.paddingY}px ${typography.paddingX}px`,
    'border-radius:2px',
    'background:#e2e2e2',
    'color:#333',
    `font-family:${GAS_ANALYZER_FONT_FAMILY}`,
    'line-height:1.2',
    'overflow:hidden',
  ].join(';')

  const header = document.createElement('div')
  header.className = 'gas-analyzer-screen__header'
  header.style.cssText = [
    'flex-shrink:0',
    `margin-bottom:${typography.headerGap}px`,
    'color:#666',
    `font-size:${typography.statusFont}px`,
    'font-weight:500',
    'text-align:left',
  ].join(';')
  header.textContent = data.status

  const body = document.createElement('div')
  body.className = 'gas-analyzer-screen__body'
  body.style.cssText =
    'display:flex;flex:1;flex-direction:column;justify-content:center;width:100%;min-height:0;'

  if (data.layout === 'single' && data.name && data.value !== undefined && data.unit) {
    const valueRow = document.createElement('div')
    valueRow.className = 'gas-analyzer-screen__value'
    valueRow.style.cssText = [
      'display:flex',
      'align-items:baseline',
      'justify-content:center',
      `gap:${typography.valueGap}px`,
    ].join(';')

    const factorName = document.createElement('span')
    factorName.className = 'factor-name'
    factorName.style.cssText = `font-size:${typography.nameFont}px;font-weight:500;`
    factorName.textContent = data.name

    const factorValue = document.createElement('span')
    factorValue.className = 'factor-value'
    factorValue.style.cssText = `font-size:${typography.valueFont}px;font-weight:600;`
    factorValue.textContent = data.value

    valueRow.append(factorName, factorValue)
    body.append(valueRow)

    const footer = document.createElement('div')
    footer.className = 'gas-analyzer-screen__footer'
    footer.style.cssText = [
      'flex-shrink:0',
      `margin-top:${typography.footerGap}px`,
      'color:#333',
      `font-size:${typography.unitFont}px`,
      'text-align:right',
    ].join(';')
    footer.textContent = data.unit

    card.append(header, body, footer)
    return card
  }

  if (data.layout === 'nox' && data.rows?.length) {
    const rows = document.createElement('div')
    rows.className = 'gas-analyzer-screen__nox-rows'
    rows.style.cssText = [
      'display:flex',
      'flex-direction:column',
      `gap:${typography.rowGap}px`,
      'width:100%',
    ].join(';')

    data.rows.forEach((row) => {
      const rowElement = document.createElement('div')
      rowElement.className = 'gas-analyzer-screen__nox-row'
      rowElement.style.cssText = [
        'display:flex',
        'align-items:baseline',
        `gap:${typography.valueGap}px`,
      ].join(';')

      const factorName = document.createElement('span')
      factorName.className = 'factor-name'
      factorName.style.cssText = [
        `width:${typography.nameColumnWidth}px`,
        `font-size:${typography.nameFont}px`,
        'font-weight:500',
      ].join(';')
      factorName.textContent = row.name

      const factorValue = document.createElement('span')
      factorValue.className = 'factor-value'
      factorValue.style.cssText = [
        'flex:1',
        `font-size:${typography.valueFont}px`,
        'font-weight:600',
        'text-align:center',
      ].join(';')
      factorValue.textContent = row.value

      const unit = document.createElement('span')
      unit.className = 'unit'
      unit.style.cssText = `font-size:${typography.unitFont}px;text-align:right;`
      unit.textContent = row.unit

      rowElement.append(factorName, factorValue, unit)
      rows.append(rowElement)
    })

    body.append(rows)
    card.append(header, body)
  }

  return card
}

function rasterizeDomToCanvas(element: HTMLElement, metrics: GasAnalyzerTextureMetrics) {
  const { logicalWidth, logicalHeight } = metrics
  return new Promise<HTMLCanvasElement>((resolve, reject) => {
    if (!domTextureMount) {
      reject(new Error('domTextureMount 未初始化'))
      return
    }

    element.style.width = `${logicalWidth}px`
    element.style.height = `${logicalHeight}px`
    domTextureMount.append(element)

    requestAnimationFrame(() => {
      const markup = element.outerHTML
      domTextureMount?.removeChild(element)

      const svg = `
        <svg xmlns="http://www.w3.org/2000/svg" width="${logicalWidth}" height="${logicalHeight}">
          <foreignObject width="100%" height="100%">
            <div xmlns="http://www.w3.org/1999/xhtml" class="dom-texture-root" style="width:${logicalWidth}px;height:${logicalHeight}px">
              ${markup}
            </div>
          </foreignObject>
        </svg>`

      const image = new Image()
      image.onload = () => {
        const canvas = createCanvasWithDpr(metrics)
        const context = canvas.getContext('2d')
        if (!context) {
          reject(new Error('canvas 2d unavailable'))
          return
        }

        context.scale(metrics.dpr, metrics.dpr)
        context.drawImage(image, 0, 0, logicalWidth, logicalHeight)
        resolve(canvas)
      }
      image.onerror = () => reject(new Error('DOM 栅格化失败'))
      image.src = `data:image/svg+xml;charset=utf-8,${encodeURIComponent(svg)}`
    })
  })
}

function renderGasAnalyzerScreenToCanvas(
  data: GasAnalyzerScreenData,
  metrics: GasAnalyzerTextureMetrics,
  typography: GasAnalyzerScreenTypography,
) {
  const { logicalWidth, logicalHeight } = metrics
  const canvas = createCanvasWithDpr(metrics)
  const context = canvas.getContext('2d')
  if (!context) return canvas

  context.scale(metrics.dpr, metrics.dpr)

  const statusColor = '#666666'
  const textColor = '#333333'
  const { paddingX, paddingY } = typography

  context.fillStyle = '#e2e2e2'
  context.fillRect(0, 0, logicalWidth, logicalHeight)

  context.fillStyle = statusColor
  context.textAlign = 'left'
  context.textBaseline = 'top'
  context.font = `500 ${typography.statusFont}px ${GAS_ANALYZER_FONT_FAMILY}`
  context.fillText(data.status, paddingX, paddingY)

  if (data.layout === 'single' && data.name && data.value !== undefined && data.unit) {
    const bodyCenterY = logicalHeight * 0.56

    context.fillStyle = textColor
    context.textAlign = 'left'
    context.textBaseline = 'middle'
    context.font = `500 ${typography.nameFont}px ${GAS_ANALYZER_FONT_FAMILY}`
    context.fillText(data.name, paddingX + typography.valueGap, bodyCenterY)

    context.textAlign = 'center'
    context.font = `600 ${typography.valueFont}px ${GAS_ANALYZER_FONT_FAMILY}`
    context.fillText(data.value, logicalWidth * 0.58, bodyCenterY)

    context.textAlign = 'right'
    context.font = `400 ${typography.unitFont}px ${GAS_ANALYZER_FONT_FAMILY}`
    context.fillText(data.unit, logicalWidth - paddingX, logicalHeight - paddingY - 2)
    return canvas
  }

  if (data.layout === 'nox' && data.rows?.length) {
    const rowAreaTop = paddingY + typography.statusFont + typography.headerGap
    const rowAreaHeight = logicalHeight - rowAreaTop - paddingY
    const rowHeight =
      (rowAreaHeight - typography.rowGap * (data.rows.length - 1)) / data.rows.length
    const nameColumnX = paddingX + typography.valueGap
    const unitColumnX = logicalWidth - paddingX
    const valueColumnX = logicalWidth * 0.58

    data.rows.forEach((row, index) => {
      const rowCenterY = rowAreaTop + rowHeight / 2 + index * (rowHeight + typography.rowGap)

      context.fillStyle = textColor
      context.textAlign = 'left'
      context.textBaseline = 'middle'
      context.font = `500 ${typography.nameFont}px ${GAS_ANALYZER_FONT_FAMILY}`
      context.fillText(row.name, nameColumnX, rowCenterY)

      context.textAlign = 'center'
      context.font = `600 ${typography.valueFont}px ${GAS_ANALYZER_FONT_FAMILY}`
      context.fillText(row.value, valueColumnX, rowCenterY)

      context.textAlign = 'right'
      context.font = `400 ${typography.unitFont}px ${GAS_ANALYZER_FONT_FAMILY}`
      context.fillText(row.unit, unitColumnX, rowCenterY)
    })
  }

  return canvas
}

async function createGasAnalyzerScreenTexture(
  data: GasAnalyzerScreenData,
  worldWidth: number,
  worldHeight: number,
) {
  const metrics = getGasAnalyzerTextureMetrics(worldWidth, worldHeight)
  const typography = getGasAnalyzerScreenTypography(
    metrics.logicalWidth,
    metrics.logicalHeight,
    data.layout,
  )
  const element = createGasAnalyzerScreenDom(data, typography)

  try {
    return await rasterizeDomToCanvas(element, metrics)
  } catch {
    return renderGasAnalyzerScreenToCanvas(data, metrics, typography)
  }
}

export async function createGasAnalyzerScreenPanel(
  name: string,
  size: [number, number],
  position: [number, number, number],
  data: GasAnalyzerScreenData,
) {
  const [worldWidth, worldHeight] = size
  const canvas = await createGasAnalyzerScreenTexture(data, worldWidth, worldHeight)
  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.anisotropy = rendererRef?.capabilities.getMaxAnisotropy?.() ?? 1

  const group = new THREE.Group()
  group.name = name

  // 屏幕主体
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(worldWidth, worldHeight),
    new THREE.MeshBasicMaterial({
      map: texture,
      depthWrite: true,
      depthTest: true,
    }),
  )
  mesh.name = `${name}-screen`
  mesh.renderOrder = 0
  group.add(mesh)

  // 添加描边
  const borderColor = 0x8a9199
  const borderWidth = 0.006
  const halfW = worldWidth / 2
  const halfH = worldHeight / 2
  const borderMaterial = new THREE.MeshBasicMaterial({ color: borderColor })

  // 上边框
  const topBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(worldWidth, borderWidth),
    borderMaterial,
  )
  topBorder.position.set(0, halfH, 0.0001)
  group.add(topBorder)

  // 下边框
  const bottomBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(worldWidth, borderWidth),
    borderMaterial,
  )
  bottomBorder.position.set(0, -halfH, 0.0001)
  group.add(bottomBorder)

  // 左边框
  const leftBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(borderWidth, worldHeight),
    borderMaterial,
  )
  leftBorder.position.set(-halfW, 0, 0.0001)
  group.add(leftBorder)

  // 右边框
  const rightBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(borderWidth, worldHeight),
    borderMaterial,
  )
  rightBorder.position.set(halfW, 0, 0.0001)
  group.add(rightBorder)

  group.position.set(...position)
  return group
}

// 场景管理函数
