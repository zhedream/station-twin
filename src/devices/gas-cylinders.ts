import * as THREE from 'three'
import { createBox } from '../materials'
import type { DeviceInfoMap } from '../types/device'

/**
 * 创建单个标气瓶
 * @param gasName 气体名称
 * @param x X轴位置
 * @param y Y轴位置
 * @param z Z轴位置
 * @param pressure 压力值（MPa）
 * @param screenColor 屏幕背景颜色（十六进制，如 0x4caf50）
 */
function createSingleGasCylinder(
  gasName: string,
  x: number,
  y: number,
  z: number,
  pressure: number = 5,
  screenColor: number = 0x4caf50, // 默认绿色
) {
  const cylinder = new THREE.Group()
  cylinder.name = `gas-cylinder-${gasName}`

  const cylinderHeight = 0.58
  const cylinderRadius = 0.065

  // 气瓶主体 - 浅灰色，降低金属度避免过暗
  const bodyGeometry = new THREE.CylinderGeometry(
    cylinderRadius,
    cylinderRadius,
    cylinderHeight,
    32,
  )
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0xd0d5da, // 更亮的浅灰色
    roughness: 0.4, // 中等粗糙度
    metalness: 0.5, // 降低金属度，避免在暗处显示太黑
  })
  const body = new THREE.Mesh(bodyGeometry, bodyMaterial)
  body.position.set(x, y + cylinderHeight / 2, z)
  cylinder.add(body)

  // 瓶颈部分 - 增加弧度曲线，收窄更明显
  const neckHeight = 0.08 // 加长瓶颈，让它可见
  const neckTopRadius = 0.022 // 顶部半径缩小，增加弧度曲线
  const neckGeometry = new THREE.CylinderGeometry(neckTopRadius, cylinderRadius, neckHeight, 32)
  const neck = new THREE.Mesh(neckGeometry, bodyMaterial)
  neck.position.set(x, y + cylinderHeight + neckHeight / 2, z)
  cylinder.add(neck)

  // 顶部圆形屏幕组 - 美化设计
  const screenGroup = new THREE.Group()
  const screenRadius = cylinderRadius + 0.015 // 保持原来的大小
  const tiltAngle = Math.PI * 0.3 // 向前倾斜的仰角

  // 外圈金属边框 - 银灰色
  const frameOuterRadius = screenRadius
  const frameInnerRadius = screenRadius - 0.008
  const frameThickness = 0.006
  const frameGeometry = new THREE.CylinderGeometry(
    frameOuterRadius,
    frameOuterRadius,
    frameThickness,
    32,
  )
  const frameMaterial = new THREE.MeshStandardMaterial({
    color: 0xb0b8c0,
    roughness: 0.7, // 增加粗糙度，减少镜面反射
    metalness: 0.6, // 稍微降低金属度
  })
  const frame = new THREE.Mesh(frameGeometry, frameMaterial)
  screenGroup.add(frame)

  // 屏幕显示区域 - 带文字的圆形纹理
  const screenDisplayRadius = frameInnerRadius - 0.002

  // 创建圆形屏幕纹理，带压力数值
  const screenCanvas = document.createElement('canvas')
  const screenContext = screenCanvas.getContext('2d')!
  // 使用固定高分辨率，确保小物体纹理清晰
  const canvasSize = 2048
  screenCanvas.width = canvasSize
  screenCanvas.height = canvasSize

  // 开启抗锯齿和高质量渲染
  screenContext.imageSmoothingEnabled = true
  screenContext.imageSmoothingQuality = 'high'

  // 绘制圆形背景
  screenContext.fillStyle = `#${screenColor.toString(16).padStart(6, '0')}`
  screenContext.beginPath()
  screenContext.arc(canvasSize / 2, canvasSize / 2, canvasSize / 2, 0, Math.PI * 2)
  screenContext.fill()

  // 计算文字颜色：使用纯黑或纯白，确保最大对比度
  const r = (screenColor >> 16) & 0xff
  const g = (screenColor >> 8) & 0xff
  const b = screenColor & 0xff
  const brightness = (r * 299 + g * 587 + b * 114) / 1000
  const textColor = brightness > 128 ? '#000000' : '#ffffff'

  // 绘制压力数值 - 使用更清晰的字体渲染
  screenContext.fillStyle = textColor
  screenContext.font = 'bold 640px Arial'
  screenContext.textAlign = 'center'
  screenContext.textBaseline = 'middle'
  screenContext.fillText(pressure.toString(), canvasSize / 2, canvasSize / 2 - 160)

  // 绘制单位 MPa
  screenContext.font = 'bold 300px Arial'
  screenContext.fillText('MPa', canvasSize / 2, canvasSize / 2 + 280)

  const screenTexture = new THREE.CanvasTexture(screenCanvas)

  // 使用圆形平面几何体显示文字，避免变形
  const screenDisplayGeometry = new THREE.CircleGeometry(screenDisplayRadius, 32)
  const screenDisplayMaterial = new THREE.MeshStandardMaterial({
    map: screenTexture,
    roughness: 0.8,
    emissive: screenColor,
    emissiveIntensity: 0.3, // 轻微发光
  })
  const screenDisplay = new THREE.Mesh(screenDisplayGeometry, screenDisplayMaterial)
  screenDisplay.position.y = frameThickness / 2 + 0.001
  // 圆形平面默认朝向Y轴，需要旋转90度使其朝向Z轴
  screenDisplay.rotation.x = -Math.PI / 2
  screenGroup.add(screenDisplay)

  // 设置屏幕组的位置和旋转
  const screenY = y + cylinderHeight + neckHeight + frameThickness / 2 + 0.01
  const screenZOffset = Math.sin(tiltAngle) * screenRadius * 0.4
  screenGroup.position.set(x, screenY, z + screenZOffset)
  screenGroup.rotation.x = tiltAngle
  cylinder.add(screenGroup)

  // 移除旧的阀门代码，瓶颈已经替代了这个部分

  // 气瓶中部白色标签 - 弯曲贴合在圆柱表面
  const labelWidth = 0.11
  const labelHeight = 0.14

  // 创建弯曲的标签几何体，贴合圆柱表面
  const labelRadius = cylinderRadius + 0.001 // 略大于气瓶半径
  const labelArcAngle = labelWidth / labelRadius // 弧度角度
  const labelGeometry = new THREE.CylinderGeometry(
    labelRadius,
    labelRadius,
    labelHeight,
    32,
    1,
    true, // open ended
    -labelArcAngle / 2, // 起始角度，居中在正面 (Z轴正方向)
    labelArcAngle, // 弧度范围
  )

  // 创建带文字的纹理
  const canvas = document.createElement('canvas')
  const context = canvas.getContext('2d')!
  canvas.width = 256
  canvas.height = 256

  context.fillStyle = '#ffffff'
  context.fillRect(0, 0, canvas.width, canvas.height)

  context.fillStyle = '#000000'
  context.font = 'bold 80px Arial'
  context.textAlign = 'center'
  context.textBaseline = 'middle'
  context.fillText(gasName, canvas.width / 2, canvas.height / 2)

  const textTexture = new THREE.CanvasTexture(canvas)

  const labelMaterial = new THREE.MeshStandardMaterial({
    map: textTexture,
    roughness: 0.7,
  })

  const label = new THREE.Mesh(labelGeometry, labelMaterial)
  label.position.set(x, y + cylinderHeight * 0.35, z)
  cylinder.add(label)

  return cylinder
}

