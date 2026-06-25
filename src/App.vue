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

// 设备列表（仅在内部场景显示）
const deviceList = computed(() => {
  if (viewMode.value !== 'inside') return []
  return Object.entries(deviceInfos).map(([id, info]) => ({
    id,
    name: info.name,
    status: info.status,
  }))
})

let scene: THREE.Scene
let camera: THREE.PerspectiveCamera
let renderer: THREE.WebGLRenderer
let controls: OrbitControls
let animationId = 0
let resizeObserver: ResizeObserver | undefined
let clickableObjects: THREE.Object3D[] = []
const deviceObjects: Map<string, THREE.Object3D> = new Map() // 设备 ID 到 3D 对象的映射
let domTextureMount: HTMLDivElement | null = null
let pointerDownPosition: THREE.Vector2 | null = null
const clickMoveThreshold = 6

// 双击检测
let lastClickTime = 0
const doubleClickThreshold = 300 // 毫秒

// 键盘控制 target 移动的步长
const keyboardPanStep = 0.1

// 室内场景空间边界（与 inside-scene.ts 中的尺寸对应）
const insideRoomBounds = {
  x: { min: -3.7, max: 3.7 }, // 左墙到右墙
  y: { min: 0, max: 2.8 }, // 地面到天花板
  z: { min: -1.7, max: 1.7 }, // 后墙到前方开口
}

// 墙体厚度（用于碰撞检测）
const wallThickness = 0.12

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

/**
 * 约束 target 在室内空间范围内
 * @param target - 要约束的目标位置
 * @returns 约束后的目标位置
 */
function constrainTargetToRoom(target: THREE.Vector3): THREE.Vector3 {
  // 只在内部场景时应用约束
  if (viewMode.value !== 'inside') {
    return target
  }

  const constrained = target.clone()

  // 约束在房间边界内，留出墙体厚度
  constrained.x = Math.max(
    insideRoomBounds.x.min + wallThickness,
    Math.min(insideRoomBounds.x.max - wallThickness, constrained.x),
  )

  // 不能低于地面，不能高于天花板
  constrained.y = Math.max(insideRoomBounds.y.min, Math.min(insideRoomBounds.y.max, constrained.y))

  // 约束在前后墙之间，后墙留出墙体厚度
  constrained.z = Math.max(
    insideRoomBounds.z.min + wallThickness,
    Math.min(insideRoomBounds.z.max, constrained.z),
  )

  return constrained
}

