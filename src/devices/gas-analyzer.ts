import * as THREE from 'three'
import { createBox } from '../materials'
import { createDeviceNameplate } from '../ui/nameplate'
import { createGasAnalyzerScreenPanel } from '../ui/gas-analyzer-screen'
import { getAnalyzerBodyLayoutMetrics } from '../utils/layout'
import type { DeviceInfoMap } from '../types/device'
import type { GasAnalyzerScreenData } from '../types/device'

/**
 * 创建气体分析仪设备模型
 * @param x - X 轴位置
 * @param deviceInfos - 设备信息映射
 * @returns Three.js Group 对象
 */
export async function createGasAnalyzer(
  x: number,
  deviceInfos: DeviceInfoMap,
): Promise<THREE.Group> {
  const analyzer = new THREE.Group()
  analyzer.name = 'gas-analyzer'
  analyzer.userData.kind = 'device'
  analyzer.userData.deviceInfo = deviceInfos['gas-analyzer']

  const z = -1.18
  const frontZ = z + 0.161
  const detailZ = z + 0.162
  const body = createBox('gas-analyzer-body', [0.76, 1.48, 0.32], [x, 0.82, z], 0xf4f7f8)
  body.receiveShadow = false
  const headerY = 1.485
  const { header, headerLabel } = createDeviceNameplate(
    'gas-analyzer-header',
    'gas-analyzer-header-label',
    '气体分析仪',
    x,
    headerY,
    frontZ,
    detailZ,
  )
  const topCap = createBox(
    'gas-analyzer-top-cap',
    [0.32, 0.12, 0.18],
    [x - 0.22, 1.62, z],
    0x27323c,
  )
  const topLight = createBox(
    'gas-analyzer-top-light',
    [0.16, 0.04, 0.04],
    [x - 0.22, 1.6, z + 0.1],
    0x22c55e,
  )
  const leftFoot = createBox(
    'gas-analyzer-left-foot',
    [0.08, 0.08, 0.08],
    [x - 0.28, 0.04, z + 0.08],
    0x7b8790,
  )
  const rightFoot = createBox(
    'gas-analyzer-right-foot',
    [0.08, 0.08, 0.08],
    [x + 0.28, 0.04, z + 0.08],
    0x7b8790,
  )

  analyzer.add(body, header, headerLabel, topCap, topLight, leftFoot, rightFoot)

  const layout = getAnalyzerBodyLayoutMetrics(headerY)
  const offlineStatus = deviceInfos['gas-analyzer'].status

  const screenLayouts: {
    name: string
    height: number
    data: GasAnalyzerScreenData
  }[] = [
    {
      name: 'gas-analyzer-screen-so2',
      height: layout.singlePanelHeight,
      data: {
        status: offlineStatus,
        layout: 'single',
        name: 'SO₂',
        value: '4',
        unit: 'ug/m³',
      },
    },
    {
      name: 'gas-analyzer-screen-nox',
      height: layout.noxPanelHeight,
      data: {
        status: offlineStatus,
        layout: 'nox',
        rows: [
          { name: 'NOₓ', value: '13', unit: 'ug/m³' },
          { name: 'NO₂', value: '13', unit: 'ug/m³' },
          { name: 'NO', value: '0', unit: 'ug/m³' },
        ],
      },
    },
    {
      name: 'gas-analyzer-screen-co',
      height: layout.singlePanelHeight,
      data: {
        status: offlineStatus,
        layout: 'single',
        name: 'CO',
        value: '1',
        unit: 'mg/m³',
      },
    },
    {
      name: 'gas-analyzer-screen-o3',
      height: layout.singlePanelHeight,
      data: {
        status: offlineStatus,
        layout: 'single',
        name: 'O₃',
        value: '146',
        unit: 'ug/m³',
      },
    },
  ]

  let nextTop = layout.screenAreaTop
  for (const { name, height, data } of screenLayouts) {
    const centerY = nextTop - height / 2
    const panel = await createGasAnalyzerScreenPanel(
      name,
      [layout.panelWidth, height],
      [x, centerY, frontZ],
      data,
    )
    analyzer.add(panel)
    nextTop -= height + layout.panelGap
  }

  analyzer.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['gas-analyzer']
  })

  return analyzer
}
