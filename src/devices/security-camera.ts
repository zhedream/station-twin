import * as THREE from 'three'
import { createBox } from '../materials'
import type { DeviceId, DeviceInfoMap } from '../types/device'

const BODY_COLOR = 0xf5f7f8
const DOME_COLOR = 0xffffff
const LENS_COLOR = 0x0e1218
const LENS_RING_COLOR = 0x1a2330
const CEILING_Y = 2.78

/**
 * 创建半球形 PTZ 监控摄像头（天花板吊装）
 * @param id 摄像头 ID
 * @param x X 轴位置
 * @param z Z 轴位置
 * @param deviceInfos 设备信息映射
 * @returns 监控摄像头模型组
 */
export function createSecurityCamera(
  id: Extract<DeviceId, 'security-camera-1' | 'security-camera-2'>,
  x: number,
  z: number,
  deviceInfos: DeviceInfoMap,
): THREE.Group {
  const camera = new THREE.Group()
  camera.name = id
  camera.userData.kind = 'device'
  camera.userData.deviceInfo = deviceInfos[id]

  const y = CEILING_Y
  const bodyMat = new THREE.MeshStandardMaterial({
    color: BODY_COLOR,
    roughness: 0.55,
    metalness: 0.06,
  })
  const domeMat = new THREE.MeshStandardMaterial({
    color: DOME_COLOR,
    roughness: 0.32,
    metalness: 0.1,
  })

  // 天花板方形安装底座
  const mountPlate = createBox(`${id}-mount`, [0.13, 0.018, 0.13], [x, y, z], BODY_COLOR)

  // 短颈柱
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.04, 24), bodyMat)
  neck.name = `${id}-neck`
  neck.position.set(x, y - 0.028, z)

  // 上半球外壳
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.072, 36, 22, 0, Math.PI * 2, 0, Math.PI / 2),
    domeMat,
  )
  dome.name = `${id}-dome`
  dome.rotation.x = Math.PI
  dome.position.set(x, y - 0.07, z)

  // 云台衔接环
  const joint = new THREE.Mesh(
    new THREE.TorusGeometry(0.032, 0.006, 10, 28),
    new THREE.MeshStandardMaterial({ color: 0xd8dde3, roughness: 0.5, metalness: 0.15 }),
  )
  joint.name = `${id}-joint`
  joint.rotation.x = Math.PI / 2
  joint.position.set(x, y - 0.105, z)

  // 下部镜头模组（白色方圆壳体，略朝前下）
  const head = new THREE.Group()
  head.name = `${id}-head`
  head.position.set(x, y - 0.128, z)
  head.rotation.x = -0.35

  const housing = new THREE.Mesh(
    new THREE.BoxGeometry(0.055, 0.048, 0.05),
    bodyMat,
  )
  housing.name = `${id}-housing`
  // 圆角感：前后盖用圆柱补形
  const housingFront = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.024, 0.05, 24),
    bodyMat,
  )
  housingFront.name = `${id}-housing-front`
  housingFront.rotation.z = Math.PI / 2
  housingFront.position.set(0, 0, 0.01)

  // 镜头外圈
  const lensRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.016, 0.0035, 10, 28),
    new THREE.MeshStandardMaterial({ color: LENS_RING_COLOR, roughness: 0.35, metalness: 0.35 }),
  )
  lensRing.name = `${id}-lens-ring`
  lensRing.position.set(0, 0, 0.028)

  // 深色镜头玻璃
  const lens = new THREE.Mesh(
    new THREE.CircleGeometry(0.015, 32),
    new THREE.MeshStandardMaterial({
      color: LENS_COLOR,
      roughness: 0.15,
      metalness: 0.65,
    }),
  )
  lens.name = `${id}-lens`
  lens.position.set(0, 0, 0.029)

  // 镜头同心高光环
  const lensHighlight = new THREE.Mesh(
    new THREE.RingGeometry(0.006, 0.01, 24),
    new THREE.MeshBasicMaterial({ color: 0x2a3545, side: THREE.DoubleSide }),
  )
  lensHighlight.name = `${id}-lens-highlight`
  lensHighlight.position.set(0, 0, 0.03)

  head.add(housing, housingFront, lensRing, lens, lensHighlight)

  camera.add(mountPlate, neck, dome, joint, head)

  camera.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos[id]
  })

  return camera
}
