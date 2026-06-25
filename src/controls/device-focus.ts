import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

/**
 * 设备定位选项
 */
export interface DeviceFocusOptions {
  /** 是否保持当前相机距离（双击时为 true，列表点击为 false） */
  keepDistance?: boolean
  /** 最小相机距离（米） */
  minDistance?: number
  /** 距离倍数（相对于设备尺寸） */
  distanceMultiplier?: number
  /** 相机高度偏移倍数（相对于设备高度） */
  heightOffsetMultiplier?: number
}

/**
 * 设备定位结果
 */
export interface DeviceFocusResult {
  /** 目标相机位置 */
  cameraPosition: THREE.Vector3
  /** 目标观察点 */
  targetPosition: THREE.Vector3
  /** 设备中心 */
  deviceCenter: THREE.Vector3
  /** 设备尺寸 */
  deviceSize: THREE.Vector3
}

/**
 * 计算设备定位的相机位置和目标点
 * @param deviceObject - 设备 3D 对象
 * @param camera - 当前相机
 * @param controls - OrbitControls 实例
 * @param options - 定位选项
 * @returns 定位结果
 */
export function calculateDeviceFocus(
  deviceObject: THREE.Object3D,
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  options: DeviceFocusOptions = {},
): DeviceFocusResult {
  const {
    keepDistance = false,
    minDistance = 1.5,
    distanceMultiplier = 2,
    heightOffsetMultiplier = 0.3,
  } = options

  // 获取设备的世界坐标包围盒
  const box = new THREE.Box3().setFromObject(deviceObject)
  const center = new THREE.Vector3()
  box.getCenter(center)

  // 获取设备尺寸
  const size = new THREE.Vector3()
  box.getSize(size)

  // 新的 target：设备中心
  const targetPosition = center.clone()

  let cameraPosition: THREE.Vector3

  if (keepDistance) {
    // 保持当前距离，只调整方向
    const currentDistance = camera.position.distanceTo(controls.target)
    // 计算从新 target 到相机的方向（设备前方）
    const cameraOffset = new THREE.Vector3(0, size.y * heightOffsetMultiplier, currentDistance)
    cameraPosition = targetPosition.clone().add(cameraOffset)
  } else {
    // 自适应距离（列表点击）
    const maxDim = Math.max(size.x, size.y, size.z)
    const distance = Math.max(minDistance, maxDim * distanceMultiplier)
    const cameraOffset = new THREE.Vector3(0, size.y * heightOffsetMultiplier, distance)
    cameraPosition = targetPosition.clone().add(cameraOffset)
  }

  return {
    cameraPosition,
    targetPosition,
    deviceCenter: center,
    deviceSize: size,
  }
}
