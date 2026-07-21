import * as THREE from 'three'
import type { DeviceId, DeviceInfoMap } from '../types/device'

const BODY_COLOR = 0xe8ecf0
const DOME_COLOR = 0xf2f4f6
const TRIM_COLOR = 0xc2c8d0

/** 屋顶表面高度（与 outside-scene.ts 中 roof 顶面对应） */
const ROOF_TOP_Y = 3.155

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

  // 白色外壳全包裹镜头组件（闭合圆柱，背面/侧面均为白色），仅正面露出镜头
  const housing = new THREE.Mesh(new THREE.CylinderGeometry(0.042, 0.044, 0.045, 32), bodyMat)
  housing.name = `${id}-eye-housing`
  housing.rotation.x = Math.PI / 2
  housing.position.set(0, 0, 0)

  // 镜头外圈深色环，略微凸出外壳正面
  const rim = new THREE.Mesh(new THREE.CylinderGeometry(0.036, 0.036, 0.008, 32), darkMat)
  rim.name = `${id}-eye-rim`
  rim.rotation.x = Math.PI / 2
  rim.position.set(0, 0, 0.021)

  const lens = new THREE.Mesh(new THREE.CircleGeometry(0.031, 48), blackMat)
  lens.name = `${id}-eye-lens`
  lens.position.set(0, 0, 0.0255)

  const inner = new THREE.Mesh(new THREE.CircleGeometry(0.02, 32), glassMat)
  inner.name = `${id}-eye-inner`
  inner.position.set(0, 0, 0.0265)

  const core = new THREE.Mesh(new THREE.CircleGeometry(0.008, 20), blackMat)
  core.name = `${id}-eye-core`
  core.position.set(0, 0, 0.0275)

  const highlight = new THREE.Mesh(
    new THREE.CircleGeometry(0.006, 12),
    new THREE.MeshBasicMaterial({ color: 0x9a6ac8, transparent: true, opacity: 0.55 }),
  )
  highlight.name = `${id}-eye-highlight`
  highlight.position.set(-0.008, 0.007, 0.0285)

  eye.add(housing, rim, lens, inner, core, highlight)
  // 镜头微微俯视
  eye.rotation.x = 0.12
  return eye
}

/**
 * 创建下挂的 PTZ 球机头（半球穹顶 + 胶囊护罩 + 内部黑球 + 大镜头）
 * 局部原点为吊装点，球机段向下延伸
 */
