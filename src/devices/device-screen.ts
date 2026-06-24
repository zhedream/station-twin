import * as THREE from 'three'
import { createBox } from '../materials'
import type { DeviceInfoMap } from '../types/device'

/**
 * 创建设备屏幕（标气泄露屏/温湿度计屏）
 */
export function createDeviceScreen(
  id: 'gas-leak-screen' | 'temperature-humidity-screen',
  x: number,
  deviceInfos: DeviceInfoMap,
) {
  const screen = new THREE.Group()
  screen.name = id
  screen.userData.kind = 'device'
  screen.userData.deviceInfo = deviceInfos[id]

  const terminal = createBox(`${id}-terminal`, [0.48, 0.48, 0.08], [x - 0.4, 1.28, -1.62], 0xf2f6f8)
  const terminalFace = createBox(`${id}-terminal-face`, [0.34, 0.3, 0.03], [x - 0.4, 1.31, -1.56], 0x09b84f)

  screen.add(terminal, terminalFace)
  screen.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos[id]
  })

  return screen
}
