# AGENTS.md - 项目架构文档

[文档索引](docs/README.md) @docs/README.md

AGENTS 是 AI Agent 的文档，用于指导 AI Agent 如何使用和开发。

文档索引是项目的文档索引，用于导航项目的各个文档。

及时维护更新 AGENTS 和 docs/README.md 以及其他相关文档，以保证文档的准确性和完整性。

> 本文档为 AI Agent 提供项目架构、代码组织和开发指南

## 📦 项目概览

**项目名称**: station-twin (环境监测站数字孪生)  
**技术栈**: Vue 3 + TypeScript + Three.js + Vite  
**架构模式**: 模块化、组件化、工厂模式  
**代码行数**: ~3200 行 (主文件 877 行 + 27 个模块 ~2323 行)

## 🏗️ 项目结构

### 核心文件结构

```
station-twin/
├── src/
│   ├── App.vue                      # 主入口 (877 行)
│   ├── main.ts                      # Vue 应用启动
│   │
│   ├── types/                       # 类型定义 (43 行)
│   │   └── device.ts               # 设备相关类型
│   │
│   ├── materials/                   # 材质系统 (40 行)
│   │   └── index.ts                # 基础几何体工厂
│   │
│   ├── controls/                    # 相机控制 (342 行) ✨
│   │   ├── index.ts                # 统一导出
│   │   ├── space-constraints.ts    # 空间边界约束
│   │   ├── camera-animation.ts     # 相机平滑动画
│   │   ├── camera-rotation.ts      # 相机环绕旋转
│   │   ├── device-focus.ts         # 设备定位计算
│   │   └── keyboard-controls.ts    # 键盘事件处理
│   │
│   ├── ui/                          # UI 组件 (665 行)
│   │   ├── panel-factory.ts        # 面板工厂函数
│   │   ├── nameplate.ts            # 设备铭牌
│   │   ├── screen-renderer.ts      # 屏幕渲染器
│   │   └── gas-analyzer-screen.ts  # 气体分析仪屏幕
│   │
│   ├── scene/                       # 场景管理 (187 行)
│   │   ├── lights.ts               # 光照配置
│   │   ├── camera.ts               # 相机视图管理
│   │   ├── inside-scene.ts         # 内部场景构建
│   │   └── outside-scene.ts        # 外部场景构建
│   │
│   ├── utils/                       # 工具函数 (201 行)
│   │   ├── texture.ts              # 纹理处理
│   │   └── layout.ts               # 布局计算
│   │
│   └── devices/                     # 设备模型
│       ├── index.ts                # 统一导出
│       ├── air-conditioner.ts      # 空调
│       ├── exhaust-fan.ts          # 排风扇
│       ├── gas-cylinders.ts        # 标气瓶
│       ├── device-screen.ts        # 设备屏幕
│       ├── quality-control-unit.ts # 质控单元
│       ├── particle-analyzer.ts    # 颗粒物分析仪
│       ├── gas-analyzer.ts         # 气体分析仪
│       ├── other-analyzer.ts       # 其他分析仪
│       ├── ups.ts                  # UPS
│       ├── voltage-stabilizer.ts   # 稳压电源
│       ├── mains-power-monitor.ts  # 市电监测
│       ├── security-camera.ts      # 安防摄像头
│       ├── roof-camera.ts          # 屋顶摄像头
│       ├── ceiling-light.ts        # 天花板照明
│       ├── smoke-detector.ts       # 烟感报警
│       ├── sound-light-alarm.ts    # 声光报警
│       └── access-control.ts       # 门禁电子屏幕（右侧墙壁挂）
│
├── docs/                            # 文档目录
│   ├── 需求.md                      # 需求文档
│   ├── 推荐.md                      # 技术推荐
│   ├── architecture.md             # 架构文档
│   └── api/                        # API 文档
│
├── .claude/                         # AI 工作目录
│   └── plans/                      # 重构计划和报告
│
├── AGENTS.md                        # 本文件
└── README.md                        # 项目说明
```

## 📐 架构设计

### 分层架构

