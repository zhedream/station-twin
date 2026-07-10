import * as THREE from 'three'
import type { DeviceId, DeviceInfoMap } from '../types/device'

const BODY_COLOR = 0xd32f2f
const INNER_COLOR = 0x6a6f76
const CEILING_Y = 2.78

/**
 * 创建天花板声光报警器（圆柱底座 + 底部笼状格栅）
 * @param id 声光报警 ID
 * @param x X 轴位置
 * @param z Z 轴位置
 * @param deviceInfos 设备信息映射
 * @returns 声光报警模型组
 */
export function createSoundLightAlarm(
  id: Extract<DeviceId, 'sound-light-alarm'>,
  x: number,
  z: number,
  deviceInfos: DeviceInfoMap,
): THREE.Group {
  const alarm = new THREE.Group()
  alarm.name = id
  alarm.userData.kind = 'device'
  alarm.userData.deviceInfo = deviceInfos[id]

  const y = CEILING_Y
  const bodyMat = new THREE.MeshStandardMaterial({
    color: BODY_COLOR,
    roughness: 0.4,
    metalness: 0.12,
  })

  // 天花板贴合底座
  const mount = new THREE.Mesh(new THREE.CylinderGeometry(0.075, 0.075, 0.028, 40), bodyMat)
  mount.name = `${id}-mount`
  mount.position.set(x, y - 0.014, z)

  // 中段圆柱壳体
  const body = new THREE.Mesh(new THREE.CylinderGeometry(0.068, 0.062, 0.055, 40), bodyMat)
  body.name = `${id}-body`
  body.position.set(x, y - 0.055, z)

  // 底部收口环
  const collar = new THREE.Mesh(new THREE.CylinderGeometry(0.055, 0.048, 0.02, 32), bodyMat)
  collar.name = `${id}-collar`
  collar.position.set(x, y - 0.09, z)

  // 内部闪光/扬声器芯
  const inner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, 0.034, 0.05, 24),
    new THREE.MeshStandardMaterial({ color: INNER_COLOR, roughness: 0.5, metalness: 0.25 }),
  )
  inner.name = `${id}-inner`
  inner.position.set(x, y - 0.125, z)

  // 底部笼状竖肋
  const cage = new THREE.Group()
  cage.name = `${id}-cage`
  const ribCount = 12
  const ribMat = bodyMat
  for (let i = 0; i < ribCount; i++) {
    const angle = (i / ribCount) * Math.PI * 2
    const rib = new THREE.Mesh(new THREE.BoxGeometry(0.01, 0.055, 0.008), ribMat)
    rib.name = `${id}-rib-${i}`
    rib.position.set(x + Math.cos(angle) * 0.042, y - 0.125, z + Math.sin(angle) * 0.042)
    rib.rotation.y = -angle
    cage.add(rib)
  }

  // 笼底圆环
  const cageRing = new THREE.Mesh(
    new THREE.TorusGeometry(0.042, 0.005, 8, 32),
    bodyMat,
  )
  cageRing.name = `${id}-cage-ring`
  cageRing.rotation.x = Math.PI / 2
  cageRing.position.set(x, y - 0.152, z)

  alarm.add(mount, body, collar, inner, cage, cageRing)

  alarm.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos[id]
  })

  return alarm
}
