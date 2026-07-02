import * as THREE from 'three'
import { createBox } from '../materials'
import { createFlatPanel } from '../ui/panel-factory'
import { createDeviceNameplate } from '../ui/nameplate'
import type { DeviceInfoMap } from '../types/device'

/**
 * 创建 UPS 设备模型（2KVA 塔式，160×400×500 mm）
 * @param x - X 轴位置
 * @param deviceInfos - 设备信息映射
 * @returns Three.js Group 对象
 */
export function createUps(x: number, deviceInfos: DeviceInfoMap): THREE.Group {
  const unit = new THREE.Group()
  unit.name = 'ups'
  unit.userData.kind = 'device'
  unit.userData.deviceInfo = deviceInfos['ups']

  const z = -1.18
  const frontZ = z + 0.201
  const detailZ = z + 0.202
  const height = 0.5
  const bodyCenterY = height / 2

  const body = createBox('ups-body', [0.16, height, 0.4], [x, bodyCenterY, z], 0x1a1a1a)
  body.receiveShadow = false

  const nameplateSize: [number, number] = [0.16, 0.07]
  // 铭牌是 PlaneGeometry（以中心点定位），需要让其完全落在机身高度范围内，避免“悬空”的反直觉感
  const headerY = height - nameplateSize[1] / 2
  const { header, headerLabel } = createDeviceNameplate(
    'ups-header',
    'ups-header-label',
    'UPS',
    x,
    headerY,
    frontZ,
    detailZ,
    nameplateSize,
  )

  const waistline = createFlatPanel(
    'ups-waistline',
    [0.14, 0.004],
    [x, bodyCenterY, detailZ],
    0xb0b8c0,
  )

  const displayPanel = createFlatPanel(
    'ups-display-panel',
    [0.1, 0.04],
    [x, 0.38, frontZ],
    0x0d1117,
  )

  const displayStatus = createFlatPanel(
    'ups-display-status',
    [0.04, 0.012],
    [x, 0.375, detailZ],
    0x22c55e,
  )

  const indicatorColors = [0x22c55e, 0x22c55e, 0xfbbf24] as const
  const indicatorXs = [x - 0.04, x, x + 0.04]
  indicatorXs.forEach((indicatorX, index) => {
    const indicator = new THREE.Mesh(
      new THREE.CylinderGeometry(0.008, 0.008, 0.004, 16),
      new THREE.MeshStandardMaterial({
        color: indicatorColors[index],
        emissive: indicatorColors[index],
        emissiveIntensity: 0.3,
        roughness: 0.55,
      }),
    )
    indicator.rotation.x = Math.PI / 2
    indicator.name = `ups-indicator-${index + 1}`
    indicator.position.set(indicatorX, 0.32, detailZ)
    unit.add(indicator)
  })

  ;(
    [
      [x - 0.03, 0.3],
      [x + 0.03, 0.3],
    ] as [number, number][]
  ).forEach(([buttonX, buttonY], index) => {
    const button = createFlatPanel(
      `ups-button-${index + 1}`,
      [0.025, 0.015],
      [buttonX, buttonY, detailZ],
      0x2a2a2a,
    )
    unit.add(button)
  })

  const lowerPanel = createFlatPanel(
    'ups-lower-panel',
    [0.12, 0.2],
    [x, 0.12, frontZ],
    0x141414,
  )

  const redBadge = createFlatPanel(
    'ups-battery-badge',
    [0.025, 0.025],
    [x + 0.05, 0.04, detailZ],
    0xe53935,
  )

  unit.add(
    body,
    header,
    headerLabel,
    waistline,
    displayPanel,
    displayStatus,
    lowerPanel,
    redBadge,
  )

  unit.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['ups']
  })

  return unit
}
