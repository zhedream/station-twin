# 设备铭牌与 PlaneGeometry

> 站房数字孪生中设备铭牌的实现原理、方案选型与项目实践

## 概述

设备铭牌是贴在设备正面的**平面标识**：白底黑字、Canvas 绘制文字、贴到 `PlaneGeometry` 上。与设备屏幕（`dom-ui.md`）不同，铭牌使用 `MeshBasicMaterial`，不受光照影响，文字始终清晰。

**项目代码位置：**

| 模块 | 路径 | 职责 |
|------|------|------|
| 铭牌工厂 | `src/ui/nameplate.ts` | Canvas 文字纹理、背景面板 |
| 平面面板 | `src/ui/panel-factory.ts` | `createFlatPanel`、`createPanelWithBorder` |
| 布局参数 | `src/utils/layout.ts` | 默认铭牌尺寸 `0.64 × 0.11` |
| UPS 示例 | `src/devices/ups.ts` | 小尺寸铭牌 `[0.16, 0.07]` |

---

## PlaneGeometry 基础

### 单面与法线

`PlaneGeometry` 默认只有**一个朝向**的面，法线指向 **+Z**（局部坐标）。从 +Z 方向看是正面，从 -Z 方向看是背面。

### 材质面（side）

| 值 | 行为 |
|----|------|
| `THREE.FrontSide`（默认） | 只渲染正面 |
| `THREE.BackSide` | 只渲染背面 |
| `THREE.DoubleSide` | 正反面都渲染，**共用同一套材质和贴图** |

### 背面剔除（Back-face Culling）

WebGL 默认不绘制背对相机的三角形。铭牌贴在设备正面（`frontZ`）时：

- **从正面看**：正常显示文字
- **从背面看**：整片消失（不是 bug，是性能优化）

这会造成一种「反直觉」：若铭牌上半截伸出机身轮廓，绕到后面时连悬空部分也看不见——因为本质是**零厚度的单面纸片**，不是有体积的实体牌。

---

## 项目中的铭牌实现

### 创建流程

```
Canvas 2D 绘制文字
    ↓
CanvasTexture
    ↓
PlaneGeometry + MeshBasicMaterial
    ↓
贴在设备正面 frontZ
```

`createDeviceNameplate` 返回两个对象：

1. **header** — 白色背景 + 描边（`createPanelWithBorder`）
2. **headerLabel** — 黑色文字层（`createDeviceNameplateLabel`）

### 关键材质参数

```typescript
new THREE.MeshBasicMaterial({
  map: texture,
  transparent: true,
  depthTest: true,
})
```

- `MeshBasicMaterial`：不受光照，适合文字标识
- `depthTest: true`：参与深度测试，可被其他物体遮挡
- `renderOrder: 1`：文字层略优先渲染

### 可配置 panelSize

`createDeviceNameplate` 支持可选 `panelSize`，默认 `[0.64, 0.11]`（分析仪等大设备）。UPS 等小设备传入自定义尺寸：

```typescript
const nameplateSize: [number, number] = [0.16, 0.07]
createDeviceNameplate(..., nameplateSize)
```

---

## 定位：避免「悬空」

`PlaneGeometry` 以**中心点**定位。若 `headerY` 对齐机身顶边，铭牌会一半在机身上、一半伸出机外。

**UPS 案例（需避免）：**

```
机身顶 y = 0.5，铭牌高 0.07，headerY = 0.5
→ 铭牌范围 y = 0.465 ~ 0.535
→ 上半截 (0.5 ~ 0.535) 悬空在机身外
```

**贴实写法：**

```typescript
// 铭牌顶边对齐机身顶
const headerY = bodyTop - panelHeight / 2

// 或：铭牌嵌在正面区域（质控单元做法）
const headerY = 1.16  // 落在上半机身门区域，而非顶边正中
```

| 设备 | headerY 策略 | 效果 |
|------|--------------|------|
| 质控单元 | 嵌在机身上半区域 | 与机身一体 |
| UPS（当前） | `height`（顶边正中） | 上半截悬空，后侧视角反直觉 |

---

## 背面可见方案对比

若需要从设备背面看到合理的铭牌背面（如灰色纯色），可考虑以下方案。

### 总览

