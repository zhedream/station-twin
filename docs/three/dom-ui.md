# Three.js 中展示 DOM UI 的方案

在 3D 场景里贴「屏幕 / 面板」类 UI，常见三条路：**CSS2D**、**CSS3D**、**Mesh + CanvasTexture**。  
核心差异：DOM 层能否参与 WebGL **深度缓冲（Z-Buffer）**，以及 **DOM 改了会不会自动反映到 3D**。

---

## 方案对比

| 维度 | CSS2DRenderer | CSS3DRenderer | Mesh + CanvasTexture |
|------|---------------|---------------|----------------------|
| **渲染层** | DOM 叠在 canvas 上 | DOM 叠在 canvas 上 | 纹理在 WebGL 网格内 |
| **贴合 3D 表面** | ❌ 始终面向相机 | ✅ 随物体旋转、透视 | ✅ 贴在 Plane 上 |
| **深度遮挡** | ❌ | ❌ | ✅ 含部分遮挡 |
| **DOM 自动更新** | ✅ 改 DOM 即生效 | ✅ 改 DOM 即生效 | ❌ 需手动同步（见下） |
| **布局方式** | HTML / CSS | HTML / CSS | DOM 栅格化 或 canvas 2D |
| **典型用途** | 名称标签、HUD | 曾用于设备屏（不推荐） | **设备屏、仪表盘** |

**结论**：要 **贴面 + 被墙挡**，选 **Mesh + CanvasTexture**；要 **悬浮标签**，选 **CSS2D**。**CSS3D 两条好处都不完整**，一般不优先。

---

## 三种方案

### 1. CSS2DRenderer

DOM 通过 `CSS2DObject` 挂在 3D 坐标上，**始终正对相机**（ billboard ）。

**优点**

- 实现简单，HTML/CSS 直接写
- **DOM 自动更新**：改文字、计时器、Vue 响应式，立刻可见
- 适合少量标签，性能压力小

**不足**

- **不贴设备表面**：旋转场景时像「悬浮字幕」，宽高与 3D 面片对不齐
- **不参与深度测试**：被墙、被其他物体挡住时仍显示在最上层

---

### 2. CSS3DRenderer

DOM 通过 `CSS3DObject` 进入 3D 变换，可 **贴合物体正面** 并随视角旋转。

**优点**

- HTML/CSS 布局，开发体验好
- **DOM 自动更新**：与 CSS2D 相同，改 DOM 即生效
- 比 CSS2D 更「贴」在设备上

**不足**

- **仍不参与 WebGL 深度缓冲**：DOM 层在 canvas 之上，墙挡设备时 **屏幕常穿帮**（整屏仍可见，或只能挡一半）
- 射线 / 背面剔除等 **补丁只能整屏隐藏**，无法做「挡一半」的正确裁剪
- 缩放、遮挡、层级需额外逻辑，越补越脆

---

### 3. Mesh + CanvasTexture（推荐用于设备屏）

流程：**DOM（或 canvas 2D）→ 栅格化为 canvas → `CanvasTexture` → `PlaneGeometry`**，屏幕是普通 WebGL 网格。

**优点**

- **深度遮挡正确**：与墙、其他设备同一套 Z-Buffer，部分遮挡自然成立
- **尺寸与 3D 面片一致**：纹理像素与世界单位可精确换算
- 可复用 DOM 做布局，再一次性「拍照」贴图

**不足**

- **DOM 不会自动更新到 3D**：改 DOM 后，3D 仍是旧图
- 必须 **主动刷新**：重画 canvas（或重新栅格化 DOM）→ `texture.needsUpdate = true`
- 高频更新（如 60fps 计时器）若每帧 DOM 栅格化，开销大；秒级数据或 canvas 2D 局部重绘更合适

---

## DOM 自动更新：细节

| 方案 | DOM 变了，3D 会变吗 | 原因 |
|------|---------------------|------|
| CSS2D / CSS3D | ✅ 自动 | 浏览器直接渲染 DOM，与 Three 共用同一套 DOM 树 |
| CanvasTexture | ❌ 不自动 | GPU 存的是**上次上传的像素**；Three 不监听 canvas / DOM 变化 |

CanvasTexture 刷新链路（概念）：

```
DOM / canvas 改内容 → needsUpdate = true → 下一帧上传到 GPU → 3D 屏幕更新
```

- **DOM → canvas**：栅格化是「拍照」，只在调用那一刻生效；不会随 DOM 自己变。
- **canvas → GPU**：也是按次上传；设 `needsUpdate = true` 会触发上传（内部通过 `version` 计数，无需手动改回 `false`）。
- **定时 / 数据推送**：在外层循环里「改 DOM → 栅格化或重画 canvas → `needsUpdate`」，栅格化函数本身保持纯函数。

**与 CSS 方案在实时性上的取舍**

- 要 **改 DOM 立刻见** 且 **不在乎遮挡** → CSS2D / CSS3D  
- 要 **遮挡正确** 且 **数据会变** → CanvasTexture + 按需刷新（可接受多一步）

---

## 选型建议

| 场景 | 推荐 |
|------|------|
| 设备名、状态角标 | CSS2D |
| 必须贴面 + 会被墙挡 + 数据会变 | Mesh + CanvasTexture |
| 贴面 + 必须 DOM 实时 + 可接受穿帮 | CSS3D（不推荐作默认） |
| 用射线判断挡不挡 | 仅作 CSS3D 补丁，不能替代 Z-Buffer |

**设备类屏幕**：优先 **Mesh + CanvasTexture**；DOM 负责布局定稿，运行时按数据频率刷新纹理。

---

## 纹理清晰度：DPR + 比例字号

CanvasTexture 容易「字小且糊」，需两层自动适配（station-twin 气体分析仪屏）：

| 层级 | 做法 | 作用 |
|------|------|------|
| **物理像素（DPR）** | `canvas 宽高 = 逻辑像素 × min(devicePixelRatio, 2)` | Retina / 高分屏提高纹理密度，减轻锯齿 |
| **逻辑字号** | 按面板 `logicalHeight` 比例算字号（如数值 ≈ 28% 高度） | 世界单位变大时字同比变大，不写死 14px |

注意：**DPR 只加倍纹理分辨率，字号不要再乘 DPR**，否则双重放大。绘制时用 `ctx.scale(dpr, dpr)` 在逻辑坐标系里排版即可。

数据变更后重新走一遍 metrics → 栅格化 → `texture.needsUpdate = true`。
