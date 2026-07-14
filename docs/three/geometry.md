# Three.js Geometry 几何体笔记

> Geometry = 形状（顶点与三角形）。Material = 外观。二者组合成 Mesh 才能被渲染。

```ts
const mesh = new THREE.Mesh(
  new THREE.BoxGeometry(1, 1, 1),           // 几何：形状
  new THREE.MeshStandardMaterial({ color }), // 材质：外观
)
scene.add(mesh)
```

本项目设备建模主要靠几种内置几何拼装，**不必一上来就上 glTF**。

---

## 核心公式

| 概念 | 作用 | 类比 |
|------|------|------|
| `Geometry` | 定义形状（点、面） | SVG 的 `d` / 路径轮廓 |
| `Material` | 定义颜色、粗糙度、是否受光 | CSS 的 fill / 材质 |
| `Mesh` | Geometry + Material → 可渲染物体 | 带样式的 DOM 元素 |
| `Group` | 把多个 Mesh 编组变换 | SVG `<g>` |

**重要**：GPU 画的都是**三角形表面**，没有真正「灌满铅」的实心体积。所谓「实心球 / 空心壳」差别在于网格是否**闭合、法线是否朝外**，不在于内部是否填满物质。

---

## 本项目已重点使用的四种

### 1. BoxGeometry — 立方体 / 长方体

**直觉**：方盒子。

```ts
new THREE.BoxGeometry(width, height, depth)
// 例：墙体、机柜、铭牌底板
new THREE.BoxGeometry(1.6, 0.42, 0.34)
```

| 特性 | 说明 |
|------|------|
| 参数 | 宽、高、深（沿 X/Y/Z） |
| 默认中心 | 几何中心在原点 |
| 适合 | 有棱角的块状物体 |

**本项目用途**
- 墙体、地板上的设备机身（`createBox` → `BoxGeometry`）
- 空调外壳、抽屉门、边框条
- 声光报警笼状竖肋、烟感指针等小零件

---

### 2. PlaneGeometry — 平面

**直觉**：没有厚度的薄片（只有一个面）。

```ts
new THREE.PlaneGeometry(width, height)
// 例：地面、铭牌、屏幕贴图平面
new THREE.PlaneGeometry(7.4, 3.4)
```

| 特性 | 说明 |
|------|------|
| 默认朝向 | 面朝 +Z（需旋转才当地面/墙面） |
| 单面 | 默认只渲染正面，背面可能看不见 |
| 适合 | 地面、墙贴、屏幕、标签 |

**本项目用途**
- 室内地板、室外地面与小路
- 设备铭牌、分析仪屏幕、面板描边
- 详见：[设备铭牌与 PlaneGeometry](device-nameplate.md)

**地面常见写法**：
```ts
floor.rotation.x = -Math.PI / 2  // 把朝 +Z 的面翻成朝上（+Y）
```

---

### 3. SphereGeometry — 球体

**直觉**：圆球（经纬线网格）。

```ts
new THREE.SphereGeometry(radius, widthSegments, heightSegments)
// 例：摄像头外壳
new THREE.SphereGeometry(0.072, 40, 28)
```

| 参数 | 含义 |
|------|------|
| `radius` | 半径 |
| `widthSegments` | 经线分段（水平一圈切几份） |
| `heightSegments` | 纬线分段（竖直切几份） |

| 特性 | 说明 |
|------|------|
| 闭合 | 默认是闭合球面，法线朝外，遮挡稳定 |
| 可变形 | `mesh.scale.set(1, 0.55, 1)` 可压成扁圆 |
| 适合 | 圆壳、罐体、灯珠、指示点 |

**本项目用途**
- 安防摄像头主体外壳
- 烟感扁圆罐体（球 + scale 压扁）
- OrbitControls 的 target 辅助红球（`App.vue`）

**注意（穿膜相关）**  
闭合 `SphereGeometry` 一般不会「正面透明看到里面」。若出现透视穿模，优先查：法线是否朝内、材质是否 `transparent`、是否用了开口的 `LatheGeometry` 薄壳。详见实践中摄像头外壳排错经验。

---