/**
 * 创建标气瓶组（三个气瓶）
 */
export function createGasCylinders(deviceInfos: DeviceInfoMap) {
  const group = new THREE.Group()
  group.name = 'gas-cylinders'
  group.userData.kind = 'device'
  group.userData.deviceInfo = deviceInfos['gas-cylinders']

  const baseX = -1.0
  const baseY = 0.0 // 完全贴地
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
  const pillarPositions: [number, number, number][] = [
    [baseX - 0.38, pillarY, baseZ - 0.11],
    [baseX + 0.38, pillarY, baseZ - 0.11],
    [baseX - 0.38, pillarY, baseZ + 0.11],
    [baseX + 0.38, pillarY, baseZ + 0.11],
  ]
  pillarPositions.forEach((pos, i) => {
    const pillar = createBox(
      `cylinder-frame-pillar-${i}`,
      [pillarWidth, pillarHeight, pillarWidth],
      pos,
      0xf0f4f7,
    )
    group.add(pillar)
  })

  // 三个气瓶的配置 - 从左到右: CO, SO2, NO
  // 压力值和颜色可以根据实际状态动态设置
  const cylinderConfigs = [
    { name: 'CO', x: baseX - spacing, pressure: 5, color: 0x4caf50 }, // 绿色
    { name: 'SO₂', x: baseX, pressure: 4.8, color: 0x4caf50 }, // 绿色
    { name: 'NO', x: baseX + spacing, pressure: 5.2, color: 0x4caf50 }, // 绿色
  ]

  // 气瓶从横梁顶部开始
  const cylinderStartY = baseY + beamHeight
  cylinderConfigs.forEach((config) => {
    const cylinder = createSingleGasCylinder(
      config.name,
      config.x,
      cylinderStartY,
      baseZ,
      config.pressure,
      config.color,
    )
    group.add(cylinder)
  })

  group.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['gas-cylinders']
  })

  return group
}
