import * as THREE from 'three'
import type { DeviceInfoMap } from '../types/device'

/** 天花板高度 */
const CEILING_Y = 2.8
/** 主管半径（银色段） */
const PIPE_RADIUS = 0.035
/** 蓝色段半径 */
const BLUE_RADIUS = 0.052
/** 蓝色段顶部 Y */
const BLUE_TOP_Y = 0.66
/** 水平分管半径 */
const BRANCH_RADIUS = 0.025

const STEEL_COLOR = 0xc9cdd4
const BLUE_COLOR = 0x5b7fa6

/**
 * 创建主立柱（银 + 蓝两段）
 */
function createMainPipes(): THREE.Group {
  const group = new THREE.Group()
  group.name = 'sampling-manifold-pipes'

  const steelMat = new THREE.MeshStandardMaterial({
    color: STEEL_COLOR,
    roughness: 0.35,
    metalness: 0.45,
  })
  const blueMat = new THREE.MeshStandardMaterial({
    color: BLUE_COLOR,
    roughness: 0.6,
    metalness: 0.1,
  })

  // 银色上段
  const upperHeight = CEILING_Y - BLUE_TOP_Y
  const upper = new THREE.Mesh(
    new THREE.CylinderGeometry(PIPE_RADIUS, PIPE_RADIUS, upperHeight, 32),
    steelMat,
  )
  upper.name = 'sampling-manifold-upper'
  upper.position.set(0, BLUE_TOP_Y + upperHeight / 2, 0)
  group.add(upper)

  // 顶部封头
  const topCap = new THREE.Mesh(
    new THREE.CylinderGeometry(PIPE_RADIUS + 0.008, PIPE_RADIUS + 0.008, 0.014, 32),
    steelMat,
  )
  topCap.name = 'sampling-manifold-top-cap'
  topCap.position.set(0, CEILING_Y - 0.007, 0)
  group.add(topCap)

  // 蓝色渐扩（银色 → 蓝色过渡）
  const reducer = new THREE.Mesh(
    new THREE.CylinderGeometry(0.03, BLUE_RADIUS, 0.28, 32),
    blueMat,
  )
  reducer.name = 'sampling-manifold-reducer'
  reducer.position.set(0, BLUE_TOP_Y - 0.14, 0)
  group.add(reducer)

  // 蓝色下段
  const lowerHeight = BLUE_TOP_Y - 0.28 - 0.015
  const lower = new THREE.Mesh(
    new THREE.CylinderGeometry(BLUE_RADIUS, BLUE_RADIUS, lowerHeight, 32),
    blueMat,
  )
  lower.name = 'sampling-manifold-lower'
  lower.position.set(0, 0.015 + lowerHeight / 2, 0)
  group.add(lower)

  // 底部封盖
  const bottomCap = new THREE.Mesh(
    new THREE.CylinderGeometry(BLUE_RADIUS + 0.008, BLUE_RADIUS + 0.008, 0.015, 32),
    steelMat,
  )
  bottomCap.name = 'sampling-manifold-bottom-cap'
  bottomCap.position.set(0, 0.0075, 0)
  group.add(bottomCap)

  return group
}

/**
 * 创建黑色控制盒（挂在立柱银色段中上部）
 */
