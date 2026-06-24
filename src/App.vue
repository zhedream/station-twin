<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

type ViewMode = 'outside' | 'inside'

type DeviceInfo = {
  name: string
  status: string
  temperature: string
}

type CameraView = {
  position: [number, number, number]
  target: [number, number, number]
}

const defaultCameraViews: Record<ViewMode, CameraView> = {
  outside: {
    position: [0, 4.1, 8.5],
    target: [0, 1.2, 0],
  },
  inside: {
    position: [0, 3.4, 6.4],
    target: [0, 1.2, -0.2],
  },
}

const cameraViews: Record<ViewMode, CameraView> = structuredClone(defaultCameraViews)

const viewport = ref<HTMLDivElement | null>(null)
const viewMode = ref<ViewMode>('inside')
const selectedDevice = ref<DeviceInfo | null>(null)
const webglUnavailable = ref(false)

const sceneTitle = computed(() => (viewMode.value === 'outside' ? '站房外部' : '站房内部'))

let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let controls: OrbitControls
let animationId = 0
let resizeObserver: ResizeObserver | undefined
let clickableObjects: THREE.Object3D[] = []
let domTextureMount: HTMLDivElement | null = null
let pointerDownPosition: THREE.Vector2 | null = null
const clickMoveThreshold = 6
/** 纹理逻辑像素与世界单位换算（与 PlaneGeometry 尺寸一致） */
const GAS_ANALYZER_TEXTURE_PIXELS_PER_UNIT = 1000
const gasAnalyzerFontFamily = '"Microsoft YaHei", "PingFang SC", sans-serif'

type GasAnalyzerTextureMetrics = {
  logicalWidth: number
  logicalHeight: number
  canvasWidth: number
  canvasHeight: number
  dpr: number
}

type GasAnalyzerScreenTypography = {
  paddingX: number
  paddingY: number
  headerGap: number
  footerGap: number
  rowGap: number
  nameColumnWidth: number
  valueGap: number
  statusFont: number
  nameFont: number
  valueFont: number
  unitFont: number
}

function getTextureDevicePixelRatio() {
  return Math.min(window.devicePixelRatio || 1, 2)
}

/** 逻辑尺寸 × DPR → 物理 canvas，保证 Retina 下纹理足够 sharp */
function getGasAnalyzerTextureMetrics(
  worldWidth: number,
  worldHeight: number,
): GasAnalyzerTextureMetrics {
  const dpr = getTextureDevicePixelRatio()
  const logicalWidth = Math.round(worldWidth * GAS_ANALYZER_TEXTURE_PIXELS_PER_UNIT)
  const logicalHeight = Math.round(worldHeight * GAS_ANALYZER_TEXTURE_PIXELS_PER_UNIT)

  return {
    logicalWidth,
    logicalHeight,
    canvasWidth: logicalWidth * dpr,
    canvasHeight: logicalHeight * dpr,
    dpr,
  }
}

/**
 * 字号按面板逻辑高度比例自动计算（对齐 air-collect ScreenCard 的视觉占比）
 * 不随 DPR 二次放大——DPR 只提高纹理像素密度
 */
function getGasAnalyzerScreenTypography(
  logicalWidth: number,
  logicalHeight: number,
  layout: GasAnalyzerScreenLayout,
): GasAnalyzerScreenTypography {
  if (layout === 'nox') {
    return {
      paddingX: Math.round(logicalWidth * 0.06),
      paddingY: Math.round(logicalHeight * 0.04),
      headerGap: Math.round(logicalHeight * 0.03),
      footerGap: 0,
      rowGap: Math.round(logicalHeight * 0.018),
      nameColumnWidth: Math.round(logicalWidth * 0.16),
      valueGap: Math.round(logicalWidth * 0.03),
      statusFont: Math.round(logicalHeight * 0.11),
      nameFont: Math.round(logicalHeight * 0.1),
      valueFont: Math.round(logicalHeight * 0.13),
      unitFont: Math.round(logicalHeight * 0.085),
    }
  }

  return {
    paddingX: Math.round(logicalWidth * 0.06),
    paddingY: Math.round(logicalHeight * 0.05),
    headerGap: Math.round(logicalHeight * 0.03),
    footerGap: Math.round(logicalHeight * 0.03),
    rowGap: 0,
    nameColumnWidth: Math.round(logicalWidth * 0.2),
    valueGap: Math.round(logicalWidth * 0.03),
    statusFont: Math.round(logicalHeight * 0.16),
    nameFont: Math.round(logicalHeight * 0.2),
    valueFont: Math.round(logicalHeight * 0.28),
    unitFont: Math.round(logicalHeight * 0.14),
  }
}

function createCanvasWithDpr(metrics: GasAnalyzerTextureMetrics) {
  const canvas = document.createElement('canvas')
  canvas.width = metrics.canvasWidth
  canvas.height = metrics.canvasHeight
  return canvas
}

const deviceInfos: Record<
  | 'air-conditioner-1'
  | 'air-conditioner-2'
  | 'gas-leak-screen'
  | 'temperature-humidity-screen'
  | 'exhaust-fan'
  | 'gas-analyzer'
  | 'other-analyzer'
  | 'particle-analyzer'
  | 'quality-control-unit'
  | 'gas-cylinders',
  DeviceInfo
> = {
  'air-conditioner-1': {
    name: '空调1',
    status: '运行',
    temperature: '25.0°C',
  },
  'air-conditioner-2': {
    name: '空调2',
    status: '运行',
    temperature: '25.0°C',
  },
  'exhaust-fan': {
    name: '排风扇',
    status: '运行',
    temperature: '转速正常',
  },
  'gas-analyzer': {
    name: '气体分析仪',
    status: '离线',
    temperature: 'SO₂ 3 ug/m³ / CO 1 mg/m³ / O₃ 152 ug/m³',
  },
  'other-analyzer': {
    name: '其他',
    status: '离线',
    temperature: 'PM₁₀ -- ug/m³',
  },
  'particle-analyzer': {
    name: '颗粒物分析仪',
    status: '离线',
    temperature: 'PM₂.₅ -- ug/m³',
  },
  'quality-control-unit': {
    name: '质控单元',
    status: '在线',
    temperature: 'SO₂ / CO / NO₂ / O₃ 正常',
  },
  'gas-cylinders': {
    name: '标气瓶',
    status: '在线',
    temperature: 'SO₂ 4MPa / NO 1MPa / CO 2MPa',
  },
  'gas-leak-screen': {
    name: '标气泄露',
    status: '在线',
    temperature: 'SO2 / NO / CO 正常',
  },
  'temperature-humidity-screen': {
    name: '温湿度计',
    status: '在线',
    temperature: '25.7°C / 47.6%',
  },
}

