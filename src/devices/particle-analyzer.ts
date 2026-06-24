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
 * 创建颗粒物分析仪设备模型
 * @param x - X 轴位置
 * @param deviceInfos - 设备信息映射
 * @returns Three.js Group 对象
 */
export async function createParticleAnalyzer(
  x: number,
  deviceInfos: DeviceInfoMap,
): Promise<THREE.Group> {
  const analyzer = new THREE.Group()
  analyzer.name = 'particle-analyzer'
  analyzer.userData.kind = 'device'
  analyzer.userData.deviceInfo = deviceInfos['particle-analyzer']

  const z = -1.18
  const frontZ = z + 0.161
  const detailZ = z + 0.162
  const body = createBox('particle-analyzer-body', [0.76, 1.48, 0.32], [x, 0.82, z], 0xf4f7f8)
  body.receiveShadow = false
  const headerY = 1.485
  const { header, headerLabel } = createDeviceNameplate(
    'particle-analyzer-header',
    'particle-analyzer-header-label',
    '颗粒物分析仪',
    x,
    headerY,
    frontZ,
    detailZ,
  )
  const topCap = createBox(
    'particle-analyzer-top-cap',
    [0.32, 0.12, 0.18],
    [x - 0.22, 1.62, z],
    0x27323c,
  )
  const topLight = createBox(
    'particle-analyzer-top-light',
    [0.16, 0.04, 0.04],
    [x - 0.22, 1.6, z + 0.1],
    0x22c55e,
  )
  const leftFoot = createBox(
    'particle-analyzer-left-foot',
    [0.08, 0.08, 0.08],
    [x - 0.28, 0.04, z + 0.08],
    0x7b8790,
  )
  const rightFoot = createBox(
    'particle-analyzer-right-foot',
    [0.08, 0.08, 0.08],
    [x + 0.28, 0.04, z + 0.08],
    0x7b8790,
  )

  const layout = getAnalyzerBodyLayoutMetrics(headerY)
  const screenHeight = layout.singlePanelHeight
  const screenCenterY = layout.screenAreaTop - screenHeight / 2
  const offlineStatus = deviceInfos['particle-analyzer'].status
  const screen = await createGasAnalyzerScreenPanel(
    'particle-analyzer-screen-pm25',
    [layout.panelWidth, screenHeight],
    [x, screenCenterY, frontZ],
    {
      status: offlineStatus,
      layout: 'single',
      name: 'PM₂.₅',
      value: '--',
      unit: 'ug/m³',
    },
  )

  const chassisAreaTop = layout.screenAreaTop - screenHeight - analyzerBodyLayout.chassisGap
  const { sectionHeight, centers } = getStackedSectionCenters(
    chassisAreaTop,
    layout.screenAreaBottom,
    3,
    analyzerBodyLayout.chassisSectionGap,
  )
  const chassisPanelWidth = analyzerBodyLayout.chassisPanelWidth
  const upperCenterY = centers[0] ?? layout.screenAreaBottom
  const middleCenterY = centers[1] ?? layout.screenAreaBottom
  const lowerCenterY = centers[2] ?? layout.screenAreaBottom

  const upperBox = createPanelWithBorder(
    'particle-analyzer-upper-box',
    [chassisPanelWidth, sectionHeight],
    [x, upperCenterY, frontZ],
    0xe8ebef,
  )
  const middleDoor = createPanelWithBorder(
    'particle-analyzer-middle-door',
    [chassisPanelWidth, sectionHeight],
    [x, middleCenterY, frontZ],
    0xe8ebef,
  )
  const lowerDoor = createPanelWithBorder(
    'particle-analyzer-lower-door',
    [chassisPanelWidth, sectionHeight],
    [x, lowerCenterY, frontZ],
    0xe8ebef,
  )
  const middleHandle = createFlatPanel(
    'particle-analyzer-middle-handle',
    [0.04, Math.min(0.1, sectionHeight * 0.38)],
    [x - 0.28, middleCenterY, detailZ],
    0x9aa5ad,
  )
  const lowerHandle = createFlatPanel(
    'particle-analyzer-lower-handle',
    [0.04, Math.min(0.1, sectionHeight * 0.38)],
    [x - 0.28, lowerCenterY, detailZ],
    0x9aa5ad,
  )

  analyzer.add(
    body,
    header,
    headerLabel,
    topCap,
    topLight,
    screen,
    upperBox,
    middleDoor,
    lowerDoor,
    middleHandle,
    lowerHandle,
    leftFoot,
    rightFoot,
  )

  analyzer.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['particle-analyzer']
  })

  return analyzer
}
