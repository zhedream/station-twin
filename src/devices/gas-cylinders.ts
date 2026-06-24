import * as THREE from 'three'
import { createBox } from '../materials'
import type { DeviceInfoMap } from '../types/device'

/**
 * 创建单个标气瓶
 */
function createSingleGasCylinder(gasName: string, x: number, y: number, z: number) {
  const cylinder = new THREE.Group()
  cylinder.name = `gas-cylinder-${gasName}`

  const cylinderHeight = 0.58
  const cylinderRadius = 0.065

  // 气瓶主体 - 浅灰色，降低金属度避免过暗
  const bodyGeometry = new THREE.CylinderGeometry(cylinderRadius, cylinderRadius, cylinderHeight, 32)
  const bodyMaterial = new THREE.MeshStandardMaterial({
    color: 0xd0d5da, // 更亮的浅灰色
    roughness: 0.4, // 中等粗糙度
    metalness: 0.5, // 降低金属度，避免在暗处显示太黑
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
  screen.rotation.x = Math.PI * 0.39 // 倾斜70度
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
  label.position.set(x, y + cylinderHeight * 0.35, z + cylinderRadius + 0.001) // 贴在正面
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
    const pillar = createBox(`cylinder-frame-pillar-${i}`, [pillarWidth, pillarHeight, pillarWidth], pos, 0xf0f4f7)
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
