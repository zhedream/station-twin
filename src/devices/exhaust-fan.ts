import * as THREE from 'three'
import { createBox } from '../materials'
import type { DeviceInfoMap } from '../types/device'

/**
 * 创建排风扇设备
 * @param deviceInfos 设备信息映射
 * @returns 排风扇模型组
 */
export function createExhaustFan(deviceInfos: DeviceInfoMap) {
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
    [0.42, 0.42, 0.08],
    [centerX, centerY, -1.62],
    0xfafafa,
  )

  // 圆形格栅边框 - 浅灰色
  const grillRing = new THREE.Mesh(
    new THREE.RingGeometry(0.17, 0.185, 64),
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

  // 扇叶形状 - 弧形扇叶
  const bladeShape = new THREE.Shape()
  bladeShape.moveTo(0, 0)
  bladeShape.lineTo(0.16, 0.025)
  bladeShape.quadraticCurveTo(0.135, 0.074, 0.037, 0.136)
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

  // 中心电机轴 - 圆柱体
  const hub = new THREE.Mesh(
    new THREE.CylinderGeometry(0.037, 0.037, 0.03, 24),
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
