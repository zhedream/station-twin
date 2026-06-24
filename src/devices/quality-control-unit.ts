import * as THREE from 'three'
import { createBox } from '../materials'
import { createPanelWithBorder, createFlatPanel } from '../ui/panel-factory'
import { createDeviceNameplate } from '../ui/nameplate'
import type { DeviceInfoMap } from '../types/device'

/**
 * 创建质控单元设备模型
 * @param x - X 轴位置
 * @param deviceInfos - 设备信息映射
 * @returns Three.js Group 对象
 */
export function createQualityControlUnit(
  x: number,
  deviceInfos: DeviceInfoMap,
): THREE.Group {
  const unit = new THREE.Group()
  unit.name = 'quality-control-unit'
  unit.userData.kind = 'device'
  unit.userData.deviceInfo = deviceInfos['quality-control-unit']

  const z = -1.18
  const frontZ = z + 0.161
  const detailZ = z + 0.162
  const body = createBox('quality-control-unit-body', [0.76, 1.18, 0.32], [x, 0.67, z], 0xf4f7f8)
  body.receiveShadow = false
  const headerY = 1.16
  const { header, headerLabel } = createDeviceNameplate(
    'quality-control-unit-header',
    'quality-control-unit-header-label',
    '质控单元',
    x,
    headerY,
    frontZ,
    detailZ,
  )
  const upperDoor = createPanelWithBorder(
    'quality-control-unit-upper-door',
    [0.64, 0.34],
    [x, 0.62, frontZ],
    0xe8ebef,
  )
  const lowerDoor = createPanelWithBorder(
    'quality-control-unit-lower-door',
    [0.64, 0.34],
    [x, 0.26, frontZ],
    0xe8ebef,
  )
  const upperHandle = createFlatPanel(
    'quality-control-unit-upper-handle',
    [0.04, 0.12],
    [x + 0.28, 0.62, detailZ],
    0x9aa5ad,
  )
  const lowerHandle = createFlatPanel(
    'quality-control-unit-lower-handle',
    [0.04, 0.12],
    [x + 0.28, 0.26, detailZ],
    0x9aa5ad,
  )
  const leftFoot = createBox(
    'quality-control-unit-left-foot',
    [0.08, 0.08, 0.08],
    [x - 0.28, 0.04, z + 0.08],
    0x7b8790,
  )
  const rightFoot = createBox(
    'quality-control-unit-right-foot',
    [0.08, 0.08, 0.08],
    [x + 0.28, 0.04, z + 0.08],
    0x7b8790,
  )

  unit.add(
    body,
    header,
    headerLabel,
    upperDoor,
    lowerDoor,
    upperHandle,
    lowerHandle,
    leftFoot,
    rightFoot,
  )

  // 创建四个控制按钮
  ;(
    [
      [x - 0.18, 0.99],
      [x + 0.18, 0.99],
      [x - 0.18, 0.86],
      [x + 0.18, 0.86],
    ] as [number, number][]
  ).forEach(([buttonX, buttonY], index) => {
    const buttonBase = createFlatPanel(
      `quality-control-unit-button-${index + 1}`,
      [0.24, 0.08],
      [buttonX, buttonY, frontZ],
      0xffffff,
    )
    const buttonMark = createFlatPanel(
      `quality-control-unit-button-mark-${index + 1}`,
      [0.07, 0.04],
      [buttonX + 0.07, buttonY, detailZ],
      0x22c55e,
    )
    unit.add(buttonBase, buttonMark)
  })

  unit.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['quality-control-unit']
  })

  return unit
}
