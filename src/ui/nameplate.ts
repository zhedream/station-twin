import * as THREE from 'three'
import { createPanelWithBorder } from './panel-factory'
import { deviceNameplateLayout } from '../utils/layout'

/**
 * 获取设备铭牌纹理参数
 */
function getDeviceNameplateTextureMetrics(panelSize = deviceNameplateLayout.panelSize) {
  const [worldWidth, worldHeight] = panelSize
  const dpr = Math.min(window.devicePixelRatio || 1, 2)
  const PIXELS_PER_UNIT = 1024
  const logicalWidth = Math.round(worldWidth * PIXELS_PER_UNIT)
  const logicalHeight = Math.round(worldHeight * PIXELS_PER_UNIT)

  return {
    logicalWidth,
    logicalHeight,
    canvasWidth: logicalWidth * dpr,
    canvasHeight: logicalHeight * dpr,
    dpr,
  }
}

/**
 * 创建设备铭牌标签
 */
export function createDeviceNameplateLabel(
  name: string,
  text: string,
  position: [number, number, number],
  panelSize: [number, number] = deviceNameplateLayout.panelSize,
) {
  const metrics = getDeviceNameplateTextureMetrics(panelSize)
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
    } while (fontSize > minFontSize && context.measureText(text).width > maxTextWidth)

    context.fillText(text, metrics.logicalWidth / 2, metrics.logicalHeight / 2)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(...panelSize),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthTest: true }),
  )
  mesh.name = name
  mesh.position.set(...position)
  mesh.renderOrder = 1
  return mesh
}

/**
 * 创建设备铭牌（背景+文字）
 */
export function createDeviceNameplate(
  panelName: string,
  labelName: string,
  title: string,
  x: number,
  headerY: number,
  frontZ: number,
  detailZ: number,
  panelSize: [number, number] = deviceNameplateLayout.panelSize,
) {
  const header = createPanelWithBorder(panelName, panelSize, [x, headerY, frontZ], 0xffffff)
  const headerLabel = createDeviceNameplateLabel(labelName, title, [x, headerY, detailZ], panelSize)
  return { header, headerLabel }
}