// 场景管理函数
function clearScene() {
  clickableObjects = []
  // 保存目标点辅助球体
  const targetHelper = scene.getObjectByName('controls-target-helper')
  scene.clear()
  addLights(scene)
  // 重新添加目标点辅助球体
  if (targetHelper) {
    scene.add(targetHelper)
  }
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
  deviceObjects.clear() // 清空设备对象映射

  const { walls, floor, devices, backgroundColor } = await createInsideSceneObjects(deviceInfos)
  scene.background = backgroundColor
  scene.add(floor, ...walls, ...devices)

  // 收集设备对象
  devices.forEach((device) => {
    if (device.name && device.userData.kind === 'device') {
      deviceObjects.set(device.name, device)
    }
  })

  scene.getObjectsByProperty('kind', 'device').forEach((device) => {
    clickableObjects.push(device)
  })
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

function onKeyDown(event: KeyboardEvent) {
  // 如果在输入框中，不处理键盘事件
  if (event.target instanceof HTMLInputElement || event.target instanceof HTMLTextAreaElement) {
    return
  }

  const step = keyboardPanStep
  const rotateSpeed = 0.05 // 旋转速度（弧度）
  let moved = false
  let rotated = false

  switch (event.key.toLowerCase()) {
    case 'w': // 向前（-z 方向）
      controls.target.z -= step
      moved = true
      break
    case 's': // 向后（+z 方向）
      controls.target.z += step
      moved = true
      break
    case 'a': // 向左（-x 方向）
      controls.target.x -= step
      moved = true
      break
    case 'd': // 向右（+x 方向）
      controls.target.x += step
      moved = true
      break
    case 'q': // 向下（-y 方向）
      controls.target.y -= step
      moved = true
      break
    case 'e': // 向上（+y 方向）
      controls.target.y += step
      moved = true
      break
    case 'arrowleft': // 方向键左：水平旋转（逆时针）
      rotateCamera(-rotateSpeed, 0)
      rotated = true
      break
    case 'arrowright': // 方向键右：水平旋转（顺时针）
      rotateCamera(rotateSpeed, 0)
      rotated = true
      break
    case 'arrowup': // 方向键上：垂直旋转（向上看）
      rotateCamera(0, -rotateSpeed)
      rotated = true
      break
    case 'arrowdown': // 方向键下：垂直旋转（向下看）
      rotateCamera(0, rotateSpeed)
      rotated = true
      break
  }

  if (moved) {
    event.preventDefault()
    // 应用空间约束
    const constrainedTarget = constrainTargetToRoom(controls.target)
    controls.target.copy(constrainedTarget)
    controls.update()
  }

  if (rotated) {
    event.preventDefault()
  }
}

/**
 * 环绕旋转相机（类似鼠标左键拖拽）
 * @param azimuthDelta - 水平旋转角度（弧度，正值向右）
 * @param polarDelta - 垂直旋转角度（弧度，正值向下）
 */
function rotateCamera(azimuthDelta: number, polarDelta: number) {
  // 获取相机到 target 的向量
  const offset = new THREE.Vector3()
  offset.copy(camera.position).sub(controls.target)

  // 计算当前的球坐标
  const spherical = new THREE.Spherical()
  spherical.setFromVector3(offset)

  // 应用旋转增量
  spherical.theta -= azimuthDelta // 水平角度（azimuth）
  spherical.phi -= polarDelta // 垂直角度（polar）

  // 限制垂直角度（与 OrbitControls 的 maxPolarAngle 一致）
  spherical.phi = Math.max(0.01, Math.min(controls.maxPolarAngle, spherical.phi))

  // 转换回笛卡尔坐标
  offset.setFromSpherical(spherical)

  // 更新相机位置
  camera.position.copy(controls.target).add(offset)
  controls.update()
}

/**
 * 相机动画到目标位置
 * @param targetPosition - 目标相机位置
 * @param targetLookAt - 目标观察点
 * @param duration - 动画时长（毫秒）
 */
function animateCameraTo(
  targetPosition: THREE.Vector3,
  targetLookAt: THREE.Vector3,
  duration: number = 800,
) {
  const startPosition = camera.position.clone()
  const startLookAt = controls.target.clone()
  const startTime = performance.now()

  function animate() {
    const elapsed = performance.now() - startTime
    const progress = Math.min(elapsed / duration, 1)

    // 使用 easeInOutCubic 缓动函数
    const eased = progress < 0.5 ? 4 * progress ** 3 : 1 - (-2 * progress + 2) ** 3 / 2

    // 插值相机位置和 target
    camera.position.lerpVectors(startPosition, targetPosition, eased)
    controls.target.lerpVectors(startLookAt, targetLookAt, eased)

    // 应用空间约束
    const constrainedTarget = constrainTargetToRoom(controls.target)
    controls.target.copy(constrainedTarget)

    controls.update()

    if (progress < 1) {
      requestAnimationFrame(animate)
    }
  }

  animate()
}

/**
 * 定位到指定设备
 * @param deviceId - 设备 ID
 * @param keepDistance - 是否保持当前相机距离（双击时为 true，列表点击为 false）
 */
function focusOnDevice(deviceId: string, keepDistance: boolean = false) {
  const deviceObject = deviceObjects.get(deviceId)
  if (!deviceObject) {
    console.warn(`设备未找到: ${deviceId}`)
    return
  }

  // 获取设备的世界坐标包围盒
  const box = new THREE.Box3().setFromObject(deviceObject)
  const center = new THREE.Vector3()
  box.getCenter(center)

  // 获取设备尺寸
  const size = new THREE.Vector3()
  box.getSize(size)

  // 新的 target：设备中心
  const newTarget = center.clone()

  // 应用空间约束
  const constrainedTarget = constrainTargetToRoom(newTarget)

  let newCameraPosition: THREE.Vector3

  if (keepDistance) {
    // 保持当前距离，只调整方向
    const currentDistance = camera.position.distanceTo(controls.target)
    // 计算从新 target 到相机的方向（设备前方）
    const cameraOffset = new THREE.Vector3(0, size.y * 0.3, currentDistance)
    newCameraPosition = constrainedTarget.clone().add(cameraOffset)
  } else {
    // 自适应距离（列表点击）
    const maxDim = Math.max(size.x, size.y, size.z)
    const distance = Math.max(1.5, maxDim * 2) // 至少 1.5m，或设备最大尺寸的 2 倍
    const cameraOffset = new THREE.Vector3(0, size.y * 0.3, distance)
    newCameraPosition = constrainedTarget.clone().add(cameraOffset)
  }

  // 使用动画移动相机
  animateCameraTo(newCameraPosition, constrainedTarget)

  // 同时选中该设备
  selectedDevice.value = deviceInfos[deviceId as keyof typeof deviceInfos] ?? null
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

  // 检测双击
  const currentTime = Date.now()
  const isDoubleClick = currentTime - lastClickTime < doubleClickThreshold
  lastClickTime = currentTime

  if (kind === 'station') {
    enterInside()
  }

  if (kind === 'device') {
    selectedDevice.value = hits[0]?.object.userData.deviceInfo ?? null

    // 双击设备时，定位到设备（保持当前距离）
    if (isDoubleClick && hits[0]) {
      // 查找设备 ID：向上遍历父对象，找到带有设备 ID 的根节点
      let deviceObject = hits[0].object
      while (deviceObject.parent && deviceObject.parent.type !== 'Scene') {
        if (deviceObjects.has(deviceObject.name)) {
          // 找到设备根对象，调用定位函数（保持距离）
          focusOnDevice(deviceObject.name, true)
          return
        }
        deviceObject = deviceObject.parent
      }

      // 如果当前对象本身就是设备根对象
      if (deviceObjects.has(deviceObject.name)) {
        focusOnDevice(deviceObject.name, true)
      }
    }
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

  // 持续约束 target 在室内空间范围内（处理鼠标右键平移）
  const constrainedTarget = constrainTargetToRoom(controls.target)
  if (!controls.target.equals(constrainedTarget)) {
    controls.target.copy(constrainedTarget)
  }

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
  controls.screenSpacePanning = false // 启用水平平移（贴地移动）

  // Debug: 添加目标点可视化 - 使用最简单的材质
  const targetHelperGeometry = new THREE.SphereGeometry(0.02, 16, 16) // 改成 0.02
  const targetHelperMaterial = new THREE.MeshBasicMaterial({
    color: 0xff0000,
    side: THREE.DoubleSide, // 双面渲染
  })
  const targetHelper = new THREE.Mesh(targetHelperGeometry, targetHelperMaterial)
  targetHelper.name = 'controls-target-helper'

  // 添加辅助坐标轴到目标点
  const axesHelper = new THREE.AxesHelper(0.1) // 坐标轴也改小到 0.1 米
  targetHelper.add(axesHelper)

  scene.add(targetHelper)

  // 打印目标点信息
  console.log('OrbitControls target:', controls.target)
  console.log('Camera position:', camera.position)
  console.log('Target helper added to scene:', scene.getObjectByName('controls-target-helper'))

  // 更新目标点位置
  const updateTargetHelper = () => {
    targetHelper.position.copy(controls.target)
  }
  updateTargetHelper()

  // 监听控制器变化
  controls.addEventListener('change', updateTargetHelper)

  // 初始化 DOM 纹理挂载点
  domTextureMount = document.createElement('div')
  domTextureMount.className = 'dom-texture-mount'
  domTextureMount.setAttribute('aria-hidden', 'true')
  viewport.value.appendChild(domTextureMount)

  // 初始化屏幕渲染器
  initScreenRenderer(domTextureMount, renderer)
  initGasAnalyzerScreenRenderer(domTextureMount, renderer)

  // 添加事件监听器
  window.addEventListener('keydown', onKeyDown)
  viewport.value.addEventListener('pointerdown', onPointerDown)
  viewport.value.addEventListener('click', onSceneClick)
  resizeObserver = new ResizeObserver(resizeRenderer)
  resizeObserver.observe(viewport.value)

  void buildInsideScene().then(() => {
    resizeRenderer()
    // Debug: 场景构建完成后，打印相机和目标点信息
    console.log('After scene built - Camera position:', camera.position)
    console.log('After scene built - Controls target:', controls.target)
  })
  animate()
}

onMounted(initScene)

onBeforeUnmount(() => {
  cancelAnimationFrame(animationId)
  resizeObserver?.disconnect()
  window.removeEventListener('keydown', onKeyDown)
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

          <!-- 设备列表（仅在内部场景显示） -->
          <div v-if="deviceList.length > 0" class="device-list">
            <p class="device-list-title">设备列表</p>
            <ul class="device-list-items">
              <li
                v-for="device in deviceList"
                :key="device.id"
                class="device-list-item"
                :class="{ active: selectedDevice?.name === device.name }"
                @click="focusOnDevice(device.id)"
              >
                <span class="device-name">{{ device.name }}</span>
                <span class="device-status" :class="device.status === '运行' || device.status === '在线' ? 'online' : 'offline'">
                  {{ device.status }}
                </span>
              </li>
            </ul>
          </div>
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

.device-list {
  margin-top: 16px;
  max-width: 320px;
}

.device-list-title {
  margin: 0 0 8px;
  color: #587082;
  font-size: 12px;
  font-weight: 700;
  letter-spacing: 0;
  text-transform: uppercase;
}

.device-list-items {
  display: flex;
  flex-direction: column;
  gap: 4px;
  margin: 0;
  padding: 0;
  list-style: none;
  max-height: 400px;
  overflow-y: auto;
  border: 1px solid rgba(22, 33, 45, 0.12);
  border-radius: 8px;
  background: rgba(255, 255, 255, 0.78);
}

.device-list-items::-webkit-scrollbar {
  width: 6px;
}

.device-list-items::-webkit-scrollbar-track {
  background: rgba(22, 33, 45, 0.05);
  border-radius: 8px;
}

.device-list-items::-webkit-scrollbar-thumb {
  background: rgba(22, 33, 45, 0.2);
  border-radius: 8px;
}

.device-list-items::-webkit-scrollbar-thumb:hover {
  background: rgba(22, 33, 45, 0.3);
}

.device-list-item {
  display: flex;
  align-items: center;
  justify-content: space-between;
  gap: 12px;
  padding: 10px 12px;
  cursor: pointer;
  transition: background-color 0.15s;
  border-bottom: 1px solid rgba(22, 33, 45, 0.08);
}

.device-list-item:last-child {
  border-bottom: none;
}

.device-list-item:hover {
  background: rgba(255, 255, 255, 0.9);
}

.device-list-item.active {
  background: rgba(148, 186, 225, 0.15);
}

.device-name {
  color: #17212b;
  font-size: 14px;
  font-weight: 500;
}

.device-status {
  font-size: 12px;
  font-weight: 600;
  padding: 2px 8px;
  border-radius: 4px;
}

.device-status.online {
  color: #10a37f;
  background: rgba(16, 163, 127, 0.1);
}

.device-status.offline {
  color: #8a9199;
  background: rgba(138, 145, 153, 0.1);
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
