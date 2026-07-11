# API 文档

> 项目核心函数和类型 API 参考

## 目录

- [类型定义](#类型定义)
- [设备 API](#设备-api)
- [场景 API](#场景-api)
- [UI 组件 API](#ui-组件-api)
- [工具函数 API](#工具函数-api)

## 类型定义

### DeviceInfo

设备信息接口

```typescript
interface DeviceInfo {
  name: string          // 设备名称
  status: string        // 设备状态 ('在线' | '离线')
  temperature: string   // 设备温度
}
```

**示例**:
```typescript
const deviceInfo: DeviceInfo = {
  name: '空调',
  status: '在线',
  temperature: '25°C',
}
```

### DeviceId

设备 ID 类型

```typescript
type DeviceId =
  | 'air-conditioner-1'
  | 'air-conditioner-2'
  | 'exhaust-fan'
  | 'gas-cylinders'
  | 'quality-control-unit'
  | 'particle-analyzer'
  | 'gas-analyzer'
  | 'other-analyzer'
  | 'gas-leak-screen'
  | 'temperature-humidity-screen'
  | 'ups'
  | 'voltage-stabilizer'
  | 'mains-power-monitor'
  | 'security-camera-1'
  | 'security-camera-2'
  | 'ceiling-light-1'
  | 'ceiling-light-2'
  | 'smoke-detector-1'
  | 'smoke-detector-2'
  | 'sound-light-alarm'
```

### DeviceInfoMap

设备信息映射类型

```typescript
type DeviceInfoMap = Record<DeviceId, DeviceInfo>
```

**示例**:
```typescript
const deviceInfos: DeviceInfoMap = {
  'air-conditioner-1': {
    name: '空调1',
    status: '在线',
    temperature: '25°C',
  },
  // ...
}
```

### GasAnalyzerScreenData

气体分析仪屏幕数据接口

```typescript
interface GasAnalyzerScreenData {
  status: string                        // 状态文本
  layout: 'single' | 'nox'              // 布局类型
  name?: string                         // 因子名称 (single 布局)
  value?: string                        // 监测值 (single 布局)
  unit?: string                         // 单位 (single 布局)
  rows?: GasAnalyzerScreenRow[]         // 行数据 (nox 布局)
}

interface GasAnalyzerScreenRow {
  name: string   // 因子名称
  value: string  // 监测值
  unit: string   // 单位
}
```

**示例**:
```typescript
// Single 布局
const singleData: GasAnalyzerScreenData = {
  status: '在线运行',
  layout: 'single',
  name: 'PM₂.₅',
  value: '35',
  unit: 'ug/m³',
}

// NOx 布局
const noxData: GasAnalyzerScreenData = {
  status: '在线运行',
  layout: 'nox',
  rows: [
    { name: 'NOₓ', value: '13', unit: 'ug/m³' },
    { name: 'NO₂', value: '13', unit: 'ug/m³' },
    { name: 'NO', value: '0', unit: 'ug/m³' },
  ],
}
```

## 设备 API

### createAirConditioner

创建空调设备模型

```typescript
function createAirConditioner(
  id: 'air-conditioner-1' | 'air-conditioner-2',
  x: number,
  deviceInfos: DeviceInfoMap
): THREE.Group
```

**参数**:
- `id`: 空调 ID
- `x`: X 轴位置
- `deviceInfos`: 设备信息映射

**返回**: Three.js Group 对象

**示例**:
```typescript
const leftAirConditioner = createAirConditioner(
  'air-conditioner-1',
  -1.6,
  deviceInfos
)
```

### createExhaustFan

创建排风扇设备模型

```typescript
function createExhaustFan(
  deviceInfos: DeviceInfoMap
): THREE.Group
```

**参数**:
- `deviceInfos`: 设备信息映射

**返回**: Three.js Group 对象

### createGasCylinders

创建标气瓶组设备模型

```typescript
function createGasCylinders(
  deviceInfos: DeviceInfoMap
): THREE.Group
```

**参数**:
- `deviceInfos`: 设备信息映射

**返回**: Three.js Group 对象

### createQualityControlUnit

创建质控单元设备模型

```typescript
function createQualityControlUnit(
  x: number,
  deviceInfos: DeviceInfoMap
): THREE.Group
```

**参数**:
- `x`: X 轴位置
- `deviceInfos`: 设备信息映射

**返回**: Three.js Group 对象

### createParticleAnalyzer

创建颗粒物分析仪设备模型 (异步)

```typescript
async function createParticleAnalyzer(
  x: number,
  deviceInfos: DeviceInfoMap
): Promise<THREE.Group>
```

**参数**:
- `x`: X 轴位置
- `deviceInfos`: 设备信息映射

**返回**: Promise<THREE.Group>

**示例**:
```typescript
const particleAnalyzer = await createParticleAnalyzer(1.2, deviceInfos)
```

### createGasAnalyzer

创建气体分析仪设备模型 (异步)

```typescript
async function createGasAnalyzer(
  x: number,
  deviceInfos: DeviceInfoMap
): Promise<THREE.Group>
```

**参数**:
- `x`: X 轴位置
- `deviceInfos`: 设备信息映射

**返回**: Promise<THREE.Group>

### createOtherAnalyzer

创建其他分析仪设备模型 (异步)

```typescript
async function createOtherAnalyzer(
  x: number,
  deviceInfos: DeviceInfoMap
): Promise<THREE.Group>
```

**参数**:
- `x`: X 轴位置
- `deviceInfos`: 设备信息映射

**返回**: Promise<THREE.Group>

### createDeviceScreen

创建设备信息屏

```typescript
function createDeviceScreen(
  id: 'gas-leak-screen' | 'temperature-humidity-screen',
  x: number,
  deviceInfos: DeviceInfoMap
): THREE.Group
```

**参数**:
- `id`: 屏幕 ID
- `x`: X 轴位置
- `deviceInfos`: 设备信息映射

**返回**: Three.js Group 对象

### createSecurityCamera

创建天花板吊装安防摄像头

```typescript
function createSecurityCamera(
  id: 'security-camera-1' | 'security-camera-2',
  x: number,
  z: number,
  deviceInfos: DeviceInfoMap,
  yaw?: number
): THREE.Group
```

`yaw` 为绕 Y 轴朝向（弧度），默认 `0`（镜头朝 +Z）。左右墙安装时分别使用 `±Math.PI/2` 朝向室内。

### createCeilingLight

创建天花板嵌入式照明灯

```typescript
function createCeilingLight(
  id: 'ceiling-light-1' | 'ceiling-light-2',
  x: number,
  z: number,
  deviceInfos: DeviceInfoMap
): THREE.Group
```

### createSmokeDetector

创建天花板烟感报警器

```typescript
function createSmokeDetector(
  id: 'smoke-detector-1' | 'smoke-detector-2',
  x: number,
  z: number,
  deviceInfos: DeviceInfoMap
): THREE.Group
```

### createSoundLightAlarm

创建天花板声光报警器

```typescript
function createSoundLightAlarm(
  id: 'sound-light-alarm',
  x: number,
  z: number,
  deviceInfos: DeviceInfoMap
): THREE.Group
```

## 场景 API

### createOutsideSceneObjects

创建外部场景对象

```typescript
function createOutsideSceneObjects(): OutsideSceneObjects

interface OutsideSceneObjects {
  station: THREE.Group      // 站房模型
  ground: THREE.Mesh        // 地面
  path: THREE.Mesh          // 路径
  backgroundColor: THREE.Color  // 背景颜色
}
```

**返回**: 外部场景对象集合

**示例**:
```typescript
const { station, ground, path, backgroundColor } = createOutsideSceneObjects()
scene.background = backgroundColor
scene.add(ground, station, path)
```

### createInsideSceneObjects

创建内部场景对象 (异步)

```typescript
async function createInsideSceneObjects(
  deviceInfos: DeviceInfoMap
): Promise<InsideSceneObjects>

interface InsideSceneObjects {
  walls: THREE.Object3D[]   // 墙壁
  floor: THREE.Mesh         // 地板
  devices: THREE.Object3D[] // 设备列表
  backgroundColor: THREE.Color  // 背景颜色
}
```

**参数**:
- `deviceInfos`: 设备信息映射

**返回**: Promise<InsideSceneObjects>

**示例**:
```typescript
const { walls, floor, devices, backgroundColor } = 
  await createInsideSceneObjects(deviceInfos)
scene.background = backgroundColor
scene.add(floor, ...walls, ...devices)
```

### addLights

添加场景光照

```typescript
function addLights(scene: THREE.Scene): void
```

**参数**:
- `scene`: Three.js Scene 对象

**示例**:
```typescript
addLights(scene)
```

### applyCameraView

应用相机视图

```typescript
function applyCameraView(
  viewMode: ViewMode,
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  cameraViews: Record<ViewMode, CameraView>
): void

type ViewMode = 'inside' | 'outside'

interface CameraView {
  position: [number, number, number]
  target: [number, number, number]
}
```

**参数**:
- `viewMode`: 视图模式 ('inside' | 'outside')
- `camera`: Three.js 相机
- `controls`: OrbitControls 控制器
- `cameraViews`: 相机视图配置

**示例**:
```typescript
applyCameraView('inside', camera, controls, cameraViews)
```

## UI 组件 API

### createFlatPanel

创建平面面板

```typescript
function createFlatPanel(
  name: string,
  size: [number, number],
  position: [number, number, number],
  color: number
): THREE.Mesh
```

**参数**:
- `name`: 面板名称
- `size`: [宽度, 高度]
- `position`: [x, y, z] 位置
- `color`: 颜色 (十六进制)

**返回**: Three.js Mesh 对象

**示例**:
```typescript
const panel = createFlatPanel(
  'control-panel',
  [0.5, 0.3],
  [0, 1, 0],
  0xffffff
)
```

### createPanelWithBorder

创建带描边的面板

```typescript
function createPanelWithBorder(
  name: string,
  size: [number, number],
  position: [number, number, number],
  color: number
): THREE.Group
```

**参数**:
- `name`: 面板名称
- `size`: [宽度, 高度]
- `position`: [x, y, z] 位置
- `color`: 颜色 (十六进制)

**返回**: Three.js Group 对象 (包含面板和描边)

### createDeviceNameplate

创建设备铭牌

```typescript
function createDeviceNameplate(
  headerName: string,
  labelName: string,
  text: string,
  x: number,
  headerY: number,
  headerZ: number,
  labelZ: number
): {
  header: THREE.Mesh
  headerLabel: THREE.Mesh
}
```

**参数**:
- `headerName`: 铭牌名称
- `labelName`: 标签名称
- `text`: 标签文本
- `x`: X 轴位置
- `headerY`: 铭牌 Y 轴位置
- `headerZ`: 铭牌 Z 轴位置
- `labelZ`: 标签 Z 轴位置

**返回**: { header, headerLabel }

### createGasAnalyzerScreenPanel

创建气体分析仪屏幕面板 (异步)

```typescript
async function createGasAnalyzerScreenPanel(
  name: string,
  size: [number, number],
  position: [number, number, number],
  data: GasAnalyzerScreenData
): Promise<THREE.Group>
```

**参数**:
- `name`: 屏幕名称
- `size`: [宽度, 高度]
- `position`: [x, y, z] 位置
- `data`: 屏幕数据

**返回**: Promise<THREE.Group>

**示例**:
```typescript
const screen = await createGasAnalyzerScreenPanel(
  'pm25-screen',
  [0.64, 0.2],
  [1.2, 1.3, -1.0],
  {
    status: '在线运行',
    layout: 'single',
    name: 'PM₂.₅',
    value: '35',
    unit: 'ug/m³',
  }
)
```

## 工具函数 API

### createBox

创建盒子几何体

```typescript
function createBox(
  name: string,
  size: [number, number, number],
  position: [number, number, number],
  color: number
): THREE.Mesh
```

**参数**:
- `name`: 对象名称
- `size`: [宽度, 高度, 深度]
- `position`: [x, y, z] 位置
- `color`: 颜色 (十六进制)

**返回**: Three.js Mesh 对象

**示例**:
```typescript
const box = createBox(
  'device-body',
  [0.76, 1.48, 0.32],
  [1.0, 0.82, -1.18],
  0xf4f7f8
)
```

### getGasAnalyzerTextureMetrics

获取气体分析仪纹理度量

```typescript
function getGasAnalyzerTextureMetrics(
  worldWidth: number,
  worldHeight: number
): GasAnalyzerTextureMetrics

interface GasAnalyzerTextureMetrics {
  logicalWidth: number   // 逻辑宽度
  logicalHeight: number  // 逻辑高度
  physicalWidth: number  // 物理宽度
  physicalHeight: number // 物理高度
  dpr: number           // 设备像素比
}
```

**参数**:
- `worldWidth`: 3D 世界宽度
- `worldHeight`: 3D 世界高度

**返回**: 纹理度量对象

### getGasAnalyzerScreenTypography

获取气体分析仪屏幕排版

```typescript
function getGasAnalyzerScreenTypography(
  logicalWidth: number,
  logicalHeight: number,
  layout: 'single' | 'nox'
): GasAnalyzerScreenTypography

interface GasAnalyzerScreenTypography {
  paddingX: number       // 水平内边距
  paddingY: number       // 垂直内边距
  statusFont: number     // 状态字体大小
  nameFont: number       // 名称字体大小
  valueFont: number      // 数值字体大小
  unitFont: number       // 单位字体大小
  headerGap: number      // 头部间距
  footerGap: number      // 底部间距
  valueGap: number       // 数值间距
  rowGap?: number        // 行间距 (nox)
  nameColumnWidth?: number  // 名称列宽 (nox)
}
```

**参数**:
- `logicalWidth`: 逻辑宽度
- `logicalHeight`: 逻辑高度
- `layout`: 布局类型

**返回**: 排版配置对象

---

**文档版本**: 1.0.0  
**最后更新**: 2026/06/24
