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

const viewport = ref<HTMLDivElement | null>(null)
const viewMode = ref<ViewMode>('outside')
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

const airConditionerInfo: DeviceInfo = {
  name: '壁挂空调',
  status: '运行',
  temperature: '25.0°C',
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

  const body = createBox('station-body', [5.4, 2.8, 3.6], [0, 1.4, 0], 0xe7eaec)
  const roof = createBox('station-roof', [6, 0.35, 4.2], [0, 2.98, 0], 0x76808c)
  const door = createBox('station-door', [1, 1.8, 0.06], [0, 0.9, 1.83], 0x5f6d7b)
  const step = createBox('station-step', [1.4, 0.18, 0.7], [0, 0.09, 2.25], 0xb8c0c7)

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

  camera.position.set(6, 4.2, 6)
  controls.target.set(0, 1.2, 0)
  controls.update()
}

function buildInsideScene() {
  clearScene()
  scene.background = new THREE.Color(0xeef4f8)

  const floor = new THREE.Mesh(
    new THREE.PlaneGeometry(5.2, 4.2),
    new THREE.MeshStandardMaterial({ color: 0xc9d0d2, roughness: 0.85 }),
  )
  floor.rotation.x = -Math.PI / 2
  floor.receiveShadow = true
  scene.add(floor)

  const backWall = createBox('back-wall', [5.2, 2.8, 0.12], [0, 1.4, -2.1], 0xe9edf0)
  const leftWall = createBox('left-wall', [0.12, 2.8, 4.2], [-2.6, 1.4, 0], 0xdfe6ea)
  const rightWall = createBox('right-wall', [0.12, 2.8, 4.2], [2.6, 1.4, 0], 0xdfe6ea)
  scene.add(backWall, leftWall, rightWall)

  const airConditioner = new THREE.Group()
  airConditioner.name = 'air-conditioner'
  airConditioner.userData.kind = 'air-conditioner'

  const unit = createBox('air-conditioner-unit', [1.6, 0.42, 0.34], [0, 2.1, -1.94], 0xf6f7f4)
  const vent = createBox('air-conditioner-vent', [1.35, 0.06, 0.04], [0, 1.92, -1.74], 0x9fa8ad)
  const statusLight = new THREE.Mesh(
    new THREE.SphereGeometry(0.055, 16, 12),
    new THREE.MeshStandardMaterial({ color: 0x22c55e, emissive: 0x0a8f3d, emissiveIntensity: 1.2 }),
  )
  statusLight.position.set(0.62, 2.14, -1.73)

  airConditioner.add(unit, vent, statusLight)
  airConditioner.traverse((object) => {
    object.userData.kind = 'air-conditioner'
  })
  scene.add(airConditioner)
  clickableObjects.push(airConditioner)

  camera.position.set(1.5, 1.85, 1.8)
  controls.target.set(0, 1.7, -1.75)
  controls.update()
}

function enterInside() {
  viewMode.value = 'inside'
  selectedDevice.value = null
  buildInsideScene()
}

function enterOutside() {
  viewMode.value = 'outside'
  selectedDevice.value = null
  buildOutsideScene()
}

function onSceneClick(event: MouseEvent) {
  if (!viewport.value) return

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

  if (kind === 'air-conditioner') {
    selectedDevice.value = airConditionerInfo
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

  viewport.value.addEventListener('click', onSceneClick)
  resizeObserver = new ResizeObserver(resizeRenderer)
  resizeObserver.observe(viewport.value)

  buildOutsideScene()
  resizeRenderer()
  animate()
}

onMounted(initScene)

onBeforeUnmount(() => {
  cancelAnimationFrame(animationId)
  resizeObserver?.disconnect()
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
          v-if="viewMode === 'inside'"
          class="ghost-button"
          type="button"
          @click="enterOutside"
        >
          返回外部
        </button>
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
