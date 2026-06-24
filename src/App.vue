<script setup lang="ts">
import { computed, onBeforeUnmount, onMounted, ref } from 'vue'
import * as THREE from 'three'
import { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

// 导入类型
import type { DeviceInfo } from './types/device'

// 导入材质和基础几何体
// (已移至场景模块)

// 导入 UI 组件
import { initScreenRenderer } from './ui/screen-renderer'
import { initGasAnalyzerScreenRenderer } from './ui/gas-analyzer-screen'

// 导入场景相关
import { addLights } from './scene/lights'
import { saveCurrentCameraView, applyCameraView, defaultCameraViews } from './scene/camera'
import type { ViewMode, CameraView } from './scene/camera'
import { createOutsideSceneObjects } from './scene/outside-scene'
import { createInsideSceneObjects } from './scene/inside-scene'

// 从导入的默认视图创建可变副本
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
let domTextureMount: HTMLDivElement | null = null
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
  | 'quality-control-unit'
  | 'gas-cylinders',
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
    temperature: 'PM₁₀ -- ug/m³',
  },
  'particle-analyzer': {
    name: '颗粒物分析仪',
    status: '离线',
    temperature: 'PM₂.₅ -- ug/m³',
  },
  'quality-control-unit': {
    name: '质控单元',
    status: '在线',
    temperature: 'SO₂ / CO / NO₂ / O₃ 正常',
  },
  'gas-cylinders': {
    name: '标气瓶',
    status: '在线',
    temperature: 'SO₂ 4MPa / NO 1MPa / CO 2MPa',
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

// 场景管理函数
function clearScene() {
  clickableObjects = []
  scene.clear()
  addLights(scene)
}

// 构建 外部场景
function buildOutsideScene() {
  clearScene()
  const { station, ground, path, backgroundColor } = createOutsideSceneObjects()
  scene.background = backgroundColor
  scene.add(ground, station, path)
  clickableObjects.push(station)
  applyCameraView('outside', camera, controls, cameraViews)
}

// 构建 内部场景
async function buildInsideScene() {
  clearScene()
  const { walls, floor, devices, backgroundColor } = await createInsideSceneObjects(deviceInfos)
  scene.background = backgroundColor
  scene.add(floor, ...walls, ...devices)
  clickableObjects.push(...devices)
  applyCameraView('inside', camera, controls, cameraViews)
}

function enterInside() {
  saveCurrentCameraView(viewMode.value, camera, controls, cameraViews)
  viewMode.value = 'inside'
  selectedDevice.value = null
  void buildInsideScene()
}

function enterOutside() {
  saveCurrentCameraView(viewMode.value, camera, controls, cameraViews)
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

  // 初始化 DOM 纹理挂载点
  domTextureMount = document.createElement('div')
  domTextureMount.className = 'dom-texture-mount'
  domTextureMount.setAttribute('aria-hidden', 'true')
  viewport.value.appendChild(domTextureMount)

  // 初始化屏幕渲染器
  initScreenRenderer(domTextureMount, renderer)
  initGasAnalyzerScreenRenderer(domTextureMount, renderer)

  viewport.value.addEventListener('pointerdown', onPointerDown)
  viewport.value.addEventListener('click', onSceneClick)
  resizeObserver = new ResizeObserver(resizeRenderer)
  resizeObserver.observe(viewport.value)

  void buildInsideScene().then(() => {
    resizeRenderer()
  })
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
  domTextureMount?.remove()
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

:global(.dom-texture-mount) {
  position: absolute;
  left: -10000px;
  top: 0;
  width: 1px;
  height: 1px;
  overflow: hidden;
  pointer-events: none;
  visibility: hidden;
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
  color: #17212d;
  font-size: 16px;
}

:global(.gas-analyzer-screen) {
  box-sizing: border-box;
  display: flex;
  flex-direction: column;
  width: 100%;
  height: 100%;
  padding: 8px 10px;
  border-radius: 2px;
  background: #e2e2e2;
  color: #333;
  font-family: 'Microsoft YaHei', 'PingFang SC', sans-serif;
  line-height: 1.2;
  pointer-events: none;
  user-select: none;
  overflow: hidden;
  backface-visibility: hidden;
}

:global(.gas-analyzer-screen__header) {
  flex-shrink: 0;
  margin-bottom: 6px;
  color: #666;
  font-size: 14px;
  font-weight: 500;
  text-align: left;
}

:global(.gas-analyzer-screen__body) {
  display: flex;
  flex: 1;
  flex-direction: column;
  justify-content: center;
  width: 100%;
  min-height: 0;
}

:global(.gas-analyzer-screen__footer) {
  flex-shrink: 0;
  margin-top: 6px;
  color: #333;
  font-size: 12px;
  text-align: right;
}

:global(.gas-analyzer-screen__value) {
  display: flex;
  align-items: baseline;
  justify-content: center;
  gap: 8px;
}

:global(.gas-analyzer-screen__value .factor-name) {
  font-size: 16px;
  font-weight: 500;
}

:global(.gas-analyzer-screen__value .factor-value) {
  font-size: 28px;
  font-weight: 600;
}

:global(.gas-analyzer-screen__nox-rows) {
  display: flex;
  flex-direction: column;
  gap: 6px;
  width: 100%;
}

:global(.gas-analyzer-screen__nox-row) {
  display: flex;
  align-items: baseline;
  gap: 8px;
}

:global(.gas-analyzer-screen__nox-row .factor-name) {
  width: 48px;
  font-size: 16px;
  font-weight: 500;
}

:global(.gas-analyzer-screen__nox-row .factor-value) {
  flex: 1;
  font-size: 22px;
  font-weight: 600;
  text-align: center;
}

:global(.gas-analyzer-screen__nox-row .unit) {
  font-size: 14px;
  text-align: right;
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
