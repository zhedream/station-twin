import * as THREE from 'three'
import { createBox } from '../materials'
import type { DeviceId, DeviceInfoMap } from '../types/device'

const FRAME_COLOR = 0xe8ecf0
const DIFFUSER_COLOR = 0xfff8e8
const CEILING_Y = 2.78

/**
 * 创建天花板嵌入式照明灯
 * @param id 照明灯 ID
 * @param x X 轴位置
 * @param z Z 轴位置
 * @param deviceInfos 设备信息映射
 * @returns 照明灯模型组
 */
export function createCeilingLight(
  id: Extract<DeviceId, 'ceiling-light-1' | 'ceiling-light-2'>,
  x: number,
  z: number,
  deviceInfos: DeviceInfoMap,
): THREE.Group {
  const light = new THREE.Group()
  light.name = id
  light.userData.kind = 'device'
  light.userData.deviceInfo = deviceInfos[id]

  const y = CEILING_Y

  // 天花板安装环
  const mountRing = createBox(`${id}-mount`, [0.22, 0.018, 0.22], [x, y, z], FRAME_COLOR)

  // 外圈金属边框
  const bezel = new THREE.Mesh(
    new THREE.TorusGeometry(0.09, 0.012, 12, 48),
    new THREE.MeshStandardMaterial({ color: 0xd0d5db, roughness: 0.45, metalness: 0.35 }),
  )
  bezel.name = `${id}-bezel`
  bezel.rotation.x = Math.PI / 2
  bezel.position.set(x, y - 0.012, z)

  // 灯罩扩散板（朝下发光面）
  const diffuser = new THREE.Mesh(
    new THREE.CircleGeometry(0.082, 48),
    new THREE.MeshStandardMaterial({
      color: DIFFUSER_COLOR,
      emissive: 0xfff0c8,
      emissiveIntensity: 0.85,
      roughness: 0.35,
      metalness: 0.05,
    }),
  )
  diffuser.name = `${id}-diffuser`
  diffuser.rotation.x = -Math.PI / 2
  diffuser.position.set(x, y - 0.02, z)

  // 内圈高亮
  const core = new THREE.Mesh(
    new THREE.CircleGeometry(0.045, 32),
    new THREE.MeshStandardMaterial({
      color: 0xffffff,
      emissive: 0xfff6d8,
      emissiveIntensity: 1.2,
      roughness: 0.2,
      metalness: 0,
    }),
  )
  core.name = `${id}-core`
  core.rotation.x = -Math.PI / 2
  core.position.set(x, y - 0.022, z)

  // 柔和光锥（半透明，示意照明范围）
  const beam = new THREE.Mesh(
    new THREE.ConeGeometry(0.38, 0.72, 32, 1, true),
    new THREE.MeshBasicMaterial({
      color: 0xfff5dc,
      transparent: true,
      opacity: 0.12,
      side: THREE.DoubleSide,
      depthWrite: false,
    }),
  )
  beam.name = `${id}-beam`
  beam.position.set(x, y - 0.38, z)

  light.add(mountRing, bezel, diffuser, core, beam)

  light.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos[id]
  })

  return light
}
