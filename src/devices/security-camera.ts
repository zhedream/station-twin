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

  // 穹顶与机芯之间的旋转轴/连接件
  const yokeConnector = new THREE.Mesh(new THREE.CylinderGeometry(0.035, 0.035, 0.015, 32), bodyMat)
  yokeConnector.name = `${id}-yoke-connector`
  yokeConnector.position.set(0, -0.175, 0)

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
  capsuleCylinder.position.set(0, -0.225, 0)

  // 2D 形状绘制：U型前面板（底部完全开口，包裹两侧，确保圆球能无死角向下旋转）
  const w = 0.096
  const h = 0.09
  const r = 0.015 // 圆角半径
  const sw = 0.072 // 盾牌宽度
  const sh = 0.076 // 盾牌高度
  const yTop = sh / 2
  const yDip = sh / 2 - 0.008

  const outerShape = new THREE.Shape()
  // 从左下角外侧开始
  outerShape.moveTo(-w / 2, -h / 2)
  // 向上到左上角外侧，带圆角
  outerShape.lineTo(-w / 2, h / 2 - r)
  outerShape.quadraticCurveTo(-w / 2, h / 2, -w / 2 + r, h / 2)
  // 横向到右上角外侧，带圆角
  outerShape.lineTo(w / 2 - r, h / 2)
  outerShape.quadraticCurveTo(w / 2, h / 2, w / 2, h / 2 - r)
  // 向下到右下角外侧
  outerShape.lineTo(w / 2, -h / 2)
  // 向内到右下角内侧（盾牌形开孔的右下起点）
  outerShape.lineTo(sw / 2, -h / 2)
  // 向上到右侧中部
  outerShape.lineTo(sw / 2, 0)
  // 向上弯曲到顶部凹陷点
  outerShape.quadraticCurveTo(sw / 4, yTop, 0, yDip)
  // 向左下弯曲到左侧中部
  outerShape.quadraticCurveTo(-sw / 4, yTop, -sw / 2, 0)
  // 向下到左下角内侧
  outerShape.lineTo(-sw / 2, -h / 2)
  // 向外回到左下角外侧，闭合形状
  outerShape.lineTo(-w / 2, -h / 2)

  // 拉伸出前面板
  const frontPlateGeo = new THREE.ExtrudeGeometry(outerShape, {
    depth: 0.006,
    bevelEnabled: true,
    bevelThickness: 0.002,
    bevelSize: 0.002,
    bevelSegments: 3,
    curveSegments: 24,
  })
  const frontPlate = new THREE.Mesh(frontPlateGeo, bodyMat)
  frontPlate.name = `${id}-front-plate`
  frontPlate.position.set(0, -0.225, 0.032)

  // 盾牌形银色/灰色边框（同样是U型，只包裹内侧开口边缘，底部完全中空）
  const borderShape = new THREE.Shape()
  const swOuter = sw * 1.08
  const yTopO = yTop * 1.08
  const yDipO = yDip * 1.08

  // 从左下角外侧开始
  borderShape.moveTo(-swOuter / 2, -h / 2)
  // 向上到左侧中部外侧
  borderShape.lineTo(-swOuter / 2, 0)
  // 向上弯曲到顶部凹陷点外侧
  borderShape.quadraticCurveTo(-swOuter / 4, yTopO, 0, yDipO)
  // 向右下弯曲到右侧中部外侧
  borderShape.quadraticCurveTo(swOuter / 4, yTopO, swOuter / 2, 0)
  // 向下到右下角外侧
  borderShape.lineTo(swOuter / 2, -h / 2)
  // 向内到右下角内侧（即前面板的内侧边缘）
  borderShape.lineTo(sw / 2, -h / 2)
  // 向上到右侧中部内侧
  borderShape.lineTo(sw / 2, 0)
  // 向上弯曲到顶部凹陷点内侧
  borderShape.quadraticCurveTo(sw / 4, yTop, 0, yDip)
  // 向左下弯曲到左侧中部内侧
  borderShape.quadraticCurveTo(-sw / 4, yTop, -sw / 2, 0)
  // 向下到左下角内侧
  borderShape.lineTo(-sw / 2, -h / 2)
  // 向外回到左下角外侧，闭合形状
  borderShape.lineTo(-swOuter / 2, -h / 2)

  const borderGeo = new THREE.ExtrudeGeometry(borderShape, {
    depth: 0.003,
    bevelEnabled: true,
    bevelThickness: 0.001,
    bevelSize: 0.001,
    bevelSegments: 2,
    curveSegments: 24,
  })
  const borderMesh = new THREE.Mesh(borderGeo, trimMat)
  borderMesh.name = `${id}-shield-border`
  borderMesh.position.set(0, -0.225, 0.038)

  // 内部深色旋转球体（圆球状态）
  const innerSphereRadius = 0.048
  const innerSphereMat = new THREE.MeshStandardMaterial({
    color: 0x1a1c1e,
    roughness: 0.35,
    metalness: 0.1,
  })
  const innerSphere = new THREE.Mesh(
    new THREE.SphereGeometry(innerSphereRadius, 32, 32),
    innerSphereMat,
  )
  innerSphere.name = `${id}-inner-sphere`
  innerSphere.position.set(0, -0.225, 0)

  // 镜头组件嵌入在内部圆球上
  const eye = createCameraEye(id, bodyMat)
  eye.position.set(0, 0, innerSphereRadius - 0.015)
  innerSphere.add(eye)

  camera.add(
    mount,
    neck,
    neckRing,
    dome,
    domeCap,
    vent,
    yokeConnector,
    capsuleCylinder,
    frontPlate,
    borderMesh,
    innerSphere,
  )

  camera.position.set(x, 2.78, z)
  camera.rotation.y = yaw

  camera.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos[id]
  })

  return camera
}