```
┌─────────────────────────────────────────┐
│           App.vue (主入口)               │
│  - Vue 生命周期管理                       │
│  - Three.js 初始化                       │
│  - 场景协调和状态管理                     │
│  - 用户交互处理                          │
└─────────────────────────────────────────┘
                    │
        ┌───────────┼───────────┬──────────┐
        ▼           ▼           ▼          ▼
┌──────────┐  ┌──────────┐  ┌──────────┐ ┌──────────┐
│  scene/  │  │   ui/    │  │ devices/ │ │ controls/│ ✨
│ 场景管理  │  │ UI 组件  │  │ 设备模型  │ │ 相机控制  │
└──────────┘  └──────────┘  └──────────┘ └──────────┘
        │           │           │          │
        └───────────┼───────────┴──────────┘
                    ▼
        ┌───────────────────────┐
        │   materials/  utils/   │
        │   基础层 + 工具函数     │
        └───────────────────────┘
                    │
                    ▼
        ┌───────────────────────┐
        │       types/           │
        │      类型定义层         │
        └───────────────────────┘
```

### 模块职责

#### 1. **App.vue** (主入口, 877 行)

**职责**: Vue 组件管理、Three.js 初始化、场景协调、事件处理

**核心功能**:

- Three.js 场景、相机、渲染器初始化
- OrbitControls 配置（水平平移、视角限制）
- 场景切换 (inside ↔ outside)
- 设备点击交互和双击定位
- 动画循环和空间约束
- 设备信息配置和列表展示
- 事件监听器管理

**关键变量**:

```typescript
scene: THREE.Scene              // Three.js 场景
camera: THREE.PerspectiveCamera // 相机
renderer: THREE.WebGLRenderer   // 渲染器
controls: OrbitControls         // 轨道控制器
clickableObjects: THREE.Object3D[] // 可点击对象列表
deviceObjects: Map<string, THREE.Object3D> // 设备对象映射
deviceInfos: DeviceInfoMap      // 设备信息配置
handleKeyDown: (event: KeyboardEvent) => void // 键盘处理器
```

#### 2. **controls/** (相机控制, 342 行) ✨

**职责**: 所有相机和交互控制逻辑

**模块列表**:

- `space-constraints.ts` (49 行) - 空间边界约束
  - `constrainTargetToRoom()` - 限制 target 在房间范围内
  - 配置房间边界和墙体厚度

- `camera-animation.ts` (62 行) - 相机平滑动画
  - `animateCameraTo()` - 缓动动画移动相机
  - easeInOutCubic 缓动函数
  - 支持 onUpdate/onComplete 回调

- `camera-rotation.ts` (38 行) - 相机环绕旋转
  - `rotateCamera()` - 球坐标系旋转相机
  - 自动限制垂直角度

- `device-focus.ts` (87 行) - 设备定位计算
  - `calculateDeviceFocus()` - 计算定位相机位置
  - 支持保持距离/自适应距离模式
  - 返回相机位置、目标点、设备信息

- `keyboard-controls.ts` (94 行) - 键盘事件处理
  - `createKeyboardControls()` / `createKeyboardHandler()` - 键盘控制系统
  - WASD 平移、RF/Space/Shift 上下、方向键旋转
  - 过滤输入框事件

**设计模式**:
- 纯函数 + 工厂函数模式
- 参数化配置，易于测试
- 闭包捕获依赖，返回事件处理器

#### 3. **types/** (类型定义, 43 行)

**职责**: 集中管理项目类型定义

**核心类型**:

```typescript
interface DeviceInfo {
  name: string
  status: string
  temperature: string
}

type DeviceId = 'air-conditioner-1' | 'air-conditioner-2' | ...

type DeviceInfoMap = Record<DeviceId, DeviceInfo>

interface GasAnalyzerScreenData {
  status: string
  layout: 'single' | 'nox'
  name?: string
  value?: string
  unit?: string
  rows?: GasAnalyzerScreenRow[]
}
```

#### 3. **materials/** (材质系统, 40 行)

**职责**: 提供基础几何体创建函数

**核心函数**:

```typescript
createMaterial(color: number): THREE.MeshStandardMaterial
createBox(name, size, position, color): THREE.Mesh
```

#### 4. **ui/** (UI 组件, 665 行)

**职责**: UI 元素创建和渲染

**模块**:

- `panel-factory.ts`: 面板工厂 (createFlatPanel, createPanelWithBorder)
- `nameplate.ts`: 设备铭牌创建
- `screen-renderer.ts`: DOM 纹理渲染器初始化
- `gas-analyzer-screen.ts`: 气体分析仪屏幕渲染 (365 行)