function createMaterial(color: number, roughness = 0.92) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.05,
  })
}

function createBox(
  name: string,
  size: [number, number, number],
  position: [number, number, number],
  color: number,
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), createMaterial(color))
  mesh.name = name
  mesh.position.set(...position)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function createFlatPanel(
  name: string,
  size: [number, number],
  position: [number, number, number],
  color: number,
) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(...size),
    new THREE.MeshBasicMaterial({ color }),
  )
  mesh.name = name
  mesh.position.set(...position)
  return mesh
}

// 创建带描边的面板（用于抽屉门等需要边框的元素）
function createPanelWithBorder(
  name: string,
  size: [number, number],
  position: [number, number, number],
  color: number,
  borderColor = 0x8a9199,
  borderWidth = 0.006,
) {
  const group = new THREE.Group()
  group.name = name

  // 主面板
  const panel = new THREE.Mesh(
    new THREE.PlaneGeometry(...size),
    new THREE.MeshBasicMaterial({ color }),
  )
  panel.name = `${name}-panel`
  group.add(panel)

  // 四条边框
  const [width, height] = size
  const halfW = width / 2
  const halfH = height / 2
  const borderMaterial = new THREE.MeshBasicMaterial({ color: borderColor })

  // 上边框
  const topBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(width, borderWidth),
    borderMaterial,
  )
  topBorder.position.set(0, halfH, 0.0001)
  group.add(topBorder)

  // 下边框
  const bottomBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(width, borderWidth),
    borderMaterial,
  )
  bottomBorder.position.set(0, -halfH, 0.0001)
  group.add(bottomBorder)

  // 左边框
  const leftBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(borderWidth, height),
    borderMaterial,
  )
  leftBorder.position.set(-halfW, 0, 0.0001)
  group.add(leftBorder)

  // 右边框
  const rightBorder = new THREE.Mesh(
    new THREE.PlaneGeometry(borderWidth, height),
    borderMaterial,
  )
  rightBorder.position.set(halfW, 0, 0.0001)
  group.add(rightBorder)

  group.position.set(...position)
  return group
}

type GasAnalyzerScreenLayout = 'single' | 'nox'

type GasAnalyzerScreenRow = {
  name: string
  value: string
  unit: string
}