function createPtzHead(
  id: string,
  bodyMat: THREE.MeshStandardMaterial,
  domeMat: THREE.MeshStandardMaterial,
  trimMat: THREE.MeshStandardMaterial,
): THREE.Group {
  const head = new THREE.Group()
  head.name = `${id}-head`

  // 颈柱底部装饰环
  const neckRing = new THREE.Mesh(new THREE.CylinderGeometry(0.053, 0.053, 0.006, 32), trimMat)
  neckRing.name = `${id}-neck-ring`
  neckRing.position.set(0, -0.006, 0)

  // 半球穹顶：顶部圆弧收拢接颈柱，下沿平切（略过赤道保证侧面饱满）
  const dome = new THREE.Mesh(
    new THREE.SphereGeometry(0.09, 40, 24, 0, Math.PI * 2, 0, Math.PI * 0.6),
    domeMat,
  )
  dome.name = `${id}-dome`
  dome.position.set(0, -0.085, 0)

  // 穹顶底面封盖（朝下）
  const domeCap = new THREE.Mesh(new THREE.CircleGeometry(0.0857, 40), domeMat)
  domeCap.name = `${id}-dome-cap`
  domeCap.rotation.x = Math.PI / 2
  domeCap.position.set(0, -0.1128, 0)

  // 穹顶正面上方的散热槽
  const vent = new THREE.Mesh(
    new THREE.BoxGeometry(0.03, 0.007, 0.008),
    new THREE.MeshStandardMaterial({ color: 0x3a424c, roughness: 0.5 }),
  )
  vent.name = `${id}-vent`
  vent.position.set(0, -0.045, 0.077)

  // 穹顶与机芯之间的旋转轴/连接件
  const yokeConnector = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.015, 32), bodyMat)
  yokeConnector.name = `${id}-yoke-connector`
  yokeConnector.position.set(0, -0.12, 0)

  // 胶囊状外壳主体：包裹背面与两侧，仅正面开口露出旋转球体
  // CylinderGeometry 的 θ=0 指向 +z（正面），弧段需以 θ=π（背面）为中心
  const capsuleRadius = 0.055
  const capsuleHeight = 0.08
  const capsuleMat = new THREE.MeshStandardMaterial({
    color: BODY_COLOR,
    roughness: 0.62,
    metalness: 0.05,
    side: THREE.DoubleSide, // 正面开口能看到护罩内壁
  })
  const capsuleCylinder = new THREE.Mesh(
    new THREE.CylinderGeometry(
      capsuleRadius,
      capsuleRadius,
      capsuleHeight,
      32,
      1,
      false, // 封闭上下端面，避免从上下看穿护罩内部
      Math.PI * 0.3,
      Math.PI * 1.4,
    ),
    capsuleMat,
  )
  capsuleCylinder.name = `${id}-capsule-cylinder`
  capsuleCylinder.position.set(0, -0.17, 0)

  // 内部深色旋转球体（圆球状态）
  const innerSphereRadius = 0.048
  const innerSphere = new THREE.Mesh(
    new THREE.SphereGeometry(innerSphereRadius, 32, 32),
    new THREE.MeshStandardMaterial({ color: 0x1a1c1e, roughness: 0.35, metalness: 0.1 }),
  )
  innerSphere.name = `${id}-inner-sphere`
  innerSphere.position.set(0, -0.17, 0)

  // 镜头组件嵌入在内部圆球上
  const eye = createCameraEye(id, bodyMat)
  eye.position.set(0, 0, innerSphereRadius - 0.015)
  innerSphere.add(eye)

  head.add(neckRing, dome, domeCap, vent, yokeConnector, capsuleCylinder, innerSphere)
  return head
}

/**
 * 创建屋顶立杆式 PTZ 监控摄像头（屋顶对角安装）
 * 外形：方形底座板 → 立杆 → 顶部横臂 → 下挂球机（穹顶 + 云台机芯 + 大镜头）
 * 局部原点位于屋顶表面，整体放置在 (x, ROOF_TOP_Y, z)
 */
export function createRoofCamera(
  id: Extract<DeviceId, 'roof-camera-1' | 'roof-camera-2'>,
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

  // 方形底座板（贴屋面）
  const base = new THREE.Mesh(new THREE.BoxGeometry(0.14, 0.02, 0.14), bodyMat)
  base.name = `${id}-base`
  base.position.set(0, 0.01, 0)

  // 立杆
  const pole = new THREE.Mesh(new THREE.CylinderGeometry(0.022, 0.026, 0.5, 24), bodyMat)
  pole.name = `${id}-pole`
  pole.position.set(0, 0.27, 0)

  // 立杆顶部装饰环
  const poleRing = new THREE.Mesh(new THREE.CylinderGeometry(0.028, 0.028, 0.012, 24), trimMat)
  poleRing.name = `${id}-pole-ring`
  poleRing.position.set(0, 0.51, 0)

  // 顶部横臂（向 +z 正面方向伸出）
  const arm = new THREE.Mesh(new THREE.BoxGeometry(0.04, 0.035, 0.18), bodyMat)
  arm.name = `${id}-arm`
  arm.position.set(0, 0.53, 0.07)

  // 横臂端部下挂连接柱
  const drop = new THREE.Mesh(new THREE.CylinderGeometry(0.02, 0.02, 0.05, 24), bodyMat)
  drop.name = `${id}-drop`
  drop.position.set(0, 0.5, 0.15)

  // 下挂 PTZ 球机头
  const head = createPtzHead(id, bodyMat, domeMat, trimMat)
  head.position.set(0, 0.475, 0.15)

  camera.add(base, pole, poleRing, arm, drop, head)

  camera.position.set(x, ROOF_TOP_Y, z)
  camera.rotation.y = yaw

  camera.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos[id]
  })

  return camera
}