**核心函数**:

```typescript
createFlatPanel(name, size, position, color): THREE.Mesh
createPanelWithBorder(name, size, position, color): THREE.Group
createDeviceNameplate(...): { header, headerLabel }
createGasAnalyzerScreenPanel(...): Promise<THREE.Group>
```

#### 5. **scene/** (场景管理, 187 行)

**职责**: 场景对象创建和相机视图管理

**模块**:

- `lights.ts`: 光照配置 (环境光 + 方向光)
- `camera.ts`: 相机视图预设和切换
- `inside-scene.ts`: 内部场景对象创建
- `outside-scene.ts`: 外部场景对象创建

**核心函数**:

```typescript
addLights(scene): void
saveCurrentCameraView(...): void
applyCameraView(...): void
createOutsideSceneObjects(): OutsideSceneObjects
createInsideSceneObjects(deviceInfos): Promise<InsideSceneObjects>
```

#### 6. **utils/** (工具函数, 201 行)

**职责**: 通用工具函数

**模块**:

- `texture.ts`: 纹理处理 (DPR 计算、Canvas 创建、屏幕排版)
- `layout.ts`: 布局计算 (设备铭牌、分析仪机身布局)

**核心函数**:

```typescript
getGasAnalyzerTextureMetrics(width, height): GasAnalyzerTextureMetrics
getGasAnalyzerScreenTypography(...): GasAnalyzerScreenTypography
createCanvasWithDpr(metrics): HTMLCanvasElement
getAnalyzerBodyLayoutMetrics(headerY): AnalyzerBodyLayoutMetrics
```

#### 7. **devices/** (设备模型)

**职责**: 所有设备 3D 模型创建

**设备列表**:

1. `air-conditioner.ts` - 空调
2. `exhaust-fan.ts` - 排风扇
3. `gas-cylinders.ts` - 标气瓶组
4. `device-screen.ts` - 设备屏幕
5. `quality-control-unit.ts` - 质控单元
6. `particle-analyzer.ts` - 颗粒物分析仪
7. `gas-analyzer.ts` - 气体分析仪
8. `other-analyzer.ts` - 其他分析仪
9. `ups.ts` - UPS
10. `voltage-stabilizer.ts` - 稳压电源
11. `mains-power-monitor.ts` - 市电监测
12. `security-camera.ts` - 安防摄像头（天花板吊装）
13. `roof-camera.ts` - 屋顶摄像头（立杆式，屋顶对角 ×2，内外场景一致可点击）
14. `ceiling-light.ts` - 天花板照明灯
15. `smoke-detector.ts` - 烟感报警器
16. `sound-light-alarm.ts` - 声光报警器
17. `access-control.ts` - 门禁电子屏幕（右侧墙壁挂，屏幕朝向室内）

**函数签名模式**:

```typescript
// 同步设备
export function createDevice(x: number, deviceInfos: DeviceInfoMap): THREE.Group

// 异步设备 (包含屏幕渲染)
export async function createDevice(x: number, deviceInfos: DeviceInfoMap): Promise<THREE.Group>
```

## 🎮 交互功能

### 相机控制

**键盘控制**:
- `WASD` - 平移 target（前后左右）
- `R/F` - 上下移动 target（Rise/Fall，语义化）
- `Space/Shift` - 上下移动 target（符合游戏习惯）
- `方向键` - 环绕旋转相机

**鼠标控制**:
- `左键拖拽` - 环绕旋转（主操作）
- `右键拖拽` / `Ctrl+左键` - 水平平移 target（贴地移动）
- `滚轮` - 缩放（调整相机距离）

**设备交互**:
- `单击设备` - 显示设备信息面板
- `双击设备` - 定位到设备（保持当前距离）
- `点击列表项` - 定位到设备（自适应距离）

**空间约束**:
- target 自动约束在房间边界内
- 不能进入墙体、不能低于地面
- 可以在设备内部观察

## 🔧 开发指南

### 添加新设备

#### 步骤 1: 创建设备模块