type GasAnalyzerScreenData = {
  status: string
  layout: GasAnalyzerScreenLayout
  name?: string
  value?: string
  unit?: string
  rows?: GasAnalyzerScreenRow[]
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
    `font-family:${gasAnalyzerFontFamily}`,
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
  context.font = `500 ${typography.statusFont}px ${gasAnalyzerFontFamily}`
  context.fillText(data.status, paddingX, paddingY)

  if (data.layout === 'single' && data.name && data.value !== undefined && data.unit) {
    const bodyCenterY = logicalHeight * 0.56

    context.fillStyle = textColor
    context.textAlign = 'left'
    context.textBaseline = 'middle'
    context.font = `500 ${typography.nameFont}px ${gasAnalyzerFontFamily}`
    context.fillText(data.name, paddingX + typography.valueGap, bodyCenterY)

    context.textAlign = 'center'
    context.font = `600 ${typography.valueFont}px ${gasAnalyzerFontFamily}`
    context.fillText(data.value, logicalWidth * 0.58, bodyCenterY)

    context.textAlign = 'right'
    context.font = `400 ${typography.unitFont}px ${gasAnalyzerFontFamily}`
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
      context.font = `500 ${typography.nameFont}px ${gasAnalyzerFontFamily}`
      context.fillText(row.name, nameColumnX, rowCenterY)

      context.textAlign = 'center'
      context.font = `600 ${typography.valueFont}px ${gasAnalyzerFontFamily}`
      context.fillText(row.value, valueColumnX, rowCenterY)

      context.textAlign = 'right'
      context.font = `400 ${typography.unitFont}px ${gasAnalyzerFontFamily}`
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

async function createGasAnalyzerScreenPanel(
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
  texture.anisotropy = renderer?.capabilities.getMaxAnisotropy?.() ?? 1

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

const deviceNameplateLayout = {
  panelSize: [0.64, 0.11] as [number, number],
  labelSize: [0.52, 0.062] as [number, number],
  pixelsPerUnit: 1000,
  maxTextWidthRatio: 0.86,
  startFontSizeRatio: 0.55,
  minFontSizeRatio: 0.36,
}

function getDeviceNameplateTextureMetrics() {
  const [worldWidth, worldHeight] = deviceNameplateLayout.labelSize
  const dpr = getTextureDevicePixelRatio()
  const logicalWidth = Math.round(worldWidth * deviceNameplateLayout.pixelsPerUnit)
  const logicalHeight = Math.round(worldHeight * deviceNameplateLayout.pixelsPerUnit)

  return {
    logicalWidth,
    logicalHeight,
    canvasWidth: logicalWidth * dpr,
    canvasHeight: logicalHeight * dpr,
    dpr,
  }
}

function createDeviceNameplateLabel(name: string, text: string, position: [number, number, number]) {
  const metrics = getDeviceNameplateTextureMetrics()
  const canvas = document.createElement('canvas')
  canvas.width = metrics.canvasWidth
  canvas.height = metrics.canvasHeight

  const context = canvas.getContext('2d')
  if (context) {
    context.scale(metrics.dpr, metrics.dpr)
    context.clearRect(0, 0, metrics.logicalWidth, metrics.logicalHeight)
    context.fillStyle = '#111827'
    context.textAlign = 'center'
    context.textBaseline = 'middle'

    const maxTextWidth = metrics.logicalWidth * deviceNameplateLayout.maxTextWidthRatio
    let fontSize = Math.round(metrics.logicalHeight * deviceNameplateLayout.startFontSizeRatio)
    const minFontSize = Math.round(metrics.logicalHeight * deviceNameplateLayout.minFontSizeRatio)

    do {
      context.font = `600 ${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`
      fontSize -= 1
    } while (context.measureText(text).width > maxTextWidth && fontSize > minFontSize)

    context.fillText(text, metrics.logicalWidth / 2, metrics.logicalHeight / 2)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter

  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(...deviceNameplateLayout.labelSize),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  )
  label.name = name
  label.position.set(...position)
  return label
}

function createDeviceNameplate(
  panelName: string,
  labelName: string,
  title: string,
  x: number,
  headerY: number,
  frontZ: number,
  detailZ: number,
) {
  const header = createPanelWithBorder(
    panelName,
    deviceNameplateLayout.panelSize,
    [x, headerY, frontZ],
    0xffffff,
  )
  const headerLabel = createDeviceNameplateLabel(labelName, title, [x, headerY, detailZ])
  return { header, headerLabel }
}

const analyzerBodyLayout = {
  bodyCenterY: 0.82,
  bodyHalfHeight: 1.48 / 2,
  screenMarginTop: 0.016,
  screenMarginBottom: 0.036,
  panelGap: 0.028,
  panelWidth: 0.56,
  singleHeightRatio: 0.21,
  noxHeightRatio: 0.31,
  chassisGap: 0.024,
  chassisSectionGap: 0.024,
  chassisPanelWidth: 0.64,
}

type AnalyzerBodyLayoutMetrics = {
  screenAreaTop: number
  screenAreaBottom: number
  panelWidth: number
  panelGap: number
  singlePanelHeight: number
  noxPanelHeight: number
}

function getAnalyzerBodyLayoutMetrics(headerY: number): AnalyzerBodyLayoutMetrics {
  const bodyBottom = analyzerBodyLayout.bodyCenterY - analyzerBodyLayout.bodyHalfHeight
  const headerBottom = headerY - deviceNameplateLayout.panelSize[1] / 2
  const screenAreaTop = headerBottom - analyzerBodyLayout.screenMarginTop
  const screenAreaBottom = bodyBottom + analyzerBodyLayout.screenMarginBottom
  const availableHeight = screenAreaTop - screenAreaBottom
  const gapTotal = analyzerBodyLayout.panelGap * 3
  const contentHeight = availableHeight - gapTotal
  const heightRatioSum =
    analyzerBodyLayout.singleHeightRatio * 3 + analyzerBodyLayout.noxHeightRatio
  const singlePanelHeight =
    (contentHeight * analyzerBodyLayout.singleHeightRatio) / heightRatioSum
  const noxPanelHeight = (contentHeight * analyzerBodyLayout.noxHeightRatio) / heightRatioSum

  return {
    screenAreaTop,
    screenAreaBottom,
    panelWidth: analyzerBodyLayout.panelWidth,
    panelGap: analyzerBodyLayout.panelGap,
    singlePanelHeight,
    noxPanelHeight,
  }
}

function getStackedSectionCenters(
  areaTop: number,
  areaBottom: number,
  sectionCount: number,
  sectionGap: number,
) {
  const gapTotal = sectionGap * (sectionCount - 1)
  const sectionHeight = (areaTop - areaBottom - gapTotal) / sectionCount
  const centers: number[] = []
  let nextTop = areaTop

  for (let index = 0; index < sectionCount; index++) {
    centers.push(nextTop - sectionHeight / 2)
    nextTop -= sectionHeight + sectionGap
  }

  return { sectionHeight, centers }
}

function createDeviceScreen(id: 'gas-leak-screen' | 'temperature-humidity-screen', x: number) {
  const screen = new THREE.Group()
  screen.name = id
  screen.userData.kind = 'device'
  screen.userData.deviceInfo = deviceInfos[id]

  const terminal = createBox(`${id}-terminal`, [0.48, 0.48, 0.08], [x - 0.4, 1.28, -1.62], 0xf2f6f8)
  const terminalFace = createBox(
    `${id}-terminal-face`,
    [0.34, 0.3, 0.03],
    [x - 0.4, 1.31, -1.56],
    0x09b84f,
  )

  screen.add(terminal, terminalFace)
  screen.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos[id]
  })

  return screen
}

function saveCurrentCameraView() {
  cameraViews[viewMode.value] = {
    position: camera.position.toArray() as [number, number, number],
    target: controls.target.toArray() as [number, number, number],
  }
}

function applyCameraView(mode: ViewMode) {
  const cameraView = cameraViews[mode]
  camera.position.set(...cameraView.position)
  controls.target.set(...cameraView.target)
  controls.update()
}

function addLights() {
  // 环境光 - 提高强度，使用纯白色，模拟室内明亮光照
  const ambient = new THREE.HemisphereLight(0xffffff, 0xffffff, 2.0)
  scene.add(ambient)

  // 方向光(主光源) - 提高强度
  const sun = new THREE.DirectionalLight(0xffffff, 1.8)
  sun.position.set(3, 6, 5)  // 调整角度，减少顶部过曝
  sun.castShadow = true
  scene.add(sun)
}

function clearScene() {
  clickableObjects = []
  scene.clear()
  addLights()
}

// 构建 外部场景
function buildOutsideScene() {
  clearScene()
  scene.background = new THREE.Color(0xd9ecff)

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 12),
    new THREE.MeshStandardMaterial({ color: 0xaeb9aa, roughness: 0.9 }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  const station = new THREE.Group()
  station.name = 'station'
  station.userData.kind = 'station'

  const body = createBox('station-body', [7.8, 2.8, 3.8], [0, 1.4, 0], 0xe7eaec)
  const roof = createBox('station-roof', [8.4, 0.35, 4.4], [0, 2.98, 0], 0x76808c)
  const door = createBox('station-door', [1, 1.8, 0.06], [0, 0.9, 1.94], 0x5f6d7b)
  const step = createBox('station-step', [1.4, 0.18, 0.7], [0, 0.09, 2.35], 0xb8c0c7)

  station.add(body, roof, door, step)
  station.traverse((object) => {
    object.userData.kind = 'station'
  })
  scene.add(station)
  clickableObjects.push(station)

  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 4),
    new THREE.MeshStandardMaterial({ color: 0xc6c9c4, roughness: 0.85 }),
  )
  path.rotation.x = -Math.PI / 2
  path.position.set(0, 0.01, 4)
  scene.add(path)

  applyCameraView('outside')
}

