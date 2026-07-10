import * as THREE from 'three'
import type { DeviceId, DeviceInfoMap } from '../types/device'

const BODY_COLOR = 0xd32f2f
const MOUNT_COLOR = 0xb0b6bd
const CEILING_Y = 2.78

/**
 * 创建天花板烟感（扁圆罐体 + 底部压力表）
 * @param id 烟感 ID
 * @param x X 轴位置
 * @param z Z 轴位置
 * @param deviceInfos 设备信息映射
 * @returns 烟感模型组
 */
export function createSmokeDetector(
  id: Extract<DeviceId, 'smoke-detector-1' | 'smoke-detector-2'>,
  x: number,
  z: number,
  deviceInfos: DeviceInfoMap,
): THREE.Group {
  const detector = new THREE.Group()
  detector.name = id
  detector.userData.kind = 'device'
  detector.userData.deviceInfo = deviceInfos[id]

  const y = CEILING_Y
  const bodyMat = new THREE.MeshStandardMaterial({
    color: BODY_COLOR,
    roughness: 0.28,
    metalness: 0.18,
  })

  // 天花板金属安装件
  const mount = new THREE.Mesh(
    new THREE.CylinderGeometry(0.018, 0.022, 0.035, 20),
    new THREE.MeshStandardMaterial({ color: MOUNT_COLOR, roughness: 0.45, metalness: 0.4 }),
  )
  mount.name = `${id}-mount`
  mount.position.set(x, y - 0.018, z)

  // 红色扁圆主体（UFO 形）
  const body = new THREE.Mesh(new THREE.SphereGeometry(0.09, 40, 28), bodyMat)
  body.name = `${id}-body`
  body.scale.set(1, 0.55, 1)
  body.position.set(x, y - 0.085, z)

  // 腰线缝
  const seam = new THREE.Mesh(
    new THREE.TorusGeometry(0.088, 0.0035, 8, 48),
    new THREE.MeshStandardMaterial({ color: 0xb71c1c, roughness: 0.4, metalness: 0.2 }),
  )
  seam.name = `${id}-seam`
  seam.rotation.x = Math.PI / 2
  seam.position.set(x, y - 0.085, z)

  // 底部压力表外壳
  const gaugeHousing = new THREE.Mesh(
    new THREE.CylinderGeometry(0.028, 0.03, 0.018, 24),
    new THREE.MeshStandardMaterial({ color: 0x9e9e9e, roughness: 0.4, metalness: 0.35 }),
  )
  gaugeHousing.name = `${id}-gauge-housing`
  gaugeHousing.position.set(x, y - 0.145, z)

  // 表盘
  const gaugeFace = new THREE.Mesh(
    new THREE.CircleGeometry(0.022, 32),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.55, metalness: 0.05 }),
  )
  gaugeFace.name = `${id}-gauge-face`
  gaugeFace.rotation.x = -Math.PI / 2
  gaugeFace.position.set(x, y - 0.155, z)

  // 表盘色带（绿区示意正常）
  const gaugeBand = new THREE.Mesh(
    new THREE.RingGeometry(0.014, 0.02, 32, 1, 0.4, 2.2),
    new THREE.MeshBasicMaterial({ color: 0x43a047, side: THREE.DoubleSide }),
  )
  gaugeBand.name = `${id}-gauge-band`
  gaugeBand.rotation.x = -Math.PI / 2
  gaugeBand.position.set(x, y - 0.156, z)

  // 指针
  const needle = new THREE.Mesh(
    new THREE.BoxGeometry(0.002, 0.001, 0.016),
    new THREE.MeshStandardMaterial({ color: 0x212121, roughness: 0.5 }),
  )
  needle.name = `${id}-needle`
  needle.position.set(x, y - 0.157, z - 0.004)
  needle.rotation.y = 0.35

  detector.add(mount, body, seam, gaugeHousing, gaugeFace, gaugeBand, needle)

  detector.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos[id]
  })

  return detector
}