```typescript
// src/devices/new-device.ts
import * as THREE from 'three'
import { createBox } from '../materials'
import { createDeviceNameplate } from '../ui/nameplate'
import type { DeviceInfoMap } from '../types/device'

export function createNewDevice(x: number, deviceInfos: DeviceInfoMap): THREE.Group {
  const device = new THREE.Group()
  device.name = 'new-device'
  device.userData.kind = 'device'
  device.userData.deviceInfo = deviceInfos['new-device']

  // 创建设备组件
  const body = createBox('new-device-body', [width, height, depth], [x, y, z], color)
  // ... 添加其他组件

  device.add(body)

  // 设置 userData
  device.traverse((object) => {
    object.userData.kind = 'device'
    object.userData.deviceInfo = deviceInfos['new-device']
  })

  return device
}
```

#### 步骤 2: 更新类型定义

```typescript
// src/types/device.ts
export type DeviceId =
  | 'air-conditioner-1'
  | 'air-conditioner-2'
  // ... 现有设备
  | 'new-device' // 添加新设备
```

#### 步骤 3: 导出设备

```typescript
// src/devices/index.ts
export { createNewDevice } from './new-device'
```

#### 步骤 4: 添加到场景

```typescript
// src/scene/inside-scene.ts
import { createNewDevice } from '../devices'

export async function createInsideSceneObjects(deviceInfos) {
  // ...
  const devices = [
    // ... 现有设备
    createNewDevice(x, deviceInfos),
  ]
  // ...
}
```

#### 步骤 5: 添加设备信息

```typescript
// src/App.vue
const deviceInfos: DeviceInfoMap = {
  // ... 现有设备
  'new-device': {
    name: '新设备',
    status: '在线',
    temperature: '25°C',
  },
}
```

### 添加新控制功能

#### 修改现有控制模块

```typescript
// src/controls/keyboard-controls.ts
// 添加新的键盘映射
switch (event.key.toLowerCase()) {
  // ... 现有按键
  case 'r': // 重置视角
    // 添加新功能
    break
}
```

#### 创建新控制模块

```typescript
// src/controls/new-control.ts
import * as THREE from 'three'
import type { OrbitControls } from 'three/examples/jsm/controls/OrbitControls.js'

export function newControlFunction(
  camera: THREE.PerspectiveCamera,
  controls: OrbitControls,
  // ... 其他参数
): void {
  // 实现新的控制逻辑
}
```

#### 导出新模块

```typescript
// src/controls/index.ts
export { newControlFunction } from './new-control'
```

#### 在 App.vue 中使用

```typescript
// App.vue
import { newControlFunction } from './controls'

// 在适当位置调用
newControlFunction(camera, controls, ...)
```

**设计原则**:
- ✅ 纯函数优先（无副作用）
- ✅ 参数化配置（避免硬编码）
- ✅ 使用工厂函数模式（需要闭包时）
- ✅ 添加 TypeScript 类型和 JSDoc 注释

### 添加新 UI 组件

```typescript
// src/ui/new-component.ts
import * as THREE from 'three'

export function createNewComponent(...params): THREE.Object3D {
  // 创建 UI 组件
  return object
}
```

### 修改场景布局

编辑 `src/scene/inside-scene.ts` 或 `outside-scene.ts`:

```typescript
// 调整设备位置
const device = createDevice(newX, deviceInfos) // 修改 x 坐标

// 调整墙壁、地板等
const wall = createBox('wall', [width, height, depth], [x, y, z], color)
```

## 🎨 设计规范

### 视觉风格

- **墙壁颜色**: `#94bae1` (浅蓝色)
- **设备外壳**: `#f4f7f8` (浅灰白)
- **描边颜色**: `#8a9199` (深灰)
- **描边宽度**: `0.006`
- **材质粗糙度**: `0.92` (默认)

### 光照配置

```typescript
// 环境光
const ambientLight = new THREE.AmbientLight(0xffffff, 2.0)

// 方向光
const directionalLight = new THREE.DirectionalLight(0xffffff, 1.8)
directionalLight.position.set(5, 10, 7.5)
directionalLight.castShadow = true
```

### 设备组件规范

每个设备必须包含:

1. **主体** (body) - 设备机身
2. **铭牌** (nameplate) - 白色铭牌 + 标签
3. **特定组件** - 根据设备类型添加

设备 userData 结构:

