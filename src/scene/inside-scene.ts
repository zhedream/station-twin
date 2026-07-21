import * as THREE from 'three'
import { createBox } from '../materials'
import {
  createAirConditioner,
  createExhaustFan,
  createGasCylinders,
  createUps,
  createVoltageStabilizer,
  createMainsPowerMonitor,
  createSamplingManifold,
  createSecurityCamera,
  createRoofCamera,
  createCeilingLight,
  createSmokeDetector,
  createSoundLightAlarm,
  createAccessControl,
  createDeviceScreen,
  createQualityControlUnit,
  createParticleAnalyzer,
  createGasAnalyzer,
  createOtherAnalyzer,
} from '../devices'
import type { DeviceInfoMap } from '../types/device'

/**
 * 内部场景对象
 */
export interface InsideSceneObjects {
  walls: THREE.Object3D[]
  floor: THREE.Mesh
  devices: THREE.Object3D[]
  backgroundColor: THREE.Color
}

/**
 * 创建内部场景的所有对象
 * @param deviceInfos - 设备信息映射
 * @returns 内部场景对象集合
 */
export async function createInsideSceneObjects(
  deviceInfos: DeviceInfoMap,
): Promise<InsideSceneObjects> {
  const backgroundColor = new THREE.Color(0xeef4f8)

  // 地板
  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 3.4),
    new THREE.MeshStandardMaterial({ color: 0xc9d0d2, roughness: 0.85 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true

  // 墙壁
  const backWall = createBox('back-wall', [7.4, 2.8, 0.12], [0, 1.4, -1.7], 0x94bae1)
  const leftWall = createBox('left-wall', [0.12, 2.8, 3.4], [-3.7, 1.4, 0], 0x94bae1)
  const rightWall = createBox('right-wall', [0.12, 2.8, 3.4], [3.7, 1.4, 0], 0x94bae1)
  const walls = [backWall, leftWall, rightWall]

  // 设备(按创建顺序)
  const devices = [
    createAirConditioner('air-conditioner-1', -1.6, deviceInfos),
    createAirConditioner('air-conditioner-2', 1.6, deviceInfos),
    createExhaustFan(deviceInfos),
    createVoltageStabilizer(-1.79, deviceInfos),
    createSamplingManifold(-3.1, 0, deviceInfos),
    createUps(-1.52, deviceInfos),
    createGasCylinders(deviceInfos),
    createQualityControlUnit(0.35, deviceInfos),
    await createParticleAnalyzer(1.2, deviceInfos),
    await createGasAnalyzer(2.05, deviceInfos),
    await createOtherAnalyzer(2.9, deviceInfos),
    createMainsPowerMonitor(-2.5, 1.28, deviceInfos),
    // 左右侧墙高位、前后错位；镜头朝向室内中央设备区
    // 右摄像头：右侧墙靠后；左摄像头：左侧墙靠前
    createSecurityCamera('security-camera-1', 3.52, -1.15, deviceInfos, -Math.PI / 2),
    createSecurityCamera('security-camera-2', -3.52, 1.15, deviceInfos, Math.PI / 2),
    // 屋顶对角立杆球机（左后 + 右前，镜头朝站内中央；与外部场景坐标/朝向一致）
    createRoofCamera('roof-camera-1', -3.9, -1.9, deviceInfos, Math.atan2(3.9, 1.9)),
    createRoofCamera('roof-camera-2', 3.9, 1.9, deviceInfos, Math.atan2(-3.9, -1.9)),
    // 天花板一条线均匀布局（房间中线）：照明 — 烟感 — 声光报警 — 烟感 — 照明
    createCeilingLight('ceiling-light-1', -1.6, 0, deviceInfos),
    createSmokeDetector('smoke-detector-1', -0.8, 0, deviceInfos),
    createSoundLightAlarm('sound-light-alarm', 0, 0, deviceInfos),
    // 门禁电子屏幕：右侧墙靠前（入口侧），屏幕朝向室内
    createAccessControl(3.62, 1.2, deviceInfos),
    createSmokeDetector('smoke-detector-2', 0.8, 0, deviceInfos),
    createCeilingLight('ceiling-light-2', 1.6, 0, deviceInfos),
    createDeviceScreen('gas-leak-screen', -1.6, deviceInfos),
    createDeviceScreen('temperature-humidity-screen', 1.6, deviceInfos),
  ]

  return { walls, floor, devices, backgroundColor }
}
