import * as THREE from 'three'
import { createBox } from '../materials'
import { createFlatPanel } from '../ui/panel-factory'
import type { DeviceInfoMap } from '../types/device'

interface PhaseMetric {
  phase: 'A相' | 'B相' | 'C相'
  current: string
  voltage: string
}

const DEFAULT_PHASE_METRICS: PhaseMetric[] = [
  { phase: 'A相', current: '5.3A', voltage: '226.7V' },
  { phase: 'B相', current: '8.6A', voltage: '223.1V' },
  { phase: 'C相', current: '0.0A', voltage: '235.3V' },
]

/** 设备整体缩放（2 倍便于查看屏幕内容） */
const SIZE_SCALE = 2
/** 宽度额外加宽（高度不变，加宽屏幕横向空间） */
const WIDTH_SCALE = 1.75

/** 正面布局比例：屏幕尽量占满机身宽度，减少两列数据拥挤感 */
const LAYOUT = {
  iconWidthRatio: 0.12,
  iconOffsetXRatio: 0.42,
  screenWidthRatio: 0.84,
  screenOffsetXRatio: 0.04,
} as const

/** 壁挂款基准尺寸（米）：宽 96mm × 2 × 1.35，高/深 96/75mm × 2 */
const BASE_WIDTH = 0.096 * SIZE_SCALE * WIDTH_SCALE
const BASE_HEIGHT = 0.096 * SIZE_SCALE
const BASE_DEPTH = 0.075 * SIZE_SCALE

/** 正面 overlay 相对机身前表面的 Z 抬升量（米），避免与 Box 共面闪烁 */
const OVERLAY_Z = {
  icon: 0.002 * SIZE_SCALE,
  screen: 0.003 * SIZE_SCALE,
} as const

/**
 * 配置贴面 overlay 材质，减少深度缓冲竞争
 */
function applyOverlayMaterial(material: THREE.MeshBasicMaterial) {
  material.depthWrite = false
  material.polygonOffset = true
  material.polygonOffsetFactor = -1
  material.polygonOffsetUnits = -1
}

/**
 * 创建占位屏幕（Canvas 渲染失败时使用）
 */
function createFallbackScreenMesh(
  name: string,
  size: [number, number],
  position: [number, number, number],
) {
  const material = new THREE.MeshBasicMaterial({ color: 0x0b1220 })
  applyOverlayMaterial(material)

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), material)
  mesh.name = name
  mesh.position.set(...position)
  mesh.renderOrder = 2
  return mesh
}

/**
 * 创建三相监测屏幕纹理
 * @param name 面板名称
 * @param size 面板尺寸 [宽, 高]
 * @param position 面板位置 [x, y, z]
 * @param metrics 三相电流/电压数据
 */
