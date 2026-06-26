# Three.js 相机控制系统

> 基于站房数字孪生项目的实战经验

## 概述

Three.js 的相机控制系统负责响应用户输入（鼠标、键盘、触摸等），更新相机的位置、朝向和目标点，实现场景的交互式浏览。

**核心概念**：
- **相机（Camera）**：观察者的眼睛，定义了"从哪里看"
- **目标点（Target）**：相机看向的位置，定义了"看向哪里"
- **控制器（Controls）**：连接用户输入和相机状态的中间层

## OrbitControls 工作原理

### 基本概念

`OrbitControls` 是 Three.js 最常用的控制器，实现"环绕观察"的交互模式：
- 相机围绕目标点旋转（像卫星环绕地球）
- 目标点可以平移
- 相机可以拉近/拉远（改变距离）

### 核心数据结构

```typescript
class OrbitControls {
  object: Camera          // 被控制的相机
  target: Vector3         // 目标点（相机看向的位置）
  
  // 相机相对于 target 的位置由球坐标系描述：
  // - theta (方位角)：水平旋转角度
  // - phi (极角)：垂直旋转角度  
  // - radius (半径)：相机到 target 的距离
}
```

**关键理解**：相机位置 = target + offset（offset 由球坐标系计算）

### 三种基本操作

#### 1. 旋转（Rotate）
- **鼠标**：左键拖拽
- **效果**：相机环绕 target 旋转，distance 不变
- **实现**：改变球坐标的 theta 和 phi

#### 2. 平移（Pan）
- **鼠标**：右键拖拽 或 Ctrl + 左键
- **效果**：target 和 camera 同步移动
- **实现**：在屏幕空间计算偏移，转换为世界空间，同时应用到 target 和 camera

#### 3. 缩放（Zoom）
- **鼠标**：滚轮
- **效果**：相机靠近或远离 target
- **实现**：改变球坐标的 radius

## 自定义键盘控制

### 问题：为什么需要自定义

OrbitControls 专注于鼠标操作，键盘控制需要自己实现。直接的挑战：

**问题 1**：只移动 target 会导致视角偏移
```typescript
// ❌ 错误：只移动 target
controls.target.x += 0.1  // target 移动了
// camera 位置没变 → 相机不再看向 target → 视角偏移
```

**问题 2**：离散事件导致顿挫感
```typescript
// ❌ 在 keydown 事件中直接移动
onKeyDown() {
  controls.target.x += 0.1  // 按一次动一次，不流畅
}
```

### 解决方案：同步移动 + 状态驱动

#### 核心思路 1：同步移动

**关键**：平移时，target 和 camera 必须移动相同的偏移量

```typescript
// ✅ 正确：同步移动
const moveVector = new Vector3(0.1, 0, 0)
controls.target.add(moveVector)
camera.position.add(moveVector)  // 保持相对位置不变
```

**为什么 OrbitControls 的平移不会偏移**：因为内部实现了同步移动。

#### 核心思路 2：状态驱动

**离散事件** → **状态驱动** + **帧循环更新**

```typescript
// 1. 用状态对象记录按键
const keyState = {
  forward: false,
  backward: false,
  left: false,
  right: false,
}

// 2. 事件只修改状态
onKeyDown(event) {
  if (event.key === 'w') keyState.forward = true
}

onKeyUp(event) {
  if (event.key === 'w') keyState.forward = false
}

// 3. 在动画循环中更新位置
function animate() {
  update(performance.now())  // 每帧调用
  // ...
}

function update(currentTime) {
  const deltaTime = (currentTime - lastTime) / 1000  // 秒
  
  if (keyState.forward) {
    const distance = speed * deltaTime  // 距离 = 速度 × 时间
    // 移动相机和 target
  }
}
```

**优势**：
- 按住按键 → 持续移动（平滑）
- 多个按键同时生效（如 W+A 斜向移动）
- 与帧率无关（通过 deltaTime 标准化）

## 坐标系与相机相对移动

### 世界坐标系 vs 相机坐标系

**问题**：用户按 W（前进）时，应该朝哪个方向移动？

- **世界坐标系**：固定的 +Z 或 -Z 方向 → ❌ 不符合直觉（相机旋转后"前方"变了）
- **相机坐标系**：相机当前朝向的前方 → ✅ 符合直觉

### 相机相对移动的实现

#### 前后移动（Forward/Backward）