// 空调
function createAirConditioner(id: 'air-conditioner-1' | 'air-conditioner-2', x: number) {
  const airConditioner = new THREE.Group()
  airConditioner.name = id
  airConditioner.userData.kind = 'device'
  airConditioner.userData.deviceInfo = deviceInfos[id]

  const unit = createBox(`${id}-unit`, [1.6, 0.42, 0.34], [x, 2.1, -1.54], 0xfafafa)
  const vent = createBox(`${id}-vent`, [1.35, 0.06, 0.04], [x, 1.92, -1.34], 0x9fa8ad)
  const statusLight = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.018, 28),
    new THREE.MeshStandardMaterial({
      color: 0x2fbf68,
      emissive: 0x0a6f35,
      emissiveIntensity: 0.45,
      roughness: 0.55,
    }),
  )
  statusLight.rotation.x = Math.PI / 2
  statusLight.position.set(x + 0.62, 2.14, -1.33)

  airConditioner.add(unit, vent, statusLight)
  airConditioner.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos[id]
  })

  return airConditioner
}

// 排风扇
function createExhaustFan() {
  const fan = new THREE.Group()
  fan.name = 'exhaust-fan'
  fan.userData.kind = 'device'
  fan.userData.deviceInfo = deviceInfos['exhaust-fan']

  const centerX = -0.45
  const centerY = 2.08
  const centerZ = -1.52

  // 白色方形外壳
  const panel = createBox(
    'exhaust-fan-panel',
    [0.68, 0.68, 0.08],
    [centerX, centerY, -1.62],
    0xfafafa,
  )

  // 圆形格栅边框 - 浅灰色
  const grillRing = new THREE.Mesh(
    new THREE.RingGeometry(0.28, 0.3, 64),
    new THREE.MeshStandardMaterial({ color: 0xc5cad0, roughness: 0.5, metalness: 0.2 }),
  )
  grillRing.name = 'exhaust-fan-grill-ring'
  grillRing.position.set(centerX, centerY, -1.575)

  // 扇叶材质 - 深灰色
  const bladeMaterial = new THREE.MeshStandardMaterial({
    color: 0x5a6570,
    roughness: 0.6,
    metalness: 0.2,
  })

  // 扇叶形状 - 更接近真实排风扇的弧形扇叶
  const bladeShape = new THREE.Shape()
  bladeShape.moveTo(0, 0)
  bladeShape.lineTo(0.26, 0.04)
  bladeShape.quadraticCurveTo(0.22, 0.12, 0.06, 0.22)
  bladeShape.lineTo(0, 0)
  const bladeGeometry = new THREE.ShapeGeometry(bladeShape)

  const blades = new THREE.Group()
  blades.name = 'exhaust-fan-blades'
  blades.position.set(centerX, centerY, centerZ)
  // 创建4个扇叶
  ;[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].forEach((rotation) => {
    const blade = new THREE.Mesh(bladeGeometry, bladeMaterial)
    blade.name = 'exhaust-fan-blade'
    blade.rotation.z = rotation
    blades.add(blade)
  })

  // 中心电机轴 - 圆柱体更真实
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.06, 0.06, 0.03, 24),
    new THREE.MeshStandardMaterial({ color: 0x4a545e, roughness: 0.5, metalness: 0.4 }),
  )
  hub.name = 'exhaust-fan-hub'
  hub.rotation.x = Math.PI / 2
  hub.position.set(centerX, centerY, -1.505)

  fan.add(panel, grillRing, blades, hub)
  fan.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['exhaust-fan']
  })

  return fan
}

// 标气瓶组(三个气瓶)
function createGasCylinders() {
  const group = new THREE.Group()
  group.name = 'gas-cylinders'
  group.userData.kind = 'device'
  group.userData.deviceInfo = deviceInfos['gas-cylinders']

  const baseX = -1.0
  const baseY = 0.0  // 完全贴地
  const baseZ = -1.18
  const spacing = 0.22
  const cylinderHeight = 0.58

  // 底部横梁 - 完全贴地
  const beamHeight = 0.04
  const bottomBeam = createBox(
    'cylinder-frame-bottom',
    [0.8, beamHeight, 0.26],
    [baseX, baseY + beamHeight / 2, baseZ],
    0xf0f4f7,
  )
  group.add(bottomBeam)

  // 支架立柱 - 从横梁顶部开始
  const pillarHeight = cylinderHeight * 0.55
  const pillarY = baseY + beamHeight + pillarHeight / 2
  const pillarWidth = 0.05
  const pillarPositions = [
    [baseX - 0.38, pillarY, baseZ - 0.11],
    [baseX + 0.38, pillarY, baseZ - 0.11],
    [baseX - 0.38, pillarY, baseZ + 0.11],
    [baseX + 0.38, pillarY, baseZ + 0.11],
  ]
  pillarPositions.forEach((pos, i) => {
    const pillar = createBox(
      `cylinder-frame-pillar-${i}`,
      [pillarWidth, pillarHeight, pillarWidth],
      pos as [number, number, number],
      0xf0f4f7,
    )
    group.add(pillar)
  })

  // 三个气瓶的配置
  const cylinderConfigs = [
    { name: 'SO₂', x: baseX - spacing },
    { name: 'NO', x: baseX },
    { name: 'CO', x: baseX + spacing },
  ]

  // 气瓶从横梁顶部开始
  const cylinderStartY = baseY + beamHeight
  cylinderConfigs.forEach((config) => {
    const cylinder = createSingleGasCylinder(config.name, config.x, cylinderStartY, baseZ)
    group.add(cylinder)
  })

  group.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['gas-cylinders']
  })

  return group
}

// 单个标气瓶
function createSingleGasCylinder(gasName: string, x: number, y: number, z: number) {
  const cylinder = new THREE.Group()
  cylinder.name = `gas-cylinder-${gasName}`

  const cylinderHeight = 0.58
  const cylinderRadius = 0.065

  // 气瓶主体 - 浅灰色，降低金属度避免过暗
  const bodyGeometry = new THREE.CylinderGeometry(cylinderRadius, cylinderRadius, cylinderHeight, 32)
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0xd0d5da,  // 更亮的浅灰色
    roughness: 0.4,   // 中等粗糙度
    metalness: 0.5,   // 降低金属度，避免在暗处显示太黑
  })
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial)
  body.position.set(x, y + cylinderHeight / 2, z)
  cylinder.add(body)

  // 顶部圆饼状倾斜屏幕 - 绿色，倾斜70度
  const screenRadius = cylinderRadius + 0.01
  const screenGeometry = new THREE.CylinderGeometry(screenRadius, screenRadius, 0.015, 32)
  const screenMaterial = new THREE.MeshStandardMaterial({
    color: 0x4caf50,
    roughness: 0.2,
    emissive: 0x2d7a30,
    emissiveIntensity: 0.3,
  })
  const screen = new THREE.Mesh(screenGeometry, screenMaterial)
  const screenY = y + cylinderHeight + 0.04
  screen.position.set(x, screenY, z)
  screen.rotation.x = Math.PI * 0.39  // 倾斜70度
  cylinder.add(screen)

  // 顶部阀门/接口
  const valveGeometry = new THREE.CylinderGeometry(0.012, 0.012, 0.05, 16)
  const valveMaterial = new THREE.MeshStandardMaterial({
    color: 0x6a7075,
    roughness: 0.25,
    metalness: 0.9,
  })
  const valve = new THREE.Mesh(valveGeometry, valveMaterial)
  valve.position.set(x, y + cylinderHeight + 0.06, z)
  cylinder.add(valve)

  // 气瓶中部白色标签 - 正面平面标签，更大
  const labelWidth = 0.11
  const labelHeight = 0.14
  const labelGeometry = new THREE.PlaneGeometry(labelWidth, labelHeight)
  const labelMaterial = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.7,
  })
  const label = new THREE.Mesh(labelGeometry, labelMaterial)
  label.position.set(x, y + cylinderHeight * 0.35, z + cylinderRadius + 0.001)  // 贴在正面
  cylinder.add(label)

  return cylinder
}