function createMonitorScreenMesh(
  name: string,
  size: [number, number],
  position: [number, number, number],
  metrics: PhaseMetric[],
) {
  const [panelWidth, panelHeight] = size
  if (panelWidth <= 0 || panelHeight <= 0 || metrics.length === 0) {
    return createFallbackScreenMesh(name, size, position)
  }

  const canvas = document.createElement('canvas')
  // 以高度为基准固定 Canvas 纵向分辨率，加宽屏幕时只扩展横向像素，字体大小保持不变
  const logicalHeight = 1024
  const logicalWidth = Math.round(logicalHeight * (panelWidth / panelHeight))
  canvas.width = logicalWidth
  canvas.height = logicalHeight

  const context = canvas.getContext('2d')
  if (!context) {
    return createFallbackScreenMesh(name, size, position)
  }

  context.fillStyle = '#0b1220'
  context.fillRect(0, 0, logicalWidth, logicalHeight)

  const headerHeight = logicalHeight * 0.18
  context.fillStyle = '#102033'
  context.fillRect(0, 0, logicalWidth, headerHeight)

  // 顶部状态灯与「市电」标题绘制在屏幕纹理内，避免额外 3D 圆片与屏幕共面闪烁
  context.fillStyle = '#22c55e'
  context.beginPath()
  context.arc(logicalWidth * 0.1, headerHeight * 0.5, logicalHeight * 0.045, 0, Math.PI * 2)
  context.fill()

  context.fillStyle = '#22c55e'
  context.font = `600 ${Math.round(headerHeight * 0.42)}px "Microsoft YaHei", "PingFang SC", sans-serif`
  context.textAlign = 'left'
  context.textBaseline = 'middle'
  context.fillText('市电', logicalWidth * 0.16, headerHeight * 0.5)

  const bodyTop = headerHeight + logicalHeight * 0.06
  const rowHeight = (logicalHeight - bodyTop - logicalHeight * 0.05) / metrics.length
  const fontSize = Math.round(rowHeight * 0.48)
  context.font = `600 ${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`

  // 两列显示：左列电流，右列电压，避免 6 行文本在小屏上拥挤
  metrics.forEach((metric, index) => {
    const y = bodyTop + rowHeight * (index + 0.5)

    context.fillStyle = '#34d399'
    context.textAlign = 'left'
    context.fillText(`${metric.phase}: ${metric.current}`, logicalWidth * 0.08, y)

    context.textAlign = 'right'
    context.fillText(`${metric.phase}: ${metric.voltage}`, logicalWidth * 0.92, y)
  })

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = false

  const material = new THREE.MeshBasicMaterial({
    map: texture,
    depthTest: true,
  })
  applyOverlayMaterial(material)

  const mesh = new THREE.Mesh(new THREE.PlaneGeometry(...size), material)
  mesh.name = name
  mesh.position.set(...position)
  mesh.renderOrder = 2
  return mesh
}

/**
 * 创建三相市电监测模块（96×96×75 mm 基准，默认 2 倍显示）
 * @param x - X 轴位置
 * @param y - Y 轴位置（挂墙高度）
 * @param deviceInfos - 设备信息映射
 * @returns Three.js Group 对象
 */
export function createMainsPowerMonitor(
  x: number,
  y: number,
  deviceInfos: DeviceInfoMap,
): THREE.Group {
  const unit = new THREE.Group()
  unit.name = 'mains-power-monitor'
  unit.userData.kind = 'device'
  unit.userData.deviceInfo = deviceInfos['mains-power-monitor']

  const width = BASE_WIDTH
  const height = BASE_HEIGHT
  const depth = BASE_DEPTH
  const centerZ = -1.62 - depth / 2
  const bodyFrontZ = centerZ + depth / 2

  const body = createBox(
    'mains-power-monitor-body',
    [width, height, depth],
    [x, y, centerZ],
    0xf0f2f5,
  )
  body.receiveShadow = false

  // 正面分层：图标区靠左，屏幕区尽量占满剩余宽度
  const iconWidth = width * LAYOUT.iconWidthRatio
  const iconHeight = height * 0.2
  const iconCenterX = x - width * LAYOUT.iconOffsetXRatio
  const screenWidth = width * LAYOUT.screenWidthRatio
  const screenHeight = height * 0.84
  const screenCenterX = x + width * LAYOUT.screenOffsetXRatio

  const iconPanel = createFlatPanel(
    'mains-power-monitor-icon',
    [iconWidth, iconHeight],
    [iconCenterX, y - height * 0.02, bodyFrontZ + OVERLAY_Z.icon],
    0xd7dde3,
  )
  applyOverlayMaterial(iconPanel.material as THREE.MeshBasicMaterial)
  iconPanel.renderOrder = 1

  const screen = createMonitorScreenMesh(
    'mains-power-monitor-screen',
    [screenWidth, screenHeight],
    [screenCenterX, y - height * 0.01, bodyFrontZ + OVERLAY_Z.screen],
    DEFAULT_PHASE_METRICS,
  )

  unit.add(body, iconPanel, screen)

  unit.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['mains-power-monitor']
  })

  return unit
}