```typescript
// 获取相机朝向
const forward = new Vector3()
camera.getWorldDirection(forward)

// 投影到 XZ 平面（水平移动）
forward.y = 0
forward.normalize()

// 向前移动
const moveVector = forward.multiplyScalar(distance)
```

**为什么投影到 XZ 平面**：
- 保持水平移动，不会因为相机俯仰角而上下移动
- 符合第一人称/第三人称移动习惯

#### 左右移动（Strafe）

```typescript
// 获取相机的右向量（相机矩阵的 X 轴）
const right = new Vector3()
right.setFromMatrixColumn(camera.matrix, 0)

// 投影到 XZ 平面
right.y = 0
right.normalize()

// 向右移动
const moveVector = right.multiplyScalar(distance)
```

#### 上下移动（Up/Down）

```typescript
// 直接使用世界 Y 轴
const moveVector = new Vector3(0, distance, 0)
```

**上下移动不需要相对化**：上下的概念在世界空间是固定的。

### 旋转相机（方向键）

使用球坐标系实现环绕旋转：

```typescript
// 1. 获取相机相对于 target 的向量
const offset = new Vector3()
offset.copy(camera.position).sub(controls.target)

// 2. 转换为球坐标
const spherical = new Spherical()
spherical.setFromVector3(offset)

// 3. 应用旋转增量
spherical.theta += azimuthDelta  // 水平旋转
spherical.phi += polarDelta      // 垂直旋转

// 4. 转回笛卡尔坐标
offset.setFromSpherical(spherical)

// 5. 更新相机位置
camera.position.copy(controls.target).add(offset)
```

**球坐标系的优势**：
- 天然表达"环绕"运动
- 容易限制垂直角度（避免翻转）
- 保持到 target 的距离不变

## 平滑控制的核心要素

### 1. 基于速度而非步长

```typescript
// ❌ 固定步长（与帧率相关）
const step = 0.1
position.x += step  // 60fps → 6米/秒，30fps → 3米/秒

// ✅ 基于速度（与帧率无关）
const speed = 2.0  // 米/秒
const distance = speed * deltaTime
position.x += distance  // 任何帧率都是 2米/秒
```

### 2. 时间增量（Delta Time）

```typescript
let lastTime = performance.now()

function update(currentTime) {
  const deltaTime = (currentTime - lastTime) / 1000  // 转为秒
  lastTime = currentTime
  
  // 使用 deltaTime 计算移动距离
}
```

**为什么需要 deltaTime**：
- 不同设备帧率不同（30fps、60fps、144fps）
- 同一设备帧率可能波动
- deltaTime 标准化移动速度，保证一致的用户体验

### 3. 状态合并

```typescript
// 多个按键可以同时生效
if (keyState.forward) moveVector.z -= 1
if (keyState.backward) moveVector.z += 1
if (keyState.left) moveVector.x -= 1
if (keyState.right) moveVector.x += 1

// 归一化后再应用速度
moveVector.normalize()
moveVector.multiplyScalar(speed * deltaTime)
```

**为什么归一化**：斜向移动（W+A）不应该比单向移动（W）更快。

## 空间约束

限制相机/目标点在允许的范围内（如房间边界、地面以上）：

```typescript
function constrainTarget(target) {
  return new Vector3(
    clamp(target.x, minX, maxX),
    clamp(target.y, minY, maxY),
    clamp(target.z, minZ, maxZ)
  )
}

// 每次移动后应用约束
controls.target.add(moveVector)
camera.position.add(moveVector)

const constrained = constrainTarget(controls.target)
const delta = constrained.clone().sub(controls.target)
controls.target.copy(constrained)
camera.position.add(delta)  // camera 也要应用同样的约束偏移
```

## 控制系统架构模式

### 模式 1：事件驱动（简单场景）

```typescript
window.addEventListener('keydown', (event) => {
  if (event.key === 'w') {
    // 直接移动
    controls.target.z -= 0.1
    controls.update()
  }
})
```

**适用**：
- 简单的一次性操作（如重置视角）
- 不需要平滑移动
- 不需要多按键组合

### 模式 2：状态驱动 + 帧循环（复杂场景）

```typescript
// 1. 状态对象
const state = { ... }

// 2. 事件处理器（只修改状态）
onKeyDown(event) { state.forward = true }
onKeyUp(event) { state.forward = false }

// 3. 更新函数（在 requestAnimationFrame 中调用）
function update(deltaTime) {
  // 根据状态计算移动
  // 应用到相机和 target
}
```