// 质控单元
function createQualityControlUnit(x: number) {
  const unit = new THREE.Group()
  unit.name = 'quality-control-unit'
  unit.userData.kind = 'device'
  unit.userData.deviceInfo = deviceInfos['quality-control-unit']

  const z = -1.18
  const frontZ = z + 0.161
  const detailZ = z + 0.162
  const body = createBox('quality-control-unit-body', [0.76, 1.18, 0.32], [x, 0.67, z], 0xf4f7f8)
  body.receiveShadow = false
  const headerY = 1.16
  const { header, headerLabel } = createDeviceNameplate(
    'quality-control-unit-header',
    'quality-control-unit-header-label',
    '质控单元',
    x,
    headerY,
    frontZ,
    detailZ,
  )
  const upperDoor = createPanelWithBorder(
    'quality-control-unit-upper-door',
    [0.64, 0.34],
    [x, 0.62, frontZ],
    0xe8ebef,
  )
  const lowerDoor = createPanelWithBorder(
    'quality-control-unit-lower-door',
    [0.64, 0.34],
    [x, 0.26, frontZ],
    0xe8ebef,
  )
  const upperHandle = createFlatPanel(
    'quality-control-unit-upper-handle',
    [0.04, 0.12],
    [x + 0.28, 0.62, detailZ],
    0x9aa5ad,
  )
  const lowerHandle = createFlatPanel(
    'quality-control-unit-lower-handle',
    [0.04, 0.12],
    [x + 0.28, 0.26, detailZ],
    0x9aa5ad,
  )
  const leftFoot = createBox(
    'quality-control-unit-left-foot',
    [0.08, 0.08, 0.08],
    [x - 0.28, 0.04, z + 0.08],
    0x7b8790,
  )
  const rightFoot = createBox(
    'quality-control-unit-right-foot',
    [0.08, 0.08, 0.08],
    [x + 0.28, 0.04, z + 0.08],
    0x7b8790,
  )

  unit.add(
    body,
    header,
    headerLabel,
    upperDoor,
    lowerDoor,
    upperHandle,
    lowerHandle,
    leftFoot,
    rightFoot,
  )

  ;(
    [
      [x - 0.18, 0.99],
      [x + 0.18, 0.99],
      [x - 0.18, 0.86],
      [x + 0.18, 0.86],
    ] as [number, number][]
  ).forEach(([buttonX, buttonY], index) => {
    const buttonBase = createFlatPanel(
      `quality-control-unit-button-${index + 1}`,
      [0.24, 0.08],
      [buttonX, buttonY, frontZ],
      0xffffff,
    )
    const buttonMark = createFlatPanel(
      `quality-control-unit-button-mark-${index + 1}`,
      [0.07, 0.04],
      [buttonX + 0.07, buttonY, detailZ],
      0x22c55e,
    )
    unit.add(buttonBase, buttonMark)
  })

  unit.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['quality-control-unit']
  })

  return unit
}

// 颗粒物分析仪
async function createParticleAnalyzer(x: number) {
  const analyzer = new THREE.Group()
  analyzer.name = 'particle-analyzer'
  analyzer.userData.kind = 'device'
  analyzer.userData.deviceInfo = deviceInfos['particle-analyzer']

  const z = -1.18
  const frontZ = z + 0.161
  const detailZ = z + 0.162
  const body = createBox('particle-analyzer-body', [0.76, 1.48, 0.32], [x, 0.82, z], 0xf4f7f8)
  body.receiveShadow = false
  const headerY = 1.485
  const { header, headerLabel } = createDeviceNameplate(
    'particle-analyzer-header',
    'particle-analyzer-header-label',
    '颗粒物分析仪',
    x,
    headerY,
    frontZ,
    detailZ,
  )
  const topCap = createBox(
    'particle-analyzer-top-cap',
    [0.32, 0.12, 0.18],
    [x - 0.22, 1.62, z],
    0x27323c,
  )
  const topLight = createBox(
    'particle-analyzer-top-light',
    [0.16, 0.04, 0.04],
    [x - 0.22, 1.6, z + 0.1],
    0x22c55e,
  )
  const leftFoot = createBox(
    'particle-analyzer-left-foot',
    [0.08, 0.08, 0.08],
    [x - 0.28, 0.04, z + 0.08],
    0x7b8790,
  )
  const rightFoot = createBox(
    'particle-analyzer-right-foot',
    [0.08, 0.08, 0.08],
    [x + 0.28, 0.04, z + 0.08],
    0x7b8790,
  )

  const layout = getAnalyzerBodyLayoutMetrics(headerY)
  const screenHeight = layout.singlePanelHeight
  const screenCenterY = layout.screenAreaTop - screenHeight / 2
  const offlineStatus = deviceInfos['particle-analyzer'].status
  const screen = await createGasAnalyzerScreenPanel(
    'particle-analyzer-screen-pm25',
    [layout.panelWidth, screenHeight],
    [x, screenCenterY, frontZ],
    {
      status: offlineStatus,
      layout: 'single',
      name: 'PM₂.₅',
      value: '--',
      unit: 'ug/m³',
    },
  )

  const chassisAreaTop =
    layout.screenAreaTop - screenHeight - analyzerBodyLayout.chassisGap
  const { sectionHeight, centers } = getStackedSectionCenters(
    chassisAreaTop,
    layout.screenAreaBottom,
    3,
    analyzerBodyLayout.chassisSectionGap,
  )
  const chassisPanelWidth = analyzerBodyLayout.chassisPanelWidth
  const upperCenterY = centers[0] ?? layout.screenAreaBottom
  const middleCenterY = centers[1] ?? layout.screenAreaBottom
  const lowerCenterY = centers[2] ?? layout.screenAreaBottom

  const upperBox = createPanelWithBorder(
    'particle-analyzer-upper-box',
    [chassisPanelWidth, sectionHeight],
    [x, upperCenterY, frontZ],
    0xe8ebef,
  )
  const middleDoor = createPanelWithBorder(
    'particle-analyzer-middle-door',
    [chassisPanelWidth, sectionHeight],
    [x, middleCenterY, frontZ],
    0xe8ebef,
  )
  const lowerDoor = createPanelWithBorder(
    'particle-analyzer-lower-door',
    [chassisPanelWidth, sectionHeight],
    [x, lowerCenterY, frontZ],
    0xe8ebef,
  )
  const middleHandle = createFlatPanel(
    'particle-analyzer-middle-handle',
    [0.04, Math.min(0.1, sectionHeight * 0.38)],
    [x - 0.28, middleCenterY, detailZ],
    0x9aa5ad,
  )
  const lowerHandle = createFlatPanel(
    'particle-analyzer-lower-handle',
    [0.04, Math.min(0.1, sectionHeight * 0.38)],
    [x - 0.28, lowerCenterY, detailZ],
    0x9aa5ad,
  )

  analyzer.add(
    body,
    header,
    headerLabel,
    topCap,
    topLight,
    screen,
    upperBox,
    middleDoor,
    lowerDoor,
    middleHandle,
    lowerHandle,
    leftFoot,
    rightFoot,
  )

  analyzer.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['particle-analyzer']
  })

  return analyzer
}

