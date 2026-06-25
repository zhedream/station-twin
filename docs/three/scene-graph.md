# Three.js 场景图与 HTML/SVG 类比

用 **HTML / SVG** 理解 Three.js，能降低 3D 入门门槛。本文整理场景树、对象查找、Group、外部模型（glTF/GLB）等概念，并与 DOM/SVG 对照。

---

## 核心类比总览

| Three.js | HTML / SVG | 说明 |
|----------|------------|------|
| `Scene` | `document` / `<svg>` 根 | 场景根节点 |
| `Group` | SVG `<g>` | 不绘制、有变换的分组容器 |
| `Mesh` | 带可见内容的元素（如 `<rect>`） | 有几何体 + 材质，参与渲染 |
| `parent` / `children` | `parentNode` / `childNodes` | 显式父子引用，**不是原型链** |
| `add()` / `remove()` | `appendChild()` / `removeChild()` | 建立 / 拆除树关系 |
| `traverse()` | 递归 `querySelectorAll` 式遍历 | 深度优先走子树 |
| `getObjectByName()` | `getElementById`（只返回第一个） | 按 `name` 查找 |
| 代码建模 | 手写 `<rect>` `<circle>` `<g>` | `BoxGeometry` + `Mesh` + `Group` |
| 加载 `.glb` | 引入现成 SVG 资产 | `GLTFLoader` 加载外部模型 |

**原型链 vs 场景树**：`Mesh extends Object3D` 是**类型继承**（`isMesh` 等）；场景树靠 `parent` / `children`，与 DOM 一样，和原型链无关。

---

## 场景树：怎么连起来的

每个节点都是 `Object3D`（或其子类）。`add(child)` 时 Three.js 会：

1. `child.removeFromParent()` — 先从旧父节点移除（一个对象只能有一个父节点）
2. `child.parent = this`
3. `this.children.push(child)`

```
Scene
├── Mesh (floor)
├── Group (exhaust-fan)          ← 设备根分组
│   ├── Mesh (panel)
│   ├── Group (blades)           ← 可嵌套 Group
│   │   ├── Mesh (blade)
│   │   └── Mesh (blade) …
│   └── Mesh (hub)
└── Group (gas-analyzer)
```

**任意 `Object3D` 子类**都可以有子节点，不限于 `Group`：

| 类型 | 能 `add()` 子节点 | 是否自身参与绘制 |
|------|-------------------|------------------|
| `Scene` | ✅ | 否（根容器） |
| `Group` | ✅ | 否 |
| `Mesh` | ✅（少见） | ✅ |
| `Light` / `Camera` | ✅ | 视类型而定 |

子节点的 `position` / `rotation` / `scale` 相对父节点；父节点变换会级联到所有后代（矩阵相乘）。

---

## Group ≈ SVG 的 `<g>`

`Group` **没有** geometry / material，渲染器不会为它单独 draw。

| | SVG `<g>` | Three.js `Group` |
|---|-----------|------------------|
| 自身可见内容 | 无 | 无 |
| 组织子元素 | ✅ | ✅ `add()` |
| 统一变换 | `transform="…"` | `position` / `rotation` / `scale` |
| 子元素各自绘制 | ✅ | ✅ 各 `Mesh` 独立渲染 |

**不是** CSS `display: contents`：Group 仍参与**变换链**（例如旋转 `blades` Group，4 片扇叶一起转）。更接近「带 `transform` 的空壳父节点」。

station-twin 示例（`exhaust-fan.ts`）：

```typescript
const fan = new THREE.Group()
fan.add(panel, grillRing, blades, hub)

const blades = new THREE.Group()
blades.position.set(centerX, centerY, centerZ)
// 对 blades.rotation 赋值 → 4 片扇叶共转
```

---

## 对象查找

### `getObjectByName` — 只返回第一个

`name` **不要求唯一**；不唯一时**静默返回深度优先遍历的第一个**，不会报错。

遍历顺序：先当前节点，再 `children[0]` → `children[1]` → … 递归。

**需要唯一 `name` 的场景**：`getObjectByName`、依赖名称做逻辑（如 `controls-target-helper`）。

### `getObjectsByProperty` — 返回全部匹配

```typescript
// 所有同名扇叶
const blades = fan.getObjectsByProperty('name', 'exhaust-fan-blade')

// 所有 Mesh
const meshes = scene.getObjectsByProperty('isMesh', true)
```

实现为 `this[propertyName] === value`（严格相等 `===`），适用于 **Object3D 顶层属性**（`name`、`visible`、`isMesh` 等）。

### `userData` 不能用属性路径筛选