function createControlBox(): THREE.Group {
  const box = new THREE.Group()
  box.name = 'sampling-manifold-control-box'

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x22262c,
    roughness: 0.55,
    metalness: 0.1,
  })

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.17, 0.22, 0.13), bodyMat)
  body.name = 'sampling-manifold-box-body'
  box.add(body)

  const steelMat = new THREE.MeshStandardMaterial({
    color: STEEL_COLOR,
    roughness: 0.35,
    metalness: 0.45,
  })

  // 抱箍
  for (const [suffix, y] of [
    ['top', 0.125],
    ['bottom', -0.125],
  ] as const) {
    const clamp = new THREE.Mesh(
      new THREE.CylinderGeometry(PIPE_RADIUS + 0.008, PIPE_RADIUS + 0.008, 0.02, 24),
      steelMat,
    )
    clamp.name = `sampling-manifold-box-clamp-${suffix}`
    clamp.position.set(0, y, 0)
    box.add(clamp)
  }

  // 屏幕
  const screenFrame = new THREE.Mesh(
    new THREE.PlaneGeometry(0.09, 0.05),
    new THREE.MeshBasicMaterial({ color: 0xb8c4bc }),
  )
  screenFrame.name = 'sampling-manifold-box-screen-frame'
  screenFrame.position.set(0, 0.04, 0.066)
  box.add(screenFrame)

  const screenInner = new THREE.Mesh(
    new THREE.PlaneGeometry(0.07, 0.032),
    new THREE.MeshBasicMaterial({ color: 0x2e3b34 }),
  )
  screenInner.name = 'sampling-manifold-box-screen'
  screenInner.position.set(0, 0.04, 0.0665)
  box.add(screenInner)

  const slotMat = new THREE.MeshBasicMaterial({ color: 0x4a5058 })
  for (let i = 0; i < 2; i++) {
    const slot = new THREE.Mesh(new THREE.PlaneGeometry(0.1, 0.008), slotMat)
    slot.name = `sampling-manifold-box-slot-${i}`
    slot.position.set(0, -0.035 - i * 0.025, 0.0661)
    box.add(slot)
  }

  return box
}

/**
 * 创建管上小风扇（蓝外圈 + 6 螺丝点 + 4 片泪滴叶片 + 双色中心毂）
 */
function createBranchFan(): THREE.Group {
  const fanGroup = new THREE.Group()
  fanGroup.name = 'sampling-manifold-branch-fan'

  const ringOuterR = 0.038
  const ringInnerR = 0.03
  const ringDepth = 0.008

  // 蓝色外圈壳体（#3375cc，比管体更醒目）
  const ringMat = new THREE.MeshStandardMaterial({
    color: 0x3375cc,
    roughness: 0.55,
    metalness: 0.15,
  })
  const ringShape = new THREE.Shape()
  ringShape.absarc(0, 0, ringOuterR, 0, Math.PI * 2, false)
  const ringHole = new THREE.Path()
  ringHole.absarc(0, 0, ringInnerR, 0, Math.PI * 2, true)
  ringShape.holes.push(ringHole)
  const ring = new THREE.Mesh(
    new THREE.ExtrudeGeometry(ringShape, {
      depth: ringDepth,
      bevelEnabled: false,
      curveSegments: 48,
    }),
    ringMat,
  )
  ring.name = 'sampling-manifold-fan-housing'
  ring.position.z = -ringDepth / 2
  fanGroup.add(ring)

  // 外圈 6 个白色螺丝点（均匀分布）
  const screwMat = new THREE.MeshStandardMaterial({
    color: 0xffffff,
    roughness: 0.35,
    metalness: 0.05,
  })
  const screwR = (ringOuterR + ringInnerR) / 2
  const screwRadius = 0.0028
  for (let i = 0; i < 6; i++) {
    const angle = (Math.PI * 2 * i) / 6 - Math.PI / 2
    const screw = new THREE.Mesh(
      new THREE.CylinderGeometry(screwRadius, screwRadius, 0.002, 12),
      screwMat,
    )
    screw.name = `sampling-manifold-fan-screw-${i}`
    screw.rotation.x = Math.PI / 2
    screw.position.set(Math.cos(angle) * screwR, Math.sin(angle) * screwR, ringDepth / 2 + 0.001)
    fanGroup.add(screw)
  }

  // 4 片泪滴形叶片（外宽内窄，略带顺时针偏转）
  const bladeMat = new THREE.MeshStandardMaterial({
    color: 0xe8eaed,
    roughness: 0.4,
    metalness: 0.05,
  })
  const bladeShape = new THREE.Shape()
  bladeShape.moveTo(0.004, 0)
  bladeShape.quadraticCurveTo(0.012, 0.01, 0.024, 0.008)
  bladeShape.quadraticCurveTo(0.03, 0.002, 0.028, -0.006)
  bladeShape.quadraticCurveTo(0.018, -0.012, 0.006, -0.004)
  bladeShape.quadraticCurveTo(0.003, -0.001, 0.004, 0)
  const bladeGeom = new THREE.ExtrudeGeometry(bladeShape, {
    depth: 0.0025,
    bevelEnabled: false,
    curveSegments: 16,
  })

  const blades = new THREE.Group()
  blades.name = 'sampling-manifold-fan-blades'
  // 整体略顺时针偏转，贴近示意图姿态
  blades.rotation.z = -Math.PI / 12
  for (let i = 0; i < 4; i++) {
    const blade = new THREE.Mesh(bladeGeom, bladeMat)
    blade.name = `sampling-manifold-fan-blade-${i}`
    blade.rotation.z = (Math.PI / 2) * i
    blade.position.z = -0.001
    blades.add(blade)
  }
  fanGroup.add(blades)

  // 中心毂：深灰外圈 + 白色圆心
  const hubOuter = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0075, 0.0075, 0.004, 20),
    new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: 0.4, metalness: 0.2 }),
  )
  hubOuter.name = 'sampling-manifold-fan-hub-outer'
  hubOuter.rotation.x = Math.PI / 2
  hubOuter.position.z = 0.001
  fanGroup.add(hubOuter)

  const hubInner = new THREE.Mesh(
    new THREE.CylinderGeometry(0.0035, 0.0035, 0.0045, 16),
    new THREE.MeshStandardMaterial({ color: 0xffffff, roughness: 0.35 }),
  )
  hubInner.name = 'sampling-manifold-fan-hub-inner'
  hubInner.rotation.x = Math.PI / 2
  hubInner.position.z = 0.0015
  fanGroup.add(hubInner)

  return fanGroup
}