### 4. CylinderGeometry — 圆柱 / 圆台

**直觉**：柱子、管子、圆饼；上下半径不同时是圆台。

```ts
new THREE.CylinderGeometry(
  radiusTop,      // 上底半径
  radiusBottom,   // 下底半径
  height,         // 高度（默认沿 Y 轴）
  radialSegments, // 圆周分段
)
// 圆柱：上下半径相同
new THREE.CylinderGeometry(0.03, 0.03, 0.05, 24)
// 圆台：上小下大
new THREE.CylinderGeometry(0.02, 0.04, 0.05, 24)
```

| 特性 | 说明 |
|------|------|
| 默认轴向 | 沿 Y 竖立；横放需 `rotation.z = Math.PI / 2` 等 |
| 很扁时 | 像圆盘 / 垫片 / 底座 |
| 适合 | 管道、瓶身、镜筒、轴、短颈、安装座 |

**本项目用途**
- 标气瓶瓶身与瓶颈
- 摄像头底座、颈柱、镜头镜筒
- 声光报警圆柱壳体
- 排风扇中心毂、空调状态灯（扁圆柱）

---

## 四种对照

| Geometry | 形状 | 典型用途（本项目） |
|----------|------|-------------------|
| `BoxGeometry` | 方块 | 墙、机柜、边框、小零件 |
| `PlaneGeometry` | 薄片 | 地面、铭牌、屏幕 |
| `SphereGeometry` | 圆球 | 摄像头壳、烟感、辅助球 |
| `CylinderGeometry` | 柱/台/饼 | 气瓶、管、底座、镜筒 |

站房设备 MVP：**盒子 + 柱子 + 球 + 平面** 就能拼出大部分外观。

---

## 扩展：其他常见 Geometry（建立印象即可）

本项目里也出现过，或 Three.js 里很常用，先混个脸熟：

| Geometry | 一句话 | 本项目 / 常见用途 |
|----------|--------|-------------------|
| `CircleGeometry` | 实心圆片（单面） | 镜头面、灯罩发光面、表盘 |
| `RingGeometry` | 圆环片（甜甜圈截面） | 排风扇格栅环、表盘色带 |
| `TorusGeometry` | 立体圆环（甜甜圈） | 连接环、灯圈、装饰环 |
| `ConeGeometry` | 圆锥 | 照明光锥示意（半透明） |
| `ShapeGeometry` | 任意 2D 路径挤成面 | 排风扇扇叶（`Shape` 轮廓） |
| `LatheGeometry` | 轮廓绕 Y 轴旋转成型 | 花瓶/鼓形壳；**开口轮廓易法线反、看起来穿膜**，慎用 |
| `TubeGeometry` | 沿路径的圆管 | 采样总管软管（`CatmullRomCurve3` + Tube） |
| `ExtrudeGeometry` | 2D 形状拉伸成 3D | 小风扇叶片/外圈、摄像头面板 |
| `BufferGeometry` | 底层通用几何 | 自定义顶点；或合并优化 |

`Shape`、`CatmullRomCurve3` 本身不是 Geometry，属于**路径层**。详见：[路径与曲线 Curve / Path](curve-path.md)。

选型口诀：

```text
方的 → Box
平的 → Plane
圆球 → Sphere
柱/管/饼 → Cylinder
圆片 → Circle
环 → Ring / Torus
复杂轮廓 → Shape / Extrude / 直接上 glTF
弯管软管 → CatmullRomCurve3 + TubeGeometry
```

---

## 与材质、光照的关系

- 几何只负责「长什么样的轮廓」
- 看起来亮不亮、反不反光，看 [材质与光照](material-lighting.md)
- 铭牌单面看不见，看 [设备铭牌与 PlaneGeometry](device-nameplate.md)

---

## 相关文档

- [路径与曲线 Curve / Path](curve-path.md) — Shape、CatmullRomCurve3（扇叶 / 软管）
- [场景图与 HTML/SVG 类比](scene-graph.md)
- [材质与光照](material-lighting.md)
- [设备铭牌与 PlaneGeometry](device-nameplate.md)

**最后更新**: 2026/07/11
