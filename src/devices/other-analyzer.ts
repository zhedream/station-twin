import * as THREE from 'three'
import { createBox } from '../materials'
import { createPanelWithBorder, createFlatPanel } from '../ui/panel-factory'
import { createDeviceNameplate } from '../ui/nameplate'
import { createGasAnalyzerScreenPanel } from '../ui/gas-analyzer-screen'
import {
  getAnalyzerBodyLayoutMetrics,
  getStackedSectionCenters,
  analyzerBodyLayout,
} from '../utils/layout'
import type { DeviceInfoMap } from '../types/device'

/**
 * 创建其他分析仪设备模型
 * @param x - X 轴位置
 * @param deviceInfos - 设备信息映射
 * @returns Three.js Group 对象
 */
export async function createOtherAnalyzer(
  x: number,
  deviceInfos: DeviceInfoMap,
): Promise<THREE.Group> {
  const analyzer = new THREE.Group()
  analyzer.name = 'other-analyzer'
  analyzer.userData.kind = 'device'
  analyzer.userData.deviceInfo = deviceInfos['other-analyzer']

  const z = -1.18
  const frontZ = z + 0.161
  const detailZ = z + 0.162
  const body = createBox('other-analyzer-body', [0.76, 1.48, 0.32], [x, 0.82, z], 0xf4f7f8)
  body.receiveShadow = false
  const headerY = 1.485
  const { header, headerLabel } = createDeviceNameplate(
    'other-analyzer-header',
    'other-analyzer-header-label',
    '其他',
    x,
    headerY,
    frontZ,
    detailZ,
  )
  const leftFoot = createBox(
    'other-analyzer-left-foot',
    [0.08, 0.08, 0.08],
    [x - 0.28, 0.04, z + 0.08],
    0x7b8790,
  )
  const rightFoot = createBox(
    'other-analyzer-right-foot',
    [0.08, 0.08, 0.08],
    [x + 0.28, 0.04, z + 0.08],
    0x7b8790,
  )

  const layout = getAnalyzerBodyLayoutMetrics(headerY)
  const screenHeight = layout.singlePanelHeight
  const screenCenterY = layout.screenAreaTop - screenHeight / 2
  const offlineStatus = deviceInfos['other-analyzer'].status
  const screen = await createGasAnalyzerScreenPanel(
    'other-analyzer-screen-pm10',
    [layout.panelWidth, screenHeight],
    [x, screenCenterY, frontZ],
    {
      status: offlineStatus,
      layout: 'single',
      name: 'PM₁₀',
      value: '--',
      unit: 'ug/m³',
    },
  )

  const chassisAreaTop = layout.screenAreaTop - screenHeight - analyzerBodyLayout.chassisGap
  const { sectionHeight, centers } = getStackedSectionCenters(
    chassisAreaTop,
    layout.screenAreaBottom,
    2,
    analyzerBodyLayout.chassisSectionGap,
  )
  const chassisPanelWidth = analyzerBodyLayout.chassisPanelWidth
  const upperCenterY = centers[0] ?? layout.screenAreaBottom
  const lowerCenterY = centers[1] ?? layout.screenAreaBottom
  const handleHeight = Math.min(0.12, sectionHeight * 0.38)

  const upperDoor = createPanelWithBorder(
    'other-analyzer-upper-door',
    [chassisPanelWidth, sectionHeight],
    [x, upperCenterY, frontZ],
    0xe8ebef,
  )
  const lowerDoor = createPanelWithBorder(
    'other-analyzer-lower-door',
    [chassisPanelWidth, sectionHeight],
    [x, lowerCenterY, frontZ],
    0xe8ebef,
  )
  const upperHandle = createFlatPanel(
    'other-analyzer-upper-handle',
    [0.04, handleHeight],
    [x - 0.28, upperCenterY, detailZ],
    0x9aa5ad,
  )
  const lowerHandle = createFlatPanel(
    'other-analyzer-lower-handle',
    [0.04, handleHeight],
    [x - 0.28, lowerCenterY, detailZ],
    0x9aa5ad,
  )

  analyzer.add(
    body,
    header,
    headerLabel,
    screen,
    upperDoor,
    lowerDoor,
    upperHandle,
    lowerHandle,
    leftFoot,
    rightFoot,
  )

  analyzer.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['other-analyzer']
  })

  return analyzer
}