// 气体分析仪
async function createGasAnalyzer(x: number) {
  const analyzer = new THREE.Group()
  analyzer.name = 'gas-analyzer'
  analyzer.userData.kind = 'device'
  analyzer.userData.deviceInfo = deviceInfos['gas-analyzer']

  const z = -1.18
  const frontZ = z + 0.161
  const detailZ = z + 0.162
  const body = createBox('gas-analyzer-body', [0.76, 1.48, 0.32], [x, 0.82, z], 0xf4f7f8)
  body.receiveShadow = false
  const headerY = 1.485
  const { header, headerLabel } = createDeviceNameplate(
    'gas-analyzer-header',
    'gas-analyzer-header-label',
    '气体分析仪',
    x,
    headerY,
    frontZ,
    detailZ,
  )
  const topCap = createBox(
    'gas-analyzer-top-cap',
    [0.32, 0.12, 0.18],
    [x - 0.22, 1.62, z],
    0x27323c,
  )
  const topLight = createBox(
    'gas-analyzer-top-light',
    [0.16, 0.04, 0.04],
    [x - 0.22, 1.6, z + 0.1],
    0x22c55e,
  )
  const leftFoot = createBox(
    'gas-analyzer-left-foot',
    [0.08, 0.08, 0.08],
    [x - 0.28, 0.04, z + 0.08],
    0x7b8790,
  )
  const rightFoot = createBox(
    'gas-analyzer-right-foot',
    [0.08, 0.08, 0.08],
    [x + 0.28, 0.04, z + 0.08],
    0x7b8790,
  )

  analyzer.add(body, header, headerLabel, topCap, topLight, leftFoot, rightFoot)

  const layout = getAnalyzerBodyLayoutMetrics(headerY)
  const offlineStatus = deviceInfos['gas-analyzer'].status

  const screenLayouts: {
    name: string
    height: number
    data: GasAnalyzerScreenData
  }[] = [
    {
      name: 'gas-analyzer-screen-so2',
      height: layout.singlePanelHeight,
      data: {
        status: offlineStatus,
        layout: 'single',
        name: 'SO₂',
        value: '4',
        unit: 'ug/m³',
      },
    },
    {
      name: 'gas-analyzer-screen-nox',
      height: layout.noxPanelHeight,
      data: {
        status: offlineStatus,
        layout: 'nox',
        rows: [
          { name: 'NOₓ', value: '13', unit: 'ug/m³' },
          { name: 'NO₂', value: '13', unit: 'ug/m³' },
          { name: 'NO', value: '0', unit: 'ug/m³' },
        ],
      },
    },
    {
      name: 'gas-analyzer-screen-co',
      height: layout.singlePanelHeight,
      data: {
        status: offlineStatus,
        layout: 'single',
        name: 'CO',
        value: '1',
        unit: 'mg/m³',
      },
    },
    {
      name: 'gas-analyzer-screen-o3',
      height: layout.singlePanelHeight,
      data: {
        status: offlineStatus,
        layout: 'single',
        name: 'O₃',
        value: '146',
        unit: 'ug/m³',
      },
    },
  ]

  let nextTop = layout.screenAreaTop
  for (const { name, height, data } of screenLayouts) {
    const centerY = nextTop - height / 2
    const panel = await createGasAnalyzerScreenPanel(
      name,
      [layout.panelWidth, height],
      [x, centerY, frontZ],
      data,
    )
    analyzer.add(panel)
    nextTop -= height + layout.panelGap
  }

  analyzer.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['gas-analyzer']
  })

  return analyzer
}

