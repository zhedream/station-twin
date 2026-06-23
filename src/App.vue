<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

type ViewMode = 'outside' | 'inside'

type DeviceInfo = {
  name: string
  status: string
  temperature: string
}

type CameraView = {
  position: [number, number, number]
  target: [number, number, number]
}

const defaultCameraViews: Record<ViewMode, CameraView> = {
  outside: {
    position: [0, 4.1, 8.5],
    target: [0, 1.2, 0],
  },
  inside: {
    position: [0, 3.4, 6.4],
    target: [0, 1.2, -0.2],
  },
}

const cameraViews: Record<ViewMode, CameraView> = structuredClone(defaultCameraViews)

const viewport = ref<HTMLDivElement | null>(null)
const viewMode = ref<ViewMode>('inside')
const selectedDevice = ref<DeviceInfo | null>(null)
const webglUnavailable = ref(false)

const sceneTitle = computed(() => (viewMode.value === 'outside' ? '站房外部' : '站房内部'))

let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let controls: OrbitControls
let animationId = 0
let resizeObserver: ResizeObserver | undefined
let clickableObjects: THREE.Object3D[] = []
let pointerDownPosition: THREE.Vector2 | null = null
const clickMoveThreshold = 6

const deviceInfos: Record<
  | 'air-conditioner-1'
  | 'air-conditioner-2'
  | 'gas-leak-screen'
  | 'temperature-humidity-screen'
  | 'exhaust-fan'
  | 'gas-analyzer'
  | 'other-analyzer'
  | 'particle-analyzer'
  | 'quality-control-unit',
  DeviceInfo
> = {
  'air-conditioner-1': {
    name: '空调1',
    status: '运行',
    temperature: '25.0°C',
  },
  'air-conditioner-2': {
    name: '空调2',
    status: '运行',
    temperature: '25.0°C',
  },
  'exhaust-fan': {
    name: '排风扇',
    status: '运行',
    temperature: '转速正常',
  },
  'gas-analyzer': {
    name: '气体分析仪',
    status: '离线',
    temperature: 'SO₂ 3 ug/m³ / CO 1 mg/m³ / O₃ 152 ug/m³',
  },
  'other-analyzer': {
    name: '其他',
    status: '离线',
    temperature: 'PM₁₀ - ug/m³',
  },
  'particle-analyzer': {
    name: '颗粒物分析仪',
    status: '离线',
    temperature: 'PM₂.₅ -',
  },
  'quality-control-unit': {
    name: '质控单元',
    status: '在线',
    temperature: 'SO₂ / CO / NO₂ / O₃ 正常',
  },
  'gas-leak-screen': {
    name: '标气泄露',
    status: '在线',
    temperature: 'SO2 / NO / CO 正常',
  },
  'temperature-humidity-screen': {
    name: '温湿度计',
    status: '在线',
    temperature: '25.7°C / 47.6%',
  },
}

function createMaterial(color: number, roughness = 0.75) {
  return new THREE.MeshStandardMaterial({
    color,
    roughness,
    metalness: 0.05,
  })
}

function createBox(
  name: string,
  size: [number, number, number],
  position: [number, number, number],
  color: number,
) {
  const mesh = new THREE.Mesh(new THREE.BoxGeometry(...size), createMaterial(color))
  mesh.name = name
  mesh.position.set(...position)
  mesh.castShadow = true
  mesh.receiveShadow = true
  return mesh
}

function createFlatPanel(
  name: string,
  size: [number, number],
  position: [number, number, number],
  color: number,
) {
  const mesh = new THREE.Mesh(
    new THREE.PlaneGeometry(...size),
    new THREE.MeshBasicMaterial({ color }),
  )
  mesh.name = name
  mesh.position.set(...position)
  return mesh
}

function createNameplateLabel(name: string, text: string, position: [number, number, number]) {
  const canvas = document.createElement('canvas')
  canvas.width = 512
  canvas.height = 128

  const context = canvas.getContext('2d')
  if (context) {
    context.clearRect(0, 0, canvas.width, canvas.height)
    context.fillStyle = '#111827'
    context.textAlign = 'center'
    context.textBaseline = 'middle'

    let fontSize = 50
    do {
      context.font = `600 ${fontSize}px "Microsoft YaHei", "PingFang SC", sans-serif`
      fontSize -= 2
    } while (context.measureText(text).width > 440 && fontSize > 28)

    context.fillText(text, canvas.width / 2, canvas.height / 2)
  }

  const texture = new THREE.CanvasTexture(canvas)
  texture.colorSpace = THREE.SRGBColorSpace

  const label = new THREE.Mesh(
    new THREE.PlaneGeometry(0.54, 0.095),
    new THREE.MeshBasicMaterial({
      map: texture,
      transparent: true,
      depthWrite: false,
    }),
  )
  label.name = name
  label.position.set(...position)
  return label
}

