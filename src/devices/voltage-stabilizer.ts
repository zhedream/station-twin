import * as THREE from 'three'
import { createBox } from '../materials'
import { createFlatPanel } from '../ui/panel-factory'
import type { DeviceInfoMap } from '../types/device'

/**
 * 创建正面文字面板
 */
function createFrontTextPanel(
  name: string,
  text: string,
  size: [number, number],
  position: [number, number, number],
  fontSize = 48,
) {
  const [panelWidth, panelHeight] = size
  const canvas = document.createElement('canvas')
  const logicalWidth = 512
  const logicalHeight = Math.round((panelHeight / panelWidth) * logicalWidth)
  canvas.width = logicalWidth
  canvas.height = logicalHeight

  const context = canvas.getContext('2d')
  if (context) {
    context.clearRect(0, 0, logicalWidth, logicalHeight)
    context.fillStyle = '#111827'
    context.font = `600 ${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`
    context.textAlign = 'center'
    context.textBaseline = 'middle'
    context.fillText(text, logicalWidth / 2, logicalHeight / 2)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter

  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(...size),
    new THREE.MeshBasicMaterial({ map: texture, transparent: true, depthTest: true }),
  )
  mesh.name = name
  mesh.position.set(...position)
  return mesh
}

/**
 * 创建稳压电源设备模型（2KVA 单相，260×300×320 mm）
 * @param x - X 轴位置
 * @param deviceInfos - 设备信息映射
 * @returns Three.js Group 对象
 */
export function createVoltageStabilizer(
  x: number,
  deviceInfos: DeviceInfoMap,
): THREE.Group {
  const unit = new THREE.Group()
  unit.name = 'voltage-stabilizer'
  unit.userData.kind = 'device'
  unit.userData.deviceInfo = deviceInfos['voltage-stabilizer']

  const z = -1.18
  const frontZ = z + 0.151
  const detailZ = z + 0.152
  const width = 0.26
  const height = 0.32
  const depth = 0.3
  const bodyCenterY = height / 2

  const body = createBox(
    'voltage-stabilizer-body',
    [width, height, depth],
    [x, bodyCenterY, z],
    0xf2f4f6,
  )
  body.receiveShadow = false

  const screenWidth = width * 0.7
  const screenHeight = height * 0.42
  const screenY = bodyCenterY + height * 0.14

  const displayPanel = createFlatPanel(
    'voltage-stabilizer-display',
    [screenWidth, screenHeight],
    [x, screenY, frontZ],
    0x09b84f,
  )

  const labelPanel = createFrontTextPanel(
    'voltage-stabilizer-label',
    '交流稳压电源',
    [screenWidth, height * 0.1],
    [x, bodyCenterY - height * 0.18, detailZ],
    42,
  )

  unit.add(body, displayPanel, labelPanel)

  unit.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['voltage-stabilizer']
  })

  return unit
}
