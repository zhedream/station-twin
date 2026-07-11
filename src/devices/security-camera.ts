import * as THREE from 'three'
import type { DeviceId, DeviceInfoMap } from '../types/device'

const BODY_COLOR = 0xe8ecf0
const DOME_COLOR = 0xf2f4f6
const TRIM_COLOR = 0xc2c8d0

/**
 * 创建正面黑色大镜头（云台机芯正面）
 * 使用 Basic 材质保证在强环境光下仍是纯黑
 */
function createCameraEye(id: string, bodyMat: THREE.MeshStandardMaterial): THREE.Group {
  const eye = new THREE.Group()
  eye.name = `${id}-eye`

  const blackMat = new THREE.MeshBasicMaterial({ color: 0x0a0a0a })
  const darkMat = new THREE.MeshBasicMaterial({ color: 0x1c1c20 })
  const glassMat = new THREE.MeshBasicMaterial({ color: 0x181228 })

  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.03, 32), bodyMat)
  housing.name = `${id}-eye-housing`
  housing.rotation.x = Math.PI / 2
  housing.position.set(0, 0, 0)

  const barrel = new THREE.Mesh(new THREE.CylinderGeometry(0.033, 0.035, 0.022, 32), blackMat)
  barrel.name = `${id}-eye-barrel`
  barrel.rotation.x = Math.PI / 2
  barrel.position.set(0, 0, 0.02)

  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.007, 32), darkMat)
  rim.name = `${id}-eye-rim`
  rim.rotation.x = Math.PI / 2
  rim.position.set(0, 0, 0.032)

  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.031, 48), blackMat)
  lens.name = `${id}-eye-lens`
  lens.position.set(0, 0, 0.036)

  const inner = new THREE.Mesh(new THREE.CircleGeometry(0.02, 32), glassMat)
  inner.name = `${id}-eye-inner`
  inner.position.set(0, 0, 0.037)

  const core = new THREE.Mesh(new THREE.CircleGeometry(0.008, 20), blackMat)
  core.name = `${id}-eye-core`
  core.position.set(0, 0, 0.038)

  const highlight = new THREE.Mesh(
    new THREE.CircleGeometry(0.006, 12),
    new THREE.MeshBasicMaterial({ color: 0x9a6ac8, transparent: true, opacity: 0.55 }),
  )
  highlight.name = `${id}-eye-highlight`
  highlight.position.set(-0.008, 0.007, 0.039)

  eye.add(housing, barrel, rim, lens, inner, core, highlight)
  // 镜头微微俯视
  eye.rotation.x = 0.18
  return eye
}

/**
 * 创建半球形 PTZ 监控摄像头（天花板近墙吊装）
 * 外形：方形吊装板 → 锥形颈柱 → 半球穹顶（下沿平切）→ 下挂云台机芯 + 大镜头
 */
export function createSecurityCamera(
  id: Extract<DeviceId, 'security-camera-1' | 'security-camera-2'>,
  x: number,
  z: number,
  deviceInfos: DeviceInfoMap,
  yaw = 0,
): THREE.Group {
  const camera = new THREE.Group()
  camera.name = id
  camera.userData.kind = 'device'
  camera.userData.deviceInfo = deviceInfos[id]

  const bodyMat = new THREE.MeshStandardMaterial({
    color: BODY_COLOR,
    roughness: 0.62,
    metalness: 0.05,
  })
  const domeMat = new THREE.MeshStandardMaterial({
    color: DOME_COLOR,
    roughness: 0.38,
    metalness: 0.08,
  })
  const trimMat = new THREE.MeshStandardMaterial({
    color: TRIM_COLOR,
    roughness: 0.5,
    metalness: 0.1,
  })

  // 方形天花板吊装板
  const mount = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.014, 0.17), bodyMat)
  mount.name = `${id}-mount`
  mount.position.set(0, -0.007, 0)

  // 锥形颈柱
  const neck = new THREE.Mesh(new THREE.CylinderGeometry(0.046, 0.052, 0.05, 32), bodyMat)
  neck.name = `${id}-neck`
  neck.position.set(0, -0.039, 0)

  // 颈柱底部装饰环
  const neckRing = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.053, 0.006, 32), trimMat)
  neckRing.name = `${id}-neck-ring`
  neckRing.position.set(0, -0.061, 0)

  // 半球穹顶：顶部圆弧收拢接颈柱，下沿平切（略过赤道保证侧面饱满）
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.6),
    domeMat,
  )
  dome.name = `${id}-dome`
  dome.position.set(0, -0.14, 0)

  // 穹顶底面封盖（朝下）
  const domeCap = new THREE.Mesh(new THREE.CircleGeometry(0.0857, 40), domeMat)
  domeCap.name = `${id}-dome-cap`
  domeCap.rotation.x = Math.PI / 2
  domeCap.position.set(0, -0.1678, 0)

  // 穹顶正面上方的散热槽
  const vent = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.007, 0.008),
    new THREE.MeshStandardMaterial({ color: 0x3a424c, roughness: 0.5 }),
  )
  vent.name = `${id}-vent`
  vent.position.set(0, -0.1, 0.077)

  // 穹顶与机芯之间的转轴
  const yoke = new THREE.Mesh(new THREE.CylinderGeometry(0.03, 0.034, 0.022, 28), bodyMat)
  yoke.name = `${id}-yoke`
  yoke.position.set(0, -0.176, 0)

  // 机芯顶部肩板（比机芯略宽）
  const podTop = new THREE.Mesh(new THREE.BoxGeometry(0.106, 0.012, 0.09), bodyMat)
  podTop.name = `${id}-pod-top`
  podTop.position.set(0, -0.187, 0)

  // 云台机芯
  const pod = new THREE.Mesh(new THREE.BoxGeometry(0.098, 0.078, 0.082), bodyMat)
  pod.name = `${id}-pod`
  pod.position.set(0, -0.226, 0)

  const eye = createCameraEye(id, bodyMat)
  eye.position.set(0, -0.226, 0.041)

  camera.add(mount, neck, neckRing, dome, domeCap, vent, yoke, podTop, pod, eye)

  camera.position.set(x, 2.78, z)
  camera.rotation.y = yaw

  camera.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos[id]
  })

  return camera
}