function createDeviceScreen(id: 'gas-leak-screen' | 'temperature-humidity-screen', x: number) {
  const screen = new THREE.Group()
  screen.name = id
  screen.userData.kind = 'device'
  screen.userData.deviceInfo = deviceInfos[id]

  const terminal = createBox(`${id}-terminal`, [0.48, 0.48, 0.08], [x - 0.4, 1.28, -1.62], 0xf2f6f8)
  const terminalFace = createBox(
    `${id}-terminal-face`,
    [0.34, 0.3, 0.03],
    [x - 0.4, 1.31, -1.56],
    0x09b84f,
  )

  screen.add(terminal, terminalFace)
  screen.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos[id]
  })

  return screen
}

function saveCurrentCameraView() {
  cameraViews[viewMode.value] = {
    position: camera.position.toArray() as [number, number, number],
    target: controls.target.toArray() as [number, number, number],
  }
}

function applyCameraView(mode: ViewMode) {
  const cameraView = cameraViews[mode]
  camera.position.set(...cameraView.position)
  controls.target.set(...cameraView.target)
  controls.update()
}

function addLights() {
  const ambient = new THREE.HemisphereLight(0xdcefff, 0x53635a, 2.6)
  scene.add(ambient)

  const sun = new THREE.DirectionalLight(0xffffff, 2.4)
  sun.position.set(5, 8, 4)
  sun.castShadow = true
  scene.add(sun)
}

function clearScene() {
  clickableObjects = []
  scene.clear()
  addLights()
}

// 构建 外部场景
function buildOutsideScene() {
  clearScene()
  scene.background = new THREE.Color(0xd9ecff)

  const ground = new THREE.Mesh(
    new THREE.PlaneGeometry(18, 12),
    new THREE.MeshStandardMaterial({ color: 0xaeb9aa, roughness: 0.9 }),
  )
  ground.rotation.x = -Math.PI / 2
  ground.receiveShadow = true
  scene.add(ground)

  const station = new THREE.Group()
  station.name = 'station'
  station.userData.kind = 'station'

  const body = createBox('station-body', [7.8, 2.8, 3.8], [0, 1.4, 0], 0xe7eaec)
  const roof = createBox('station-roof', [8.4, 0.35, 4.4], [0, 2.98, 0], 0x76808c)
  const door = createBox('station-door', [1, 1.8, 0.06], [0, 0.9, 1.94], 0x5f6d7b)
  const step = createBox('station-step', [1.4, 0.18, 0.7], [0, 0.09, 2.35], 0xb8c0c7)

  station.add(body, roof, door, step)
  station.traverse((object) => {
    object.userData.kind = 'station'
  })
  scene.add(station)
  clickableObjects.push(station)

  const path = new THREE.Mesh(
    new THREE.PlaneGeometry(2.1, 4),
    new THREE.MeshStandardMaterial({ color: 0xc6c9c4, roughness: 0.85 }),
  )
  path.rotation.x = -Math.PI / 2
  path.position.set(0, 0.01, 4)
  scene.add(path)

  applyCameraView('outside')
}

// 空调
function createAirConditioner(id: 'air-conditioner-1' | 'air-conditioner-2', x: number) {
  const airConditioner = new THREE.Group()
  airConditioner.name = id
  airConditioner.userData.kind = 'device'
  airConditioner.userData.deviceInfo = deviceInfos[id]

  const unit = createBox(`${id}-unit`, [1.6, 0.42, 0.34], [x, 2.1, -1.54], 0xf6f7f4)
  const vent = createBox(`${id}-vent`, [1.35, 0.06, 0.04], [x, 1.92, -1.34], 0x9fa8ad)
  const statusLight = new THREE.Mesh(
    new THREE.CylinderGeometry(0.052, 0.052, 0.018, 28),
    new THREE.MeshStandardMaterial({
      color: 0x2fbf68,
      emissive: 0x0a6f35,
      emissiveIntensity: 0.45,
      roughness: 0.55,
    }),
  )
  statusLight.rotation.x = Math.PI / 2
  statusLight.position.set(x + 0.62, 2.14, -1.33)

  airConditioner.add(unit, vent, statusLight)
  airConditioner.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos[id]
  })

  return airConditioner
}