/**
 * 创建水平蓝色分管（从蓝色柱段接到左侧墙壁）+ 管上小风扇
 * @param wallOffsetX - 墙壁相对立柱的 X 偏移
 */
function createBranchPipe(wallOffsetX: number): THREE.Group {
  const group = new THREE.Group()
  group.name = 'sampling-manifold-branch'

  const blueMat = new THREE.MeshStandardMaterial({
    color: BLUE_COLOR,
    roughness: 0.6,
    metalness: 0.1,
  })

  // 分管高度（在蓝色段中部）
  const pipeY = 0.35
  // 从蓝色柱表面到墙壁的总长度
  const pipeLength = -(wallOffsetX + BLUE_RADIUS)

  // 水平分管主体
  const pipe = new THREE.Mesh(
    new THREE.CylinderGeometry(BRANCH_RADIUS, BRANCH_RADIUS, pipeLength, 24),
    blueMat,
  )
  pipe.name = 'sampling-manifold-branch-pipe'
  pipe.rotation.z = Math.PI / 2 // 水平转 X 方向
  pipe.position.set(wallOffsetX + pipeLength / 2, pipeY, 0)
  group.add(pipe)

  // 分管与立柱连接处的三通/法兰
  const tee = new THREE.Mesh(
    new THREE.CylinderGeometry(BRANCH_RADIUS + 0.006, BRANCH_RADIUS + 0.006, 0.012, 24),
    new THREE.MeshStandardMaterial({ color: STEEL_COLOR, roughness: 0.35, metalness: 0.45 }),
  )
  tee.name = 'sampling-manifold-branch-tee'
  tee.rotation.z = Math.PI / 2
  tee.position.set(-BLUE_RADIUS - 0.006, pipeY, 0)
  group.add(tee)

  // 分管末端（贴墙处）封盖
  const endCap = new THREE.Mesh(
    new THREE.CylinderGeometry(BRANCH_RADIUS + 0.004, BRANCH_RADIUS + 0.004, 0.01, 24),
    new THREE.MeshStandardMaterial({ color: STEEL_COLOR, roughness: 0.35, metalness: 0.45 }),
  )
  endCap.name = 'sampling-manifold-branch-end-cap'
  endCap.rotation.z = Math.PI / 2
  endCap.position.set(wallOffsetX - 0.005, pipeY, 0)
  group.add(endCap)

  // ——— 管上小风扇（蓝外圈 + 6 螺丝点 + 4 片叶片，参考第二张示意图） ———
  const fanGroup = createBranchFan()
  // 风扇立在分管前方（+Z 侧），中间偏左墙
  const fanPos = wallOffsetX * 0.65
  fanGroup.position.set(fanPos, pipeY, BRANCH_RADIUS + 0.006)
  group.add(fanGroup)

  return group
}