| 方案 | 几何 | 背面效果 | 厚度感 | 复杂度 | 推荐度 |
|------|------|----------|--------|--------|--------|
| **双 Plane** | 前纹理 + 后灰面 | 纯色背面 | 无 | 低 | ★★★ 项目首选 |
| **DoubleSide 单 Plane** | 一片 | 镜像正面文字 | 无 | 最低 | ✗ 不推荐 |
| **Shader 单 Plane** | 一片 + `gl_FrontFacing` | 正面纹理 / 背面灰 | 无 | 中高 | 可选 |
| **薄 BoxGeometry** | 有厚度盒子 | 第 6 面灰色 | 有薄边 | 中 | 要实体感时 |
| **3D 凸起铭牌** | Extrude / Text / GLB | 视实现而定 | 明显 | 高 | 特写展示 |

### 1. 双 Plane（推荐）

两片 `PlaneGeometry` 背靠背组合：

- **前片**：Canvas 纹理 + 白底（现有逻辑）
- **后片**：`rotation.y = Math.PI`，灰色 `MeshBasicMaterial`

符合实物铭牌：正面印刷、背面素色。

**注意：**

- 前后片 Z 轴各偏移 `0.001 ~ 0.002`，避免 z-fighting
- 背面颜色可与机身统一（如 UPS 用 `0x3a3a3a`）

### 2. DoubleSide 单 Plane（不推荐）

```typescript
new MeshBasicMaterial({ map: texture, side: THREE.DoubleSide })
```

背面显示的是**同一张贴图的镜像**，不是灰色纯色。适合树叶、旗帜等正反同纹物体，不适合铭牌。

### 3. Shader 单 Plane（一片实现正/背）

单个 `PlaneGeometry` + `DoubleSide` + 自定义 fragment shader：

```glsl
if (gl_FrontFacing) {
  // 采样正面纹理
} else {
  gl_FragColor = vec4(0.23, 0.23, 0.23, 1.0); // 背面灰
}
```

面数最少，但需维护 shader，与现有 `MeshBasicMaterial` 流程不一致。

### 4. 薄 BoxGeometry

```typescript
new THREE.BoxGeometry(width, height, 0.003) // 约 3mm 厚
// material 数组：正面纹理，背面 + 四边灰色
```

一个 Mesh 即可实现正/背不同材质，侧面能看到薄边，比双 Plane 更有体积感。注意 Three.js 六面材质顺序与面的对应关系。

### 5. 3D 凸起铭牌

效果概念，实现分档：

| 层级 | 几何 | 说明 |
|------|------|------|
| 薄板盒子 | `BoxGeometry` | 最常见程序化做法 |
| 挤出轮廓 | `ExtrudeGeometry` | 圆角、倒角 |
| 立体字 | `TextGeometry` | 文字本身凸起 |
| 美术模型 | GLB 导出 | 最高真实感 |

站房远景场景一般不需要 Extrude / 立体字，双 Plane 或薄 Box 足够。

### 不适用方案

| 方案 | 原因 |
|------|------|
| Billboard | 始终朝向相机，像游戏 HUD，不像实体铭牌 |
| CSS2DRenderer | 屏幕空间标签，不参与深度，风格不统一 |

---

## 与描边技巧的关系

平面元素（抽屉门、屏幕、铭牌）缺乏边界时，使用 `createPanelWithBorder` 添加 `0.006` 宽描边。详见 [Three.js 笔记 - 实践技巧](README.md#ui-层次感增强)。

铭牌 = 描边背景（header）+ 文字层（headerLabel）+ 正确的正面定位。

---

## 实践检查清单

添加或调整设备铭牌时：

- [ ] `panelSize` 与设备宽度匹配（小设备勿用默认 `0.64`）
- [ ] `headerY` 贴实机身，避免上半截悬空
- [ ] `frontZ` / `detailZ` 略突出正面，文字层比背景再靠前 `0.001`
- [ ] 若需背面可见，优先双 Plane，勿用 DoubleSide 单面
- [ ] `group.name` 与 `DeviceId` 一致，保证点击交互

---

## 相关文档

- [DOM 纹理](dom-ui.md) — 设备屏幕的 CanvasTexture 方案
- [材质与光照](material-lighting.md) — 机身 `MeshStandardMaterial` 参数
- [Three.js 笔记索引](README.md)

---

**最后更新**: 2026/07/02