// 排风扇
function createExhaustFan() {
  const fan = new THREE.Group()
  fan.name = 'exhaust-fan'
  fan.userData.kind = 'device'
  fan.userData.deviceInfo = deviceInfos['exhaust-fan']

  const centerX = -0.45
  const centerY = 2.08
  const centerZ = -1.52
  const panel = createBox(
    'exhaust-fan-panel',
    [0.68, 0.68, 0.08],
    [centerX, centerY, -1.62],
    0xdbe6eb,
  )
  const bladeMaterial = new THREE.MeshStandardMaterial({ color: 0x6f818b, roughness: 0.7 })
  const bladeShape = new THREE.Shape()
  bladeShape.moveTo(0, 0)
  bladeShape.lineTo(0.23, 0.06)
  bladeShape.lineTo(0.08, 0.2)
  bladeShape.lineTo(0, 0)
  const bladeGeometry = new THREE.ShapeGeometry(bladeShape)

  const blades = new THREE.Group()
  blades.name = 'exhaust-fan-blades'
  blades.position.set(centerX, centerY, centerZ)
  ;[0, Math.PI / 2, Math.PI, (Math.PI * 3) / 2].forEach((rotation) => {
    const blade = new THREE.Mesh(bladeGeometry, bladeMaterial)
    blade.name = 'exhaust-fan-blade'
    blade.rotation.z = rotation
    blades.add(blade)
  })

  const hub = new THREE.Mesh(
    new THREE.SphereGeometry(0.07, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x647681, roughness: 0.7 }),
  )
  hub.name = 'exhaust-fan-hub'
  hub.position.set(centerX, centerY, -1.49)

  fan.add(panel, blades, hub)
  fan.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['exhaust-fan']
  })

  return fan
}