// 其他仪器
async function createOtherAnalyzer(x: number) {
  const analyzer = new THREE.Group()
  analyzer.name = 'other-analyzer'
  analyzer.userData.kind = 'device'
  analyzer.userData.deviceInfo = deviceInfos['other-analyzer']

  const z = -1.18
  const frontZ = z + 0.161
  const detailZ = z + 0.162
  const body = createBox('other-analyzer-body', [0.76, 1.48, 0.32], [x, 0.82, z], 0xf4f7f8)
  body.receiveShadow = false
  const headerY = 1.485
  const { header, headerLabel } = createDeviceNameplate(
    'other-analyzer-header',
    'other-analyzer-header-label',
    '其他',
    x,
    headerY,
    frontZ,
    detailZ,
  )
  const leftFoot = createBox(
    'other-analyzer-left-foot',
    [0.08, 0.08, 0.08],
    [x - 0.28, 0.04, z + 0.08],
    0x7b8790,
  )
  const rightFoot = createBox(
    'other-analyzer-right-foot',
    [0.08, 0.08, 0.08],
    [x + 0.28, 0.04, z + 0.08],
    0x7b8790,
  )

  const layout = getAnalyzerBodyLayoutMetrics(headerY)
  const screenHeight = layout.singlePanelHeight
  const screenCenterY = layout.screenAreaTop - screenHeight / 2
  const offlineStatus = deviceInfos['other-analyzer'].status
  const screen = await createGasAnalyzerScreenPanel(
    'other-analyzer-screen-pm10',
    [layout.panelWidth, screenHeight],
    [x, screenCenterY, frontZ],
    {
      status: offlineStatus,
      layout: 'single',
      name: 'PM₁₀',
      value: '--',
      unit: 'ug/m³',
    },
  )

  const chassisAreaTop =
    layout.screenAreaTop - screenHeight - analyzerBodyLayout.chassisGap
  const { sectionHeight, centers } = getStackedSectionCenters(
    chassisAreaTop,
    layout.screenAreaBottom,
    2,
    analyzerBodyLayout.chassisSectionGap,
  )
  const chassisPanelWidth = analyzerBodyLayout.chassisPanelWidth
  const upperCenterY = centers[0] ?? layout.screenAreaBottom
  const lowerCenterY = centers[1] ?? layout.screenAreaBottom
  const handleHeight = Math.min(0.12, sectionHeight * 0.38)

  const upperDoor = createPanelWithBorder(
    'other-analyzer-upper-door',
    [chassisPanelWidth, sectionHeight],
    [x, upperCenterY, frontZ],
    0xe8ebef,
  )
  const lowerDoor = createPanelWithBorder(
    'other-analyzer-lower-door',
    [chassisPanelWidth, sectionHeight],
    [x, lowerCenterY, frontZ],
    0xe8ebef,
  )
  const upperHandle = createFlatPanel(
    'other-analyzer-upper-handle',
    [0.04, handleHeight],
    [x - 0.28, upperCenterY, detailZ],
    0x9aa5ad,
  )
  const lowerHandle = createFlatPanel(
    'other-analyzer-lower-handle',
    [0.04, handleHeight],
    [x - 0.28, lowerCenterY, detailZ],
    0x9aa5ad,
  )

  analyzer.add(
    body,
    header,
    headerLabel,
    screen,
    upperDoor,
    lowerDoor,
    upperHandle,
    lowerHandle,
    leftFoot,
    rightFoot,
  )

  analyzer.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['other-analyzer']
  })

  return analyzer
}

// 构建 内部场景
async function buildInsideScene() {
  clearScene()
  scene.background = new THREE.Color(0xeef4f8)

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 3.4),
    new THREE.MeshStandardMaterial({ color: 0xc9d0d2, roughness: 0.85 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)

  const backWall = createBox('back-wall', [7.4, 2.8, 0.12], [0, 1.4, -1.7], 0x94bae1)
  const leftWall = createBox('left-wall', [0.12, 2.8, 3.4], [-3.7, 1.4, 0], 0x94bae1)
  const rightWall = createBox('right-wall', [0.12, 2.8, 3.4], [3.7, 1.4, 0], 0x94bae1)
  scene.add(backWall, leftWall, rightWall)

  const leftAirConditioner = createAirConditioner('air-conditioner-1', -1.6)
  const rightAirConditioner = createAirConditioner('air-conditioner-2', 1.6)
  const exhaustFan = createExhaustFan()
  const gasCylinders = createGasCylinders()
  const qualityControlUnit = createQualityControlUnit(0.35)
  const particleAnalyzer = await createParticleAnalyzer(1.2)
  const gasAnalyzer = await createGasAnalyzer(2.05)
  const otherAnalyzer = await createOtherAnalyzer(2.9)
  const gasLeakScreen = createDeviceScreen('gas-leak-screen', -1.6)
  const temperatureHumidityScreen = createDeviceScreen('temperature-humidity-screen', 1.6)
  scene.add(
    leftAirConditioner,
    rightAirConditioner,
    exhaustFan,
    gasCylinders,
    qualityControlUnit,
    particleAnalyzer,
    gasAnalyzer,
    otherAnalyzer,
    gasLeakScreen,
    temperatureHumidityScreen,
  )
  clickableObjects.push(
    leftAirConditioner,
    rightAirConditioner,
    exhaustFan,
    gasCylinders,
    qualityControlUnit,
    particleAnalyzer,
    gasAnalyzer,
    otherAnalyzer,
    gasLeakScreen,
    temperatureHumidityScreen,
  )

  applyCameraView('inside')
}

function enterInside() {
  saveCurrentCameraView()
  viewMode.value = 'inside'
  selectedDevice.value = null
  void buildInsideScene()
}

function enterOutside() {
  saveCurrentCameraView()
  viewMode.value = 'outside'
  selectedDevice.value = null
  buildOutsideScene()
}

function onPointerDown(event: PointerEvent) {
  pointerDownPosition = new THREE.Vector2(event.clientX, event.clientY)
}

function onSceneClick(event: MouseEvent) {
  if (!viewport.value) return

  if (pointerDownPosition) {
    const pointerUpPosition = new THREE.Vector2(event.clientX, event.clientY)
    const moveDistance = pointerDownPosition.distanceTo(pointerUpPosition)
    pointerDownPosition = null

    if (moveDistance > clickMoveThreshold) return
  }

  const bounds = viewport.value.getBoundingClientRect()
  const pointer = new THREE.Vector2(
    ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
    -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
  )
  const raycaster = new THREE.Raycaster()
  raycaster.setFromCamera(pointer, camera)

  const hits = raycaster.intersectObjects(clickableObjects, true)
  const kind = hits[0]?.object.userData.kind

  if (kind === 'station') {
    enterInside()
  }

  if (kind === 'device') {
    selectedDevice.value = hits[0]?.object.userData.deviceInfo ?? null
  }
}

function resizeRenderer() {
  if (!viewport.value) return

  const width = viewport.value.clientWidth
  const height = viewport.value.clientHeight
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
}

function animate() {
  controls.update()
  renderer.render(scene, camera)
  animationId = requestAnimationFrame(animate)
}