**适用**：
- 需要平滑控制
- 多按键组合
- 复杂的移动逻辑

### 模式 3：缓动动画（定位到目标）

```typescript
function animateCameraTo(targetPos, targetLookAt, duration) {
  const startPos = camera.position.clone()
  const startTarget = controls.target.clone()
  const startTime = performance.now()
  
  function animate(currentTime) {
    const elapsed = currentTime - startTime
    const t = Math.min(elapsed / duration, 1)
    const eased = easeInOutCubic(t)
    
    camera.position.lerpVectors(startPos, targetPos, eased)
    controls.target.lerpVectors(startTarget, targetLookAt, eased)
    
    if (t < 1) requestAnimationFrame(animate)
  }
  
  animate(startTime)
}
```

**适用**：
- 点击列表项定位到设备
- 双击设备聚焦
- 预设视角切换

**缓动函数**：让动画更自然（慢进快出、快进慢出等）

## 最佳实践

### 1. 始终在移动后调用 controls.update()

```typescript
controls.target.x += 0.1
camera.position.x += 0.1
controls.update()  // ← 必须调用，否则相机不会更新朝向
```

### 2. 平移时同步移动 camera 和 target

```typescript
// ✅ 正确
const move = new Vector3(1, 0, 0)
controls.target.add(move)
camera.position.add(move)

// ❌ 错误
controls.target.add(move)  // 只移动 target → 视角偏移
```

### 3. 避免直接修改 camera.position（旋转时）

```typescript
// ✅ 正确：通过球坐标系旋转
const offset = camera.position.clone().sub(controls.target)
const spherical = new Spherical().setFromVector3(offset)
spherical.theta += delta
camera.position.copy(controls.target).add(offset.setFromSpherical(spherical))

// ❌ 错误：直接修改 position
camera.position.x += 0.1  // 破坏了相机和 target 的关系
```

### 4. 使用 deltaTime 标准化速度

```typescript
// ✅ 基于速度
const distance = speed * deltaTime

// ❌ 固定步长
const distance = 0.1  // 帧率依赖
```

### 5. 键盘控制用状态驱动

```typescript
// ✅ 状态 + 帧循环
const state = { ... }
onKeyDown() { state.x = true }
update(deltaTime) { if (state.x) move() }

// ❌ 事件驱动
onKeyDown() { move() }  // 不平滑
```

### 6. 相机相对移动投影到水平面

```typescript
// ✅ 投影到 XZ 平面
forward.y = 0
forward.normalize()

// ❌ 不投影
// 会因为相机俯仰角而上下移动
```

## 相关概念（延伸）

### 其他控制器

Three.js 提供多种控制器，适用于不同场景：

- **FlyControls**：飞行模拟器风格，6 自由度
- **FirstPersonControls**：第一人称射击游戏风格
- **PointerLockControls**：鼠标锁定，用于 FPS 游戏
- **TrackballControls**：类似 OrbitControls，但无上下限制
- **TransformControls**：用于对象变换（移动、旋转、缩放）

### 补间动画库

手写缓动动画可以用补间库简化：
- **TWEEN.js**：轻量级补间动画库
- **GSAP**：强大的动画引擎

### 其他输入设备

- **触摸控制**：通过 `touchstart`、`touchmove` 事件
- **手柄控制**：通过 Gamepad API
- **VR 控制器**：通过 WebXR API

### 物理引擎集成

复杂场景可以集成物理引擎：
- **Cannon.js** / **Ammo.js**：碰撞检测、重力模拟
- 控制器只负责施加力，物理引擎负责计算运动

## 总结

**核心要点**：

1. **OrbitControls 的本质**：相机环绕 target 旋转，用球坐标系描述
2. **平移的关键**：target 和 camera 必须同步移动
3. **平滑控制的秘诀**：状态驱动 + 帧循环 + deltaTime
4. **相机相对移动**：使用相机坐标系，投影到水平面
5. **三种架构模式**：事件驱动、状态驱动、缓动动画

**实战经验**：
- 键盘控制比想象中复杂，需要仔细处理 camera 和 target 的关系
- 用户体验取决于细节：平滑度、速度、约束
- 模块化设计：把控制逻辑从主文件抽离，便于测试和复用

---

**参考**：
- [OrbitControls 源码](https://github.com/mrdoob/three.js/blob/dev/examples/jsm/controls/OrbitControls.js)
- 本项目实现：`src/controls/keyboard-controls.ts`
