import * as THREE from 'three'
import { createBox } from '../materials'
import type { DeviceInfoMap } from '../types/device'

/** 机身尺寸（米）：竖款壁挂门禁终端 */
const BODY_WIDTH = 0.18
const BODY_HEIGHT = 0.32
const BODY_DEPTH = 0.03

/** 挂墙中心高度（米） */
const MOUNT_HEIGHT = 1.35

/** 屏幕贴面相对机身前表面的抬升量（米），避免共面闪烁 */
const OVERLAY_Z = 0.002

/**
 * 创建门禁屏幕纹理（深色底 + 人脸识别圆环）
 * @param size 屏幕尺寸 [宽, 高]
 * @returns CanvasTexture，失败时返回 null
 */
function createAccessControlScreenTexture(size: [number, number]): THREE.CanvasTexture | null {
  const [panelWidth, panelHeight] = size
  if (panelWidth <= 0 || panelHeight <= 0) return null

  const canvas = document.createElement('canvas')
  // 以高度为基准固定纵向分辨率，横向像素随面板宽高比扩展
  const logicalHeight = 1024
  const logicalWidth = Math.round(logicalHeight * (panelWidth / panelHeight))
  canvas.width = logicalWidth
  canvas.height = logicalHeight

  const context = canvas.getContext('2d')
  if (!context) return null

  context.fillStyle = '#0b1220'
  context.fillRect(0, 0, logicalWidth, logicalHeight)

  // 顶部状态栏：绿色状态点 + 「门禁」标题
  const headerHeight = logicalHeight * 0.12
  context.fillStyle = '#102033'
  context.fillRect(0, 0, logicalWidth, headerHeight)

  context.fillStyle = '#22c55e'
  context.beginPath()
  context.arc(logicalWidth * 0.12, headerHeight * 0.5, logicalHeight * 0.028, 0, Math.PI * 2)
  context.fill()

  context.font = `600 ${Math.round(headerHeight * 0.45)}px "Microsoft YaHei", "PingFang SC", sans-serif`
  context.textAlign = 'left'
  context.textBaseline = 'middle'
  context.fillText('门禁', logicalWidth * 0.22, headerHeight * 0.5)

  // 中央人脸识别圆环（外环 + 内环 + 十字定位线）
  const ringCenterX = logicalWidth / 2
  const ringCenterY = logicalHeight * 0.45
  const ringRadius = logicalWidth * 0.3

  context.strokeStyle = '#38bdf8'
  context.lineWidth = logicalHeight * 0.012
  context.beginPath()
  context.arc(ringCenterX, ringCenterY, ringRadius, 0, Math.PI * 2)
  context.stroke()

  context.strokeStyle = '#1d4ed8'
  context.lineWidth = logicalHeight * 0.006
  context.beginPath()
  context.arc(ringCenterX, ringCenterY, ringRadius * 0.72, 0, Math.PI * 2)
  context.stroke()

  // 底部提示文字
  context.fillStyle = '#7dd3fc'
  context.font = `500 ${Math.round(logicalHeight * 0.042)}px "Microsoft YaHei", "PingFang SC", sans-serif`
  context.textAlign = 'center'
  context.fillText('请刷脸 / 刷卡通行', ringCenterX, logicalHeight * 0.82)

  context.fillStyle = '#22c55e'
  context.font = `500 ${Math.round(logicalHeight * 0.034)}px "Microsoft YaHei", "PingFang SC", sans-serif`
  context.fillText('门锁关闭 · 在线', ringCenterX, logicalHeight * 0.9)

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace
  texture.minFilter = THREE.LinearFilter
  texture.magFilter = THREE.LinearFilter
  texture.generateMipmaps = false
  return texture
}

/**
 * 创建门禁电子屏幕（右侧墙壁挂，屏幕朝向室内）
 * @param x - X 轴位置（右侧墙内表面附近）
 * @param z - Z 轴位置（靠墙前后位置）
 * @param deviceInfos - 设备信息映射
 * @returns Three.js Group 对象
 */
export function createAccessControl(
  x: number,
  z: number,
  deviceInfos: DeviceInfoMap,
): THREE.Group {
  const unit = new THREE.Group()
  unit.name = 'access-control'
  unit.userData.kind = 'device'
  unit.userData.deviceInfo = deviceInfos['access-control']

  // 机身（局部坐标：正面朝 +z，之后整体绕 Y 轴旋转朝向室内）
  const body = createBox(
    'access-control-body',
    [BODY_WIDTH, BODY_HEIGHT, BODY_DEPTH],
    [0, 0, 0],
    0xf0f2f5,
  )
  body.receiveShadow = false

  // 屏幕贴面（略小于机身正面）
  const screenWidth = BODY_WIDTH * 0.84
  const screenHeight = BODY_HEIGHT * 0.78
  const screenTexture = createAccessControlScreenTexture([screenWidth, screenHeight])
  const screenMaterial = new THREE.MeshBasicMaterial({
    map: screenTexture ?? null,
    color: screenTexture ? 0xffffff : 0x0b1220,
    depthWrite: false,
    polygonOffset: true,
    polygonOffsetFactor: -1,
    polygonOffsetUnits: -1,
  })
  const screen = new THREE.Mesh(new THREE.PlaneGeometry(screenWidth, screenHeight), screenMaterial)
  screen.name = 'access-control-screen'
  screen.position.set(0, BODY_HEIGHT * 0.04, BODY_DEPTH / 2 + OVERLAY_Z)
  screen.renderOrder = 2

  // 底部刷卡区指示灯
  const indicator = new THREE.Mesh(
    new THREE.CircleGeometry(BODY_WIDTH * 0.06, 24),
    new THREE.MeshBasicMaterial({ color: 0x22c55e }),
  )
  indicator.name = 'access-control-indicator'
  indicator.position.set(0, -BODY_HEIGHT * 0.42, BODY_DEPTH / 2 + OVERLAY_Z)

  unit.add(body, screen, indicator)

  // 挂载到右侧墙：绕 Y 轴旋转 -90°，使正面（局部 +z）朝向室内（-x 方向）
  unit.rotation.y = -Math.PI / 2
  unit.position.set(x, MOUNT_HEIGHT, z)

  unit.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['access-control']
  })

  return unit
}
