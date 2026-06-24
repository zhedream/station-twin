import * as THREE from 'three'
import { createBox } from '../materials'
import type { DeviceInfoMap } from '../types/device'

/**
 * 创建空调设备
 * @param id 空调ID
 * @param x X轴位置
 * @param deviceInfos 设备信息映射
 * @returns 空调模型组
 */
export function createAirConditioner(
  id: 'air-conditioner-1' | 'air-conditioner-2',
  x: number,
  deviceInfos: DeviceInfoMap,
) {
  const airConditioner = new THREE.Group()
  airConditioner.name = id
  airConditioner.userData.kind = 'device'
  airConditioner.userData.deviceInfo = deviceInfos[id]

  // 主机 - 白色外壳
  const unit = createBox(`${id}-unit`, [1.6, 0.42, 0.34], [x, 2.1, -1.54], 0xfafafa)

  // 出风口 - 灰色格栅
  const vent = createBox(`${id}-vent`, [1.35, 0.06, 0.04], [x, 1.92, -1.34], 0x9fa8ad)

  // 状态指示灯 - 绿色
  const statusLight = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.018, 28),
    new THREE.MeshStandardMaterial({
      color: 0x2fbf68,
      emissive: 0x0a6f35,
      emissiveIntensity: 0.45,
      roughness: 0.55,
    }),
  )
  statusLight.rotation.x = Math.PI / 2
  statusLight.position.set(x + 0.62, 2.14, -1.33)

  airConditioner.add(unit, vent, statusLight)

  // 设置所有子对象的 userData
  airConditioner.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos[id]
  })

  return airConditioner
}