/**
 * 创建墙壁黑色面板（软管连接端）
 */
function createWallPanel(): THREE.Group {
  const panel = new THREE.Group()
  panel.name = 'sampling-manifold-wall-panel'

  const bodyMat = new THREE.MeshStandardMaterial({
    color: 0x22262c,
    roughness: 0.5,
    metalness: 0.05,
  })

  const body = new THREE.Mesh(new THREE.BoxGeometry(0.02, 0.16, 0.14), bodyMat)
  body.name = 'sampling-manifold-wall-panel-body'
  panel.add(body)

  const boss = new THREE.Mesh(
    new THREE.CylinderGeometry(0.024, 0.026, 0.015, 20),
    bodyMat,
  )
  boss.name = 'sampling-manifold-wall-panel-boss'
  boss.rotation.z = -Math.PI / 2
  boss.position.set(0.014, 0, 0)
  panel.add(boss)

  return panel
}

/**
 * 创建连接立柱到墙壁面板的软管
 * @param wallOffsetX - 墙壁面板距立柱原点的 X 偏移
 * @param wallOffsetZ - 墙壁面板距立柱原点的 Z 偏移
 */
function createHose(wallOffsetX: number, wallOffsetZ: number): THREE.Mesh {
  const midX = wallOffsetX / 2
  const midZ = wallOffsetZ / 2
  const curve = new THREE.CatmullRomCurve3([
    new THREE.Vector3(0, 1.15, 0),
    new THREE.Vector3(midX + 0.04, 1.2, midZ + 0.02),
    new THREE.Vector3(midX - 0.03, 1.08, midZ - 0.02),
    new THREE.Vector3(wallOffsetX, 1.15, wallOffsetZ),
  ])
  return new THREE.Mesh(
    new THREE.TubeGeometry(curve, 20, 0.012, 10),
    new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: 0.7 }),
  )
}

/**
 * 创建采样总管（落地立柱 + 蓝色分管到左墙 + 小风扇 + 软管墙壁面板）
 * @param x - X 轴位置（立柱中心）
 * @param z - Z 轴位置
 * @param deviceInfos - 设备信息映射
 */
export function createSamplingManifold(
  x: number,
  z: number,
  deviceInfos: DeviceInfoMap,
): THREE.Group {
  const manifold = new THREE.Group()
  manifold.name = 'sampling-manifold'
  manifold.userData.kind = 'device'
  manifold.userData.deviceInfo = deviceInfos['sampling-manifold']

  // 落地底板
  const basePlate = new THREE.Mesh(
    new THREE.BoxGeometry(0.26, 0.02, 0.26),
    new THREE.MeshStandardMaterial({ color: 0x9aa4b0, roughness: 0.65 }),
  )
  basePlate.name = 'sampling-manifold-base'
  basePlate.position.set(0, 0.01, 0)
  basePlate.castShadow = true
  basePlate.receiveShadow = true
  manifold.add(basePlate)

  // 主立柱
  manifold.add(createMainPipes())

  // 黑色控制盒
  const controlBox = createControlBox()
  controlBox.position.set(0, 1.78, 0)
  manifold.add(controlBox)

  // 水平蓝色分管（到左墙）+ 管上小风扇
  const leftWallInnerX = -3.64
  const wallOffsetX = leftWallInnerX - x
  manifold.add(createBranchPipe(wallOffsetX))

  // 墙壁黑色面板（左墙内表面）
  const panelHalfDepth = 0.01
  const wallPanel = createWallPanel()
  wallPanel.position.set(wallOffsetX + panelHalfDepth, 1.15, 0.15)
  manifold.add(wallPanel)

  // 立柱到墙壁面板的软管
  manifold.add(createHose(wallOffsetX + panelHalfDepth, 0.15))

  manifold.position.set(x, 0, z)

  manifold.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['sampling-manifold']
  })

  return manifold
}