// 质控单元
function createQualityControlUnit(x: number) {
  const unit = new THREE.Group()
  unit.name = 'quality-control-unit'
  unit.userData.kind = 'device'
  unit.userData.deviceInfo = deviceInfos['quality-control-unit']

  const z = -1.18
  const frontZ = z + 0.161
  const detailZ = z + 0.162
  const body = createBox('quality-control-unit-body', [0.76, 1.18, 0.32], [x, 0.67, z], 0xf4f7f8)
  body.receiveShadow = false
  const header = createFlatPanel(
    'quality-control-unit-header',
    [0.64, 0.16],
    [x, 1.16, frontZ],
    0xffffff,
  )
  const headerLabel = createNameplateLabel('quality-control-unit-header-label', '质控单元', [
    x,
    1.16,
    detailZ,
  ])
  const upperDoor = createFlatPanel(
    'quality-control-unit-upper-door',
    [0.64, 0.34],
    [x, 0.62, frontZ],
    0xe8ebef,
  )
  const lowerDoor = createFlatPanel(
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

// 颗粒物分析仪
function createParticleAnalyzer(x: number) {
  const analyzer = new THREE.Group()
  analyzer.name = 'particle-analyzer'
  analyzer.userData.kind = 'device'
  analyzer.userData.deviceInfo = deviceInfos['particle-analyzer']

  const z = -1.18
  const frontZ = z + 0.161
  const detailZ = z + 0.162
  const body = createBox('particle-analyzer-body', [0.76, 1.48, 0.32], [x, 0.82, z], 0xf4f7f8)
  body.receiveShadow = false
  const header = createFlatPanel(
    'particle-analyzer-header',
    [0.64, 0.18],
    [x, 1.45, frontZ],
    0xffffff,
  )
  const headerLabel = createNameplateLabel('particle-analyzer-header-label', '颗粒物分析仪', [
    x,
    1.45,
    detailZ,
  ])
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
  const screen = createFlatPanel(
    'particle-analyzer-screen',
    [0.58, 0.28],
    [x, 1.15, frontZ],
    0xd9d9d9,
  )
  const upperBox = createFlatPanel(
    'particle-analyzer-upper-box',
    [0.64, 0.26],
    [x, 0.82, frontZ],
    0xe8ebef,
  )
  const middleDoor = createFlatPanel(
    'particle-analyzer-middle-door',
    [0.64, 0.26],
    [x, 0.51, frontZ],
    0xe8ebef,
  )
  const lowerDoor = createFlatPanel(
    'particle-analyzer-lower-door',
    [0.64, 0.26],
    [x, 0.2, frontZ],
    0xe8ebef,
  )
  const middleHandle = createFlatPanel(
    'particle-analyzer-middle-handle',
    [0.04, 0.1],
    [x - 0.28, 0.51, detailZ],
    0x9aa5ad,
  )
  const lowerHandle = createFlatPanel(
    'particle-analyzer-lower-handle',
    [0.04, 0.1],
    [x - 0.28, 0.2, detailZ],
    0x9aa5ad,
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

// 气体分析仪
function createGasAnalyzer(x: number) {
  const analyzer = new THREE.Group()
  analyzer.name = 'gas-analyzer'
  analyzer.userData.kind = 'device'
  analyzer.userData.deviceInfo = deviceInfos['gas-analyzer']

  const z = -1.18
  const frontZ = z + 0.161
  const detailZ = z + 0.162
  const body = createBox('gas-analyzer-body', [0.76, 1.48, 0.32], [x, 0.82, z], 0xf4f7f8)
  body.receiveShadow = false
  const header = createFlatPanel('gas-analyzer-header', [0.64, 0.18], [x, 1.45, frontZ], 0xffffff)
  const headerLabel = createNameplateLabel('gas-analyzer-header-label', '气体分析仪', [
    x,
    1.45,
    detailZ,
  ])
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

  ;[1.12, 0.78, 0.44].forEach((y, index) => {
    const panel = createFlatPanel(
      `gas-analyzer-panel-${index + 1}`,
      [0.58, 0.26],
      [x, y, frontZ],
      0xd9d9d9,
    )
    analyzer.add(panel)
  })

  analyzer.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['gas-analyzer']
  })

  return analyzer
}

// 其他仪器
function createOtherAnalyzer(x: number) {
  const analyzer = new THREE.Group()
  analyzer.name = 'other-analyzer'
  analyzer.userData.kind = 'device'
  analyzer.userData.deviceInfo = deviceInfos['other-analyzer']

  const z = -1.18
  const frontZ = z + 0.161
  const detailZ = z + 0.162
  const body = createBox('other-analyzer-body', [0.76, 1.48, 0.32], [x, 0.82, z], 0xf4f7f8)
  body.receiveShadow = false
  const header = createFlatPanel('other-analyzer-header', [0.64, 0.18], [x, 1.45, frontZ], 0xffffff)
  const headerLabel = createNameplateLabel('other-analyzer-header-label', '其他', [
    x,
    1.45,
    detailZ,
  ])
  const topPanel = createFlatPanel(
    'other-analyzer-panel',
    [0.58, 0.28],
    [x, 1.15, frontZ],
    0xd9d9d9,
  )
  const upperDoor = createFlatPanel(
    'other-analyzer-upper-door',
    [0.64, 0.42],
    [x, 0.78, frontZ],
    0xe8ebef,
  )
  const lowerDoor = createFlatPanel(
    'other-analyzer-lower-door',
    [0.64, 0.42],
    [x, 0.34, frontZ],
    0xe8ebef,
  )
  const upperHandle = createFlatPanel(
    'other-analyzer-upper-handle',
    [0.04, 0.12],
    [x - 0.28, 0.78, detailZ],
    0x9aa5ad,
  )
  const lowerHandle = createFlatPanel(
    'other-analyzer-lower-handle',
    [0.04, 0.12],
    [x - 0.28, 0.34, detailZ],
    0x9aa5ad,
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

  analyzer.add(
    body,
    header,
    headerLabel,
    topPanel,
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

// 构建 内部场景
function buildInsideScene() {
  clearScene()
  scene.background = new THREE.Color(0xeef4f8)

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(7.4, 3.4),
    new THREE.MeshStandardMaterial({ color: 0xc9d0d2, roughness: 0.85 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)

  const backWall = createBox('back-wall', [7.4, 2.8, 0.12], [0, 1.4, -1.7], 0xe9edf0)
  const leftWall = createBox('left-wall', [0.12, 2.8, 3.4], [-3.7, 1.4, 0], 0xdfe6ea)
  const rightWall = createBox('right-wall', [0.12, 2.8, 3.4], [3.7, 1.4, 0], 0xdfe6ea)
  scene.add(backWall, leftWall, rightWall)

  const leftAirConditioner = createAirConditioner('air-conditioner-1', -1.6)
  const rightAirConditioner = createAirConditioner('air-conditioner-2', 1.6)
  const exhaustFan = createExhaustFan()
  const qualityControlUnit = createQualityControlUnit(0.35)
  const particleAnalyzer = createParticleAnalyzer(1.2)
  const gasAnalyzer = createGasAnalyzer(2.05)
  const otherAnalyzer = createOtherAnalyzer(2.9)
  const gasLeakScreen = createDeviceScreen('gas-leak-screen', -1.6)
  const temperatureHumidityScreen = createDeviceScreen('temperature-humidity-screen', 1.6)
  scene.add(
    leftAirConditioner,
    rightAirConditioner,
    exhaustFan,
    qualityControlUnit,
    particleAnalyzer,
    gasAnalyzer,
    otherAnalyzer,
    gasLeakScreen,
    temperatureHumidityScreen,
  )
  clickableObjects.push(
    leftAirConditioner,
    rightAirConditioner,
    exhaustFan,
    qualityControlUnit,
    particleAnalyzer,
    gasAnalyzer,
    otherAnalyzer,
    gasLeakScreen,
    temperatureHumidityScreen,
  )

  applyCameraView('inside')
}

function enterInside() {
  saveCurrentCameraView()
  viewMode.value = 'inside'
  selectedDevice.value = null
  buildInsideScene()
}

function enterOutside() {
  saveCurrentCameraView()
  viewMode.value = 'outside'
  selectedDevice.value = null
  buildOutsideScene()
}

function onPointerDown(event: PointerEvent) {
  pointerDownPosition = new THREE.Vector2(event.clientX, event.clientY)
}

function onSceneClick(event: MouseEvent) {
  if (!viewport.value) return

  if (pointerDownPosition) {
    const pointerUpPosition = new THREE.Vector2(event.clientX, event.clientY)
    const moveDistance = pointerDownPosition.distanceTo(pointerUpPosition)
    pointerDownPosition = null

    if (moveDistance > clickMoveThreshold) return
  }

  const bounds = viewport.value.getBoundingClientRect()
  const pointer = new THREE.Vector2(
    ((event.clientX - bounds.left) / bounds.width) * 2 - 1,
    -((event.clientY - bounds.top) / bounds.height) * 2 + 1,
  )
  const raycaster = new THREE.Raycaster()
  raycaster.setFromCamera(pointer, camera)

  const hits = raycaster.intersectObjects(clickableObjects, true)
  const kind = hits[0]?.object.userData.kind

  if (kind === 'station') {
    enterInside()
  }

  if (kind === 'device') {
    selectedDevice.value = hits[0]?.object.userData.deviceInfo ?? null
  }
}

function resizeRenderer() {
  if (!viewport.value) return

  const width = viewport.value.clientWidth
  const height = viewport.value.clientHeight
  camera.aspect = width / height
  camera.updateProjectionMatrix()
  renderer.setSize(width, height)
}

function animate() {
  controls.update()
  renderer.render(scene, camera)
  animationId = requestAnimationFrame(animate)
}

function initScene() {
  if (!viewport.value) return

  if (typeof WebGLRenderingContext === 'undefined') {
    webglUnavailable.value = true
    return
  }

  scene = new THREE.Scene()
  camera = new THREE.PerspectiveCamera(45, 1, 0.1, 100)
  renderer = new THREE.WebGLRenderer({
    antialias: true,
    preserveDrawingBuffer: import.meta.env.DEV,
  })
  renderer.setPixelRatio(Math.min(window.devicePixelRatio, 2))
  renderer.shadowMap.enabled = true
  renderer.outputColorSpace = THREE.SRGBColorSpace
  viewport.value.appendChild(renderer.domElement)

  controls = new OrbitControls(camera, renderer.domElement)
  controls.enableDamping = true
  controls.maxPolarAngle = Math.PI / 2.05
  controls.minDistance = 2.5
  controls.maxDistance = 12

  viewport.value.addEventListener('pointerdown', onPointerDown)
  viewport.value.addEventListener('click', onSceneClick)
  resizeObserver = new ResizeObserver(resizeRenderer)
  resizeObserver.observe(viewport.value)

  buildInsideScene()
  resizeRenderer()
  animate()
}

onMounted(initScene)

onBeforeUnmount(() => {
  cancelAnimationFrame(animationId)
  resizeObserver?.disconnect()
  viewport.value?.removeEventListener('pointerdown', onPointerDown)
  viewport.value?.removeEventListener('click', onSceneClick)
  controls?.dispose()
  renderer?.dispose()
})
</script>

<template>
  <main class="app-shell">
    <section class="scene-frame" aria-label="站房三维白模">
      <div ref="viewport" class="scene-viewport">
        <div v-if="webglUnavailable" class="webgl-fallback">当前环境不支持 WebGL</div>
      </div>

      <header class="scene-header">
        <div>
          <p class="eyebrow">Station Twin MVP</p>
          <h1>{{ sceneTitle }}</h1>
        </div>
        <button
          v-if="viewMode === 'outside'"
          class="ghost-button"
          type="button"
          @click="enterInside"
        >
          进入内部
        </button>
        <button v-else class="ghost-button" type="button" @click="enterOutside">返回外部</button>
      </header>

      <aside v-if="selectedDevice" class="device-panel" aria-label="设备信息">
        <p class="panel-kicker">设备</p>
        <h2>{{ selectedDevice.name }}</h2>
        <dl>
          <div>
            <dt>状态</dt>
            <dd>{{ selectedDevice.status }}</dd>
          </div>
          <div>
            <dt>温度</dt>
            <dd>{{ selectedDevice.temperature }}</dd>
          </div>
        </dl>
      </aside>
    </section>
  </main>
</template>

<style scoped>
:global(*) {
  box-sizing: border-box;
}

:global(body) {
  margin: 0;
  min-width: 320px;
  background: #18202a;
  color: #16212d;
  font-family:
    Inter,
    ui-sans-serif,
    system-ui,
    -apple-system,
    BlinkMacSystemFont,
    'Segoe UI',
    sans-serif;
}

:global(button) {
  font: inherit;
}

.app-shell {
  min-height: 100vh;
  background: #18202a;
}

.scene-frame {
  position: relative;
  min-height: 100vh;
  overflow: hidden;
}

.scene-viewport {
  position: absolute;
  inset: 0;
  cursor: grab;
}

.scene-viewport:active {
  cursor: grabbing;
}

.scene-viewport :deep(canvas) {
  display: block;
  width: 100%;
  height: 100%;
}

.scene-header {
  position: absolute;
  top: 20px;
  left: 20px;
  right: 20px;
  z-index: 2;
  display: flex;
  align-items: flex-start;
  justify-content: space-between;
  gap: 16px;
  pointer-events: none;
}

.scene-header > * {
  pointer-events: auto;
}

.eyebrow,
.panel-kicker {
  margin: 0 0 6px;
  color: #587082;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: uppercase;
}

h1,
h2 {
  margin: 0;
  letter-spacing: 0;
}

h1 {
  color: #16212d;
  font-size: clamp(28px, 5vw, 52px);
  line-height: 1;
}

h2 {
  color: #17212b;
  font-size: 20px;
  line-height: 1.2;
}

.ghost-button {
  min-height: 40px;
  border: 1px solid rgba(22, 33, 45, 0.24);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.78);
  color: #17212b;
  cursor: pointer;
  padding: 0 14px;
}

.ghost-button:hover {
  background: #ffffff;
}

.device-panel {
  position: absolute;
  top: 96px;
  right: 20px;
  z-index: 2;
  width: min(280px, calc(100vw - 40px));
  border: 1px solid rgba(22, 33, 45, 0.12);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.86);
  box-shadow: 0 18px 48px rgba(14, 24, 34, 0.16);
  padding: 16px;
}

dl {
  display: grid;
  gap: 10px;
  margin: 16px 0 0;
}

dl div {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  border-top: 1px solid rgba(22, 33, 45, 0.12);
  padding-top: 10px;
}

dt {
  color: #587082;
  font-size: 13px;
}

dd {
  margin: 0;
  color: #17212b;
  font-size: 14px;
  font-weight: 700;
}

.webgl-fallback {
  display: grid;
  min-height: 100vh;
  place-items: center;
  background: #eef4f8;
  color: #17212b;
  font-size: 16px;
}

@media (max-width: 640px) {
  .scene-header {
    top: 14px;
    left: 14px;
    right: 14px;
  }

  .device-panel {
    top: auto;
    right: 14px;
    bottom: 14px;
    left: 14px;
    width: auto;
  }
}
</style>