```typescript
// ❌ 无效 — 没有顶层 key 'userData.kind'
scene.getObjectsByProperty('userData.kind', 'device')

// ✅ 用 traverse
const devices: THREE.Object3D[] = []
scene.traverse((obj) => {
  if (obj.userData.kind === 'device') devices.push(obj)
})
```

项目里也可在创建时缓存引用（如 `clickableObjects`），比每帧遍历更高效。

### 性能注意

`getObjectByName` / `getObjectsByProperty` / `traverse` 都会递归子树。**场景加载后查一次、缓存引用**；不要放在 `requestAnimationFrame` 里每帧调用。

---

## 代码建模 vs 加载模型

| | 代码建模 | 加载 glTF / GLB |
|---|----------|-----------------|
| 类比 | 手写 SVG | 引入现成 SVG 文件 |
| 运行时结构 | `Group` / `Mesh` 树 | 同样是 `Group` / `Mesh` 树 |
| 改颜色 | `material.color.set()` | 加载后 `traverse` + 改 `material`（注意 `.clone()`） |
| 改结构 | 随时 `add` / `remove` | 改造型通常回 Blender 重导；运行时多为显隐 / 变换 |
| 点击交互 | `userData` + 射线检测 | 同样在加载后设 `userData` |

```typescript
import { GLTFLoader } from 'three/addons/loaders/GLTFLoader.js'

const loader = new GLTFLoader()
loader.load('/models/device.glb', (gltf) => {
  const model = gltf.scene
  scene.add(model)

  model.traverse((obj) => {
    obj.userData.kind = 'device'
    // 按部件名控制（Blender 里命名的会保留）
    // model.getObjectByName('screen')
  })
})
```

加载后可用 `getObjectByName`、`rotation`、`visible`、`AnimationMixer` 等，思路与手写场景一致。

---

## glTF 与 GLB

二者是 **glTF 2.0 规范的两种封装**，平级，不是父子格式；互转一般**无损**。

| | `.gltf` | `.glb` |
|---|---------|--------|
| 主描述 | JSON 文本 | 内嵌 JSON chunk |
| 几何数据 | 外部 `.bin`（常见） | 内嵌 BIN chunk |
| 贴图 | 外部 `.png` / `.jpg` | 可内嵌或外链 |
| 文件数量 | 通常多文件 | 通常单文件 |
| 手改 | JSON 部分可编辑 | 需工具解包 |
| Web 部署 | 开发调试友好 | **上线常用**（少请求） |

```
glTF 2.0 规范
    ├── .gltf   JSON + 外部 .bin / 贴图（不是 zip，不能 unzip）
    └── .glb    单文件二进制容器（也不是 docx 式 zip）
```

工具互转示例：`npx @gltf-transform/cli copy input.gltf output.glb`（反向亦可）。

### GLTFLoader

**一个 Loader 同时支持 `.gltf` 和 `.glb`**，按文件内容自动识别（GLB 文件头魔数为 `glTF`），无需 `GLBLoader`。

```typescript
loader.load('/models/a.glb', onLoad)   // ✅
loader.load('/models/a.gltf', onLoad)  // ✅ 需能访问同目录 .bin、贴图
```

其他格式各用各的 Loader：`OBJLoader`、`FBXLoader`、`STLLoader` 等。

---

## SVG 与 3D 的边界（题外）

SVG 是 **2D 矢量**，没有真实 Z-Buffer、光照、透视投影管线。可以手绘透视或靠 CSS 3D 翻转「平面图层」，但不是真 3D 网格。站房数字孪生这类需求应使用 **WebGL / Three.js**；用 SVG 理解 **场景树和 Group** 很合适，但模型资产是另一层（顶点 / 面 / 贴图，而非路径）。

---

## 与本项目的关系

| 文档 / 代码 | 关联 |
|-------------|------|
| `src/devices/exhaust-fan.ts` | Group 嵌套、同名 `name`、级联变换 |
| `src/App.vue` | `scene.add`、`getObjectByName`、`userData` 点击 |
| [dom-ui.md](dom-ui.md) | DOM 贴到 Mesh 上（另一维度：纹理） |
| [material-lighting.md](material-lighting.md) | Mesh 材质与光照 |

---

## 速查

| 问题 | 答案 |
|------|------|
| 场景树靠什么连接？ | `parent` / `children`，`add()` 维护 |
| Group 是什么？ | 不绘制的变换容器，≈ SVG `<g>` |
| `name` 要唯一吗？ | 不强制；`getObjectByName` 只取第一个 |
| 找全部同名？ | `getObjectsByProperty('name', '…')` |
| 筛 `userData`？ | `traverse` + 自定义判断 |
| Web 常用模型格式？ | glTF / GLB |
| 加载用哪个 Loader？ | `GLTFLoader`（同时支持 .gltf / .glb） |
