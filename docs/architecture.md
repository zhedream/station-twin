# 项目架构文档

> 环境监测站数字孪生系统架构设计

## 📋 目录

- [系统概述](#系统概述)
- [技术架构](#技术架构)
- [模块设计](#模块设计)
- [数据流](#数据流)
- [性能优化](#性能优化)
- [扩展性设计](#扩展性设计)

## 系统概述

### 项目定位

环境监测站数字孪生系统是一个基于 Web 的 3D 可视化平台,用于实时展示和交互监测站房内的各类环境监测设备。

### 核心特性

- ✅ **3D 可视化**: 基于 Three.js 的高性能 3D 渲染
- ✅ **设备交互**: 点击设备查看详细信息
- ✅ **场景切换**: 内外场景无缝切换
- ✅ **实时数据**: 动态展示设备监测数据
- ✅ **模块化架构**: 易于维护和扩展

### 技术栈

| 层级 | 技术选型 | 版本 | 用途 |
|------|---------|------|------|
| 前端框架 | Vue 3 | 3.4+ | 响应式 UI 框架 |
| 类型系统 | TypeScript | 5.0+ | 类型安全 |
| 3D 引擎 | Three.js | latest | WebGL 渲染 |
| 构建工具 | Vite | 5.0+ | 快速开发构建 |
| 相机控制 | OrbitControls | - | 相机交互 |

## 技术架构

### 整体架构图

```
┌─────────────────────────────────────────────────────┐
│                   浏览器层                           │
│  ┌──────────────────────────────────────────────┐  │
│  │            Vue 3 应用层                       │  │
│  │  ┌────────────────────────────────────────┐  │  │
│  │  │         App.vue (主组件)               │  │  │
│  │  │  - 状态管理                            │  │  │
│  │  │  - 生命周期控制                        │  │  │
│  │  │  - 事件处理                            │  │  │
│  │  └────────────────────────────────────────┘  │  │
│  └──────────────────────────────────────────────┘  │
│                        │                            │
│  ┌──────────────────────────────────────────────┐  │
│  │           Three.js 渲染层                     │  │
│  │  ┌────────────┐  ┌────────────┐             │  │
│  │  │   Scene    │  │   Camera   │             │  │
│  │  └────────────┘  └────────────┘             │  │
│  │  ┌────────────┐  ┌────────────┐             │  │
│  │  │  Renderer  │  │  Controls  │             │  │
│  │  └────────────┘  └────────────┘             │  │
│  └──────────────────────────────────────────────┘  │
│                        │                            │
│  ┌──────────────────────────────────────────────┐  │
│  │              业务逻辑层                        │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  │  │
│  │  │  Scene   │  │    UI    │  │  Devices │  │  │
│  │  │  场景管理 │  │  UI组件  │  │  设备模型 │  │  │
│  │  └──────────┘  └──────────┘  └──────────┘  │  │
│  └──────────────────────────────────────────────┘  │
│                        │                            │
│  ┌──────────────────────────────────────────────┐  │
│  │              基础设施层                        │  │
│  │  ┌──────────┐  ┌──────────┐  ┌──────────┐  │  │
│  │  │Materials │  │   Utils  │  │   Types  │  │  │
│  │  │  材质系统 │  │  工具函数 │  │  类型定义 │  │  │
│  │  └──────────┘  └──────────┘  └──────────┘  │  │
│  └──────────────────────────────────────────────┘  │
└─────────────────────────────────────────────────────┘
```

### 分层设计

#### 1. 表现层 (Presentation Layer)
- **App.vue**: Vue 组件、响应式状态、用户交互
- **职责**: UI 渲染、事件监听、状态管理

#### 2. 渲染层 (Rendering Layer)
- **Three.js**: Scene、Camera、Renderer、Controls
- **职责**: 3D 场景渲染、相机控制、动画循环

#### 3. 业务逻辑层 (Business Logic Layer)
- **scene/**: 场景对象创建和管理
- **ui/**: UI 组件创建 (铭牌、面板、屏幕)
- **devices/**: 设备 3D 模型创建
- **职责**: 业务对象创建、场景构建

#### 4. 基础设施层 (Infrastructure Layer)
- **materials/**: 材质和几何体工厂
- **utils/**: 工具函数 (纹理、布局)
- **types/**: TypeScript 类型定义
- **职责**: 基础功能、类型约束

## 模块设计

### 核心模块关系图

```
         ┌─────────────┐
         │   App.vue   │
         │  (主入口)   │
         └──────┬──────┘
                │
    ┌───────────┼───────────┐
    │           │           │
    ▼           ▼           ▼
┌────────┐  ┌────────┐  ┌─────────┐
│ scene/ │  │  ui/   │  │devices/ │
│        │  │        │  │         │
│ 场景   │  │ UI组件 │  │ 设备    │
│ 构建   │  │ 创建   │  │ 模型    │
└───┬────┘  └───┬────┘  └────┬────┘
    │           │            │
    └───────────┼────────────┘
                │
        ┌───────┴────────┐
        │                │
        ▼                ▼
  ┌──────────┐    ┌──────────┐
  │materials/│    │  utils/  │
  │          │    │          │
  │ 材质系统  │    │ 工具函数  │
  └─────┬────┘    └────┬─────┘
        │              │
        └──────┬───────┘
               │
               ▼
         ┌──────────┐
         │  types/  │
         │          │
         │ 类型定义  │
         └──────────┘
```

### 模块详细设计

#### scene/ - 场景管理模块

**职责**: 创建和管理 3D 场景对象

```typescript
// scene/lights.ts
export function addLights(scene: THREE.Scene): void
// 添加环境光和方向光

// scene/camera.ts
export function saveCurrentCameraView(...): void
export function applyCameraView(...): void
// 保存和应用相机视图

// scene/inside-scene.ts
export async function createInsideSceneObjects(
  deviceInfos: DeviceInfoMap
): Promise<InsideSceneObjects>
// 创建内部场景对象: 地板、墙壁、设备

// scene/outside-scene.ts
export function createOutsideSceneObjects(): OutsideSceneObjects
// 创建外部场景对象: 地面、站房、路径
```

**数据结构**:
```typescript
interface InsideSceneObjects {
  walls: THREE.Object3D[]
  floor: THREE.Mesh
  devices: THREE.Object3D[]
  backgroundColor: THREE.Color
}

interface OutsideSceneObjects {
  station: THREE.Group
  ground: THREE.Mesh
  path: THREE.Mesh
  backgroundColor: THREE.Color
}
```

#### ui/ - UI 组件模块

**职责**: 创建设备 UI 元素

```typescript
// ui/panel-factory.ts
export function createFlatPanel(...): THREE.Mesh
export function createPanelWithBorder(...): THREE.Group
// 创建平面面板和带描边面板

// ui/nameplate.ts
export function createDeviceNameplate(...): {
  header: THREE.Mesh
  headerLabel: THREE.Mesh
}
// 创建设备铭牌

// ui/screen-renderer.ts
export function initScreenRenderer(...): void
// 初始化屏幕渲染器

// ui/gas-analyzer-screen.ts
export async function createGasAnalyzerScreenPanel(...): Promise<THREE.Group>
// 创建气体分析仪屏幕 (包含纹理渲染)
```

#### devices/ - 设备模型模块

**职责**: 创建各类设备 3D 模型

```typescript
// 统一函数签名模式

// 同步设备
export function createDevice(
  x: number,
  deviceInfos: DeviceInfoMap
): THREE.Group

// 异步设备 (包含屏幕渲染)
export async function createDevice(
  x: number,
  deviceInfos: DeviceInfoMap
): Promise<THREE.Group>
```

**设备列表**:
1. `createAirConditioner` - 空调
2. `createExhaustFan` - 排风扇
3. `createGasCylinders` - 标气瓶组
4. `createDeviceScreen` - 设备屏幕
5. `createQualityControlUnit` - 质控单元
6. `createParticleAnalyzer` - 颗粒物分析仪
7. `createGasAnalyzer` - 气体分析仪
8. `createOtherAnalyzer` - 其他分析仪

#### materials/ - 材质系统模块

**职责**: 提供材质和几何体创建

```typescript
export function createMaterial(color: number): THREE.MeshStandardMaterial
export function createBox(
  name: string,
  size: [number, number, number],
  position: [number, number, number],
  color: number
): THREE.Mesh
```

#### utils/ - 工具函数模块

**职责**: 通用工具函数

```typescript
// utils/texture.ts
export function getGasAnalyzerTextureMetrics(...)
export function getGasAnalyzerScreenTypography(...)
export function createCanvasWithDpr(...)
// 纹理处理和 Canvas 创建

// utils/layout.ts
export const deviceNameplateLayout = { ... }
export const analyzerBodyLayout = { ... }
export function getAnalyzerBodyLayoutMetrics(...)
export function getStackedSectionCenters(...)
// 布局常量和计算函数
```

#### types/ - 类型定义模块

**职责**: TypeScript 类型定义

```typescript
export interface DeviceInfo {
  name: string
  status: string
  temperature: string
}

export type DeviceId = 
  | 'air-conditioner-1'
  | 'air-conditioner-2'
  | ...

export type DeviceInfoMap = Record<DeviceId, DeviceInfo>

export interface GasAnalyzerScreenData {
  status: string
  layout: 'single' | 'nox'
  name?: string
  value?: string
  unit?: string
  rows?: GasAnalyzerScreenRow[]
}
```

## 数据流

### 场景初始化流程

```
┌─────────────┐
│  App.vue    │
│  onMounted  │
└──────┬──────┘
       │
       ▼
┌──────────────────────┐
│   initScene()        │
│ - 创建 Scene/Camera  │
│ - 创建 Renderer      │
│ - 初始化 Controls    │
│ - 初始化渲染器        │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│  buildInsideScene()  │
└──────┬───────────────┘
       │
       ▼
┌───────────────────────────────┐
│ createInsideSceneObjects()    │
│ - 创建地板和墙壁               │
│ - 创建所有设备 (并行)          │
│ - 返回场景对象                │
└──────┬────────────────────────┘
       │
       ▼
┌──────────────────────┐
│  App.vue             │
│ - scene.add()        │
│ - clickableObjects   │
│ - applyCameraView()  │
└──────┬───────────────┘
       │
       ▼
┌──────────────────────┐
│   animate() 循环     │
│ - controls.update()  │
│ - renderer.render()  │
└──────────────────────┘
```

### 设备点击交互流程

```
用户点击
    ↓
onPointerDown() - 记录鼠标位置
    ↓
onSceneClick() - 检测移动距离
    ↓
Raycaster 射线检测
    ↓
检查 clickableObjects
    ↓
找到交互对象? ─── No ──→ 结束
    │
   Yes
    ↓
提取 userData.deviceInfo
    ↓
更新 selectedDevice.value
    ↓
UI 显示设备信息面板
```

### 场景切换流程

```
点击站房 (outside → inside)
    ↓
enterInside()
    ↓
saveCurrentCameraView('outside') - 保存外部相机视图
    ↓
viewMode.value = 'inside'
    ↓
buildInsideScene()
    ↓
clearScene() - 清空场景
    ↓
createInsideSceneObjects() - 创建内部对象
    ↓
scene.add(...devices) - 添加到场景
    ↓
applyCameraView('inside') - 应用内部相机视图
    ↓
animate() 继续渲染
```

## 性能优化

### 已实现优化

#### 1. 模块化按需加载
- 设备模型分离到独立模块
- 减少初始加载体积

#### 2. 异步设备创建
```typescript
// 包含屏幕渲染的设备使用 async
const particleAnalyzer = await createParticleAnalyzer(...)
const gasAnalyzer = await createGasAnalyzer(...)
```

#### 3. Canvas 纹理优化
- 基于设备像素比 (DPR) 创建纹理
- 避免过高分辨率
```typescript
const dpr = Math.min(window.devicePixelRatio, 2)
canvas.width = logicalWidth * dpr
canvas.height = logicalHeight * dpr
```

#### 4. 材质复用
```typescript
// 相同颜色的材质复用同一个实例
const material = createMaterial(color)
```

#### 5. 光照优化
- 使用环境光 + 单个方向光
- 避免过多动态光源

### 潜在优化点

#### 1. 代码分割
```javascript
// 使用动态导入
const { createGasAnalyzer } = await import('./devices/gas-analyzer')
```

#### 2. 几何体复用
```typescript
// 复用相同的几何体
const boxGeometry = new THREE.BoxGeometry(1, 1, 1)
const mesh1 = new THREE.Mesh(boxGeometry, material1)
const mesh2 = new THREE.Mesh(boxGeometry, material2)
```

#### 3. LOD (Level of Detail)
```typescript
// 根据相机距离使用不同精度模型
const lod = new THREE.LOD()
lod.addLevel(highDetailMesh, 0)
lod.addLevel(mediumDetailMesh, 50)
lod.addLevel(lowDetailMesh, 100)
```

#### 4. 实例化渲染
```typescript
// 对于大量相同物体使用 InstancedMesh
const instancedMesh = new THREE.InstancedMesh(geometry, material, count)
```

## 扩展性设计

### 添加新设备

#### 步骤 1: 定义设备 ID 和信息
```typescript
// types/device.ts
export type DeviceId = 
  | 'existing-device'
  | 'new-device' // 添加

// App.vue
const deviceInfos: DeviceInfoMap = {
  'new-device': {
    name: '新设备',
    status: '在线',
    temperature: '25°C',
  }
}
```

#### 步骤 2: 创建设备模块
```typescript
// devices/new-device.ts
export function createNewDevice(
  x: number,
  deviceInfos: DeviceInfoMap
): THREE.Group {
  // 实现设备模型
}
```

#### 步骤 3: 导出和使用
```typescript
// devices/index.ts
export { createNewDevice } from './new-device'

// scene/inside-scene.ts
import { createNewDevice } from '../devices'
const newDevice = createNewDevice(x, deviceInfos)
```

### 添加新场景

```typescript
// scene/new-scene.ts
export interface NewSceneObjects {
  // 定义场景对象
}

export function createNewSceneObjects(): NewSceneObjects {
  // 创建场景对象
  return { ... }
}

// App.vue
function buildNewScene() {
  clearScene()
  const objects = createNewSceneObjects()
  scene.add(...objects)
}
```

### 扩展设备交互

```typescript
// App.vue - onSceneClick
if (intersect.object.userData.kind === 'device') {
  const deviceInfo = intersect.object.userData.deviceInfo
  
  // 自定义交互逻辑
  if (deviceInfo.name === '特定设备') {
    // 特殊处理
  }
}
```

## 最佳实践

### 1. 类型安全
- 所有函数参数和返回值都有类型定义
- 使用 TypeScript 严格模式

### 2. 模块化
- 单一职责原则
- 模块间低耦合
- 清晰的依赖关系

### 3. 命名规范
- 文件名: kebab-case
- 类型名: PascalCase
- 函数名: camelCase
- 常量名: UPPER_SNAKE_CASE

### 4. 代码复用
- 工厂模式创建对象
- 工具函数提取通用逻辑
- 组件化 UI 元素

### 5. 性能考虑
- 避免不必要的重新创建
- 复用材质和几何体
- 异步加载大型资源

## 总结

### 架构优势

✅ **模块化**: 21 个独立模块,职责清晰  
✅ **可维护**: 代码结构清晰,易于定位和修改  
✅ **可扩展**: 工厂模式,添加新设备简单  
✅ **类型安全**: TypeScript 全覆盖  
✅ **高性能**: 优化的渲染和资源管理  

### 关键指标

| 指标 | 数值 |
|------|------|
| 代码行数 | ~2600 行 |
| 模块文件 | 21 个 |
| 设备类型 | 8 种 |
| 场景类型 | 2 种 (内/外) |
| 构建大小 | 648 kB (gzip: 174 kB) |
| 类型覆盖 | 100% |

---

**文档版本**: 1.0.0  
**最后更新**: 2026/06/24