function initScene() {
  if (!viewport.value) return

  if (typeof WebGLRenderingContext === 'undefined') {
    webglUnavailable.value = true
    return
  }

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: import.meta.env.DEV,
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.outputColorSpace = THREE.SRGBColorSpace
  viewport.value.appendChild(renderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.maxPolarAngle = Math.PI / 2.05
  controls.minDistance = 2.5
  controls.maxDistance = 12

  domTextureMount = document.createElement('div')
  domTextureMount.className = 'dom-texture-mount'
  domTextureMount.setAttribute('aria-hidden', 'true')
  viewport.value.appendChild(domTextureMount)

  viewport.value.addEventListener('pointerdown', onPointerDown)
  viewport.value.addEventListener('click', onSceneClick)
  resizeObserver = new ResizeObserver(resizeRenderer)
  resizeObserver.observe(viewport.value)

  void buildInsideScene().then(() => {
    resizeRenderer()
  })
  animate()
}

onMounted(initScene)

onBeforeUnmount(() => {
  cancelAnimationFrame(animationId)
  resizeObserver?.disconnect()
  viewport.value?.removeEventListener('pointerdown', onPointerDown)
  viewport.value?.removeEventListener('click', onSceneClick)
  controls?.dispose()
  renderer?.dispose()
  domTextureMount?.remove()
})
</script>

<template>
  <main class="app-shell">
    <section class="scene-frame" aria-label="站房三维白模">
      <div ref="viewport" class="scene-viewport">
        <div v-if="webglUnavailable" class="webgl-fallback">当前环境不支持 WebGL</div>
      </div>

      <header class="scene-header">
        <div>
          <p class="eyebrow">Station Twin MVP</p>
          <h1>{{ sceneTitle }}</h1>
        </div>
        <button
          v-if="viewMode === 'outside'"
          class="ghost-button"
          type="button"
          @click="enterInside"
        >
          进入内部
        </button>
        <button v-else class="ghost-button" type="button" @click="enterOutside">返回外部</button>
      </header>

      <aside v-if="selectedDevice" class="device-panel" aria-label="设备信息">
        <p class="panel-kicker">设备</p>
        <h2>{{ selectedDevice.name }}</h2>
        <dl>
          <div>
            <dt>状态</dt>
            <dd>{{ selectedDevice.status }}</dd>
          </div>
          <div>
            <dt>温度</dt>
            <dd>{{ selectedDevice.temperature }}</dd>
          </div>
        </dl>
      </aside>
    </section>
  </main>
</template>

<style scoped>
:global(*) {
  box-sizing: border-box;
}

:global(body) {
  margin: 0;
  min-width: 320px;
  background: #18202a;
  color: #16212d;
  font-family:
    Inter,
    ui-sans-serif,
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    sans-serif;
}

:global(button) {
  font: inherit;
}

.app-shell {
  min-height: 100vh;
  background: #18202a;
}

.scene-frame {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
}

.scene-viewport {
  position: absolute;
  inset: 0;
  cursor: grab;
}

.scene-viewport:active {
  cursor: grabbing;
}

.scene-viewport :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
}

:global(.dom-texture-mount) {
  position: absolute;
  left: -10000px;
  top: 0;
  width: 1px;
  height: 1px;
  overflow: hidden;
  pointer-events: none;
  visibility: hidden;
}

.scene-header {
  position: absolute;
  top: 20px;
  left: 20px;
  right: 20px;
  z-index: 2;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  pointer-events: none;
}

.scene-header > * {
  pointer-events: auto;
}

.eyebrow,
.panel-kicker {
  margin: 0 0 6px;
  color: #587082;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: uppercase;
}

h1,
h2 {
  margin: 0;
  letter-spacing: 0;
}

h1 {
  color: #16212d;
  font-size: clamp(28px, 5vw, 52px);
  line-height: 1;
}

h2 {
  color: #17212b;
  font-size: 20px;
  line-height: 1.2;
}

.ghost-button {
  min-height: 40px;
  border: 1px solid rgba(22, 33, 45, 0.24);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.78);
  color: #17212b;
  cursor: pointer;
  padding: 0 14px;
}

.ghost-button:hover {
  background: #ffffff;
}

.device-panel {
  position: absolute;
  top: 96px;
  right: 20px;
  z-index: 2;
  width: min(280px, calc(100vw - 40px));
  border: 1px solid rgba(22, 33, 45, 0.12);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.86);
  box-shadow: 0 18px 48px rgba(14, 24, 34, 0.16);
  padding: 16px;
}

dl {
  display: grid;
  gap: 10px;
  margin: 16px 0 0;
}

dl div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-top: 1px solid rgba(22, 33, 45, 0.12);
  padding-top: 10px;
}

dt {
  color: #587082;
  font-size: 13px;
}

dd {
  margin: 0;
  color: #17212b;
  font-size: 14px;
  font-weight: 700;
}

.webgl-fallback {
  display: grid;
  min-height: 100vh;
  place-items: center;
  background: #eef4f8;
  color: #17212d;
  font-size: 16px;
}

:global(.gas-analyzer-screen) {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 8px 10px;
  border-radius: 2px;
  background: #e2e2e2;
  color: #333;
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
  line-height: 1.2;
  pointer-events: none;
  user-select: none;
  overflow: hidden;
  backface-visibility: hidden;
}

:global(.gas-analyzer-screen__header) {
  flex-shrink: 0;
  margin-bottom: 6px;
  color: #666;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
}

:global(.gas-analyzer-screen__body) {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  width: 100%;
  min-height: 0;
}

:global(.gas-analyzer-screen__footer) {
  flex-shrink: 0;
  margin-top: 6px;
  color: #333;
  font-size: 12px;
  text-align: right;
}

:global(.gas-analyzer-screen__value) {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8px;
}

:global(.gas-analyzer-screen__value .factor-name) {
  font-size: 16px;
  font-weight: 500;
}

:global(.gas-analyzer-screen__value .factor-value) {
  font-size: 28px;
  font-weight: 600;
}

:global(.gas-analyzer-screen__nox-rows) {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}

:global(.gas-analyzer-screen__nox-row) {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

:global(.gas-analyzer-screen__nox-row .factor-name) {
  width: 48px;
  font-size: 16px;
  font-weight: 500;
}

:global(.gas-analyzer-screen__nox-row .factor-value) {
  flex: 1;
  font-size: 22px;
  font-weight: 600;
  text-align: center;
}

:global(.gas-analyzer-screen__nox-row .unit) {
  font-size: 14px;
  text-align: right;
}

@media (max-width: 640px) {
  .scene-header {
    top: 14px;
    left: 14px;
    right: 14px;
  }

  .device-panel {
    top: auto;
    right: 14px;
    bottom: 14px;
    left: 14px;
    width: auto;
  }
}
</style>