```typescript
object.userData = {
  kind: 'device',
  deviceInfo: {
    name: '设备名称',
    status: '在线/离线',
    temperature: '温度',
  },
}
```

## 🧪 测试和验证

### 运行检查

```bash
# 类型检查
pnpm run type-check

# 代码规范检查
pnpm run lint

# 生产构建
pnpm run build

# 开发服务器
pnpm run dev
```

### 验证清单

- [ ] TypeScript 类型检查通过
- [ ] ESLint 无错误
- [ ] 构建成功
- [ ] 设备在场景中正确显示
- [ ] 设备可点击并显示信息
- [ ] 场景切换正常
- [ ] 相机控制流畅

## 📝 代码规范

### 命名规范

- **文件名**: kebab-case (`gas-analyzer.ts`)
- **类型名**: PascalCase (`DeviceInfo`)
- **函数名**: camelCase (`createDevice`)
- **常量名**: UPPER_SNAKE_CASE (`GAS_ANALYZER_FONT_FAMILY`)

### 导入顺序

```typescript
// 1. 第三方库
import * as THREE from 'three'

// 2. 本地模块
import { createBox } from '../materials'
import { createDeviceNameplate } from '../ui/nameplate'

// 3. 类型
import type { DeviceInfoMap } from '../types/device'
```

### 注释规范

```typescript
/**
 * 创建设备模型
 * @param x - X 轴位置
 * @param deviceInfos - 设备信息映射
 * @returns Three.js Group 对象
 */
export function createDevice(x: number, deviceInfos: DeviceInfoMap): THREE.Group {
  // 实现
}
```

## 🔄 重构历史

### 重构成果 (2026/06/24)

- **初始状态**: App.vue 2105 行单文件
- **最终状态**: App.vue 578 行 + 21 个模块
- **减少代码**: 1527 行 (-73%)
- **架构模式**: 模块化 + 工厂模式
- **质量提升**: 可维护性⭐⭐⭐⭐⭐ 可测试性⭐⭐⭐⭐⭐

详见: [重构历史文档](docs/refactor-history.md)

## 📚 相关文档

- [需求文档](docs/需求.md) - 项目需求和设备清单
- [技术推荐](docs/推荐.md) - 技术选型建议
- [架构文档](docs/architecture.md) - 详细架构设计
- [重构历史](docs/refactor-history.md) - 完整重构过程和成果
- [API 文档](docs/api/) - 函数和类型 API 文档

## 🤝 贡献指南

### 开发流程

1. 创建功能分支: `git checkout -b feature/xxx`
2. 开发和测试
3. 运行检查: `pnpm run type-check && pnpm run lint`
4. 提交代码: `git commit -m "feat: xxx"`
5. 推送并创建 PR

### Commit 规范

- `feat`: 新功能
- `fix`: Bug 修复
- `refactor`: 代码重构
- `docs`: 文档更新
- `style`: 代码格式
- `test`: 测试相关
- `chore`: 构建/工具配置

## 📮 联系方式

- **项目**: station-twin (环境监测站数字孪生)
- **技术栈**: Vue 3 + TypeScript + Three.js
- **架构**: 模块化、工厂模式

---

## 📝 重构历史

### 2026/06 - controls 模块重构

**背景**: App.vue 从功能实现后的 1021 行，通过三阶段重构优化到 877 行。

**重构内容**:

#### 第一阶段 (commit: 7ced6cd)
- 提取 `space-constraints.ts` - 空间边界约束
- 提取 `camera-animation.ts` - 相机平滑动画
- App.vue: 1021 → 976 行 (-45 行)

#### 第二阶段 (commit: 1ca182b)
- 提取 `camera-rotation.ts` - 相机环绕旋转
- 提取 `device-focus.ts` - 设备定位计算
- App.vue: 976 → 929 行 (-47 行)

#### 第三阶段 (commit: 9545a0d)
- 提取 `keyboard-controls.ts` - 键盘事件处理
- App.vue: 929 → 877 行 (-52 行)

**总成果**:
- App.vue 减少 144 行 (-14.1%)
- 新增 controls 模块 342 行（6 个文件）
- 代码组织更清晰，可测试性大幅提升

**设计模式**:
- 纯函数 + 工厂函数模式
- 参数化配置
- 闭包捕获依赖

---

**最后更新**: 2026/06/24

**版本**: 1.0.0
