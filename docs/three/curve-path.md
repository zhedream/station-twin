# 路径与曲线（Curve / Path）

> Shape、CatmullRomCurve3 等属于**路径层**：用数学描述轮廓或轨迹。  
> 它们**不是** Geometry、**不是** Mesh、**不是** Material。

```text
Curve / Path  →  Geometry  →  + Material  →  Mesh
  描述线/轮廓       变成面/体          上色         放进场景
```

本项目里两条典型流水线：

| 路径 | 下游 Geometry | 用途 |
|------|---------------|------|
| `Shape` | `ExtrudeGeometry` / `ShapeGeometry` | 风扇叶片、风扇外圈、摄像头面板 |
| `CatmullRomCurve3` | `TubeGeometry` | 采样总管软管 |

---

## 统一概念：Curve / Path

在 Three.js 里可粗记为：

> **路径层（Curve / Path）**：负责描述「线 / 轮廓长什么样」，还不是可渲染物体。

简化家谱：

```text
Curve（抽象：能 getPoint(t)）
├── CatmullRomCurve3      ← 本项目已用（软管）
└── CurvePath
    └── Path（moveTo / lineTo / quadraticCurveTo …）
        └── Shape         ← 本项目已用（扇叶、外圈、面板）
```

两者很像（都是「先有一条线，再拿去造东西」），但分工不同：

| | `Shape` | `CatmullRomCurve3` |
|--|---------|--------------------|
| 空间 | **2D**（只有 x, y） | **3D**（x, y, z） |
| 直觉 | 饼干模具剪影 / 截面轮廓 | 晾衣绳走向 / 中心线 |
| 控制点语义 | `quadraticCurveTo` 等：曲线常**不经过**控制点 | 曲线**穿过**每个控制点 |
| 常见下游 | `ShapeGeometry`、`ExtrudeGeometry` | `TubeGeometry`、路径动画 |

---

## 重点：Shape（本项目已用）

### 是什么

`Shape` 是**平面路径**描述，类似 Canvas / SVG 的 path：

```ts
const shape = new THREE.Shape()
shape.moveTo(x, y)
shape.lineTo(x, y)
shape.quadraticCurveTo(cpx, cpy, x, y) // 二次贝塞尔：控制点 + 终点
shape.absarc(cx, cy, r, startAngle, endAngle, clockwise)
```

- Shape **永远在一张 2D 纸上**（没有 z）
- 要填面或挤出时，路径通常需要**闭合**
- Shape 本身不可渲染；必须再交给 Geometry

### 下游怎么变成立体

| 下游 | 结果 | 本项目例子 |
|------|------|------------|
| `ShapeGeometry` | 扁平薄片，无厚度 | `exhaust-fan.ts` 扇叶 |
| `ExtrudeGeometry` | 沿 Z **直线**挤出厚度 | 小风扇叶片/外圈、摄像头前面板 |

**重要**：`ExtrudeGeometry` 给出的是「有厚度的剪影」，截面沿挤出方向不变。  
扇叶轮廓可以弯（2D 弯边），但**不是**螺旋桨那种 3D 扭转迎角。

### 本项目用法

**1. 泪滴扇叶（采样总管小风扇）** — `sampling-manifold.ts`

```ts
const bladeShape = new THREE.Shape()
bladeShape.moveTo(0.004, 0)
bladeShape.quadraticCurveTo(0.012, 0.01, 0.024, 0.008)
// ... 多段二次曲线围成泪滴
const bladeGeom = new THREE.ExtrudeGeometry(bladeShape, {
  depth: 0.0025,
  bevelEnabled: false,
  curveSegments: 16,
})
```

效果：俯视是弯边泪滴；侧面几乎是薄平板。

**2. 圆环外圈（挖孔）** — 同文件

```ts
const ringShape = new THREE.Shape()
ringShape.absarc(0, 0, ringOuterR, 0, Math.PI * 2, false)
const ringHole = new THREE.Path()
ringHole.absarc(0, 0, ringInnerR, 0, Math.PI * 2, true)
ringShape.holes.push(ringHole) // Shape.holes：挖空内圈
new THREE.ExtrudeGeometry(ringShape, { depth: ringDepth, bevelEnabled: false })
```

**3. 异形前面板** — `security-camera.ts`  
`Shape` + `quadraticCurveTo` + `ExtrudeGeometry`（带 bevel）做摄像头面板轮廓。

**4. 平面扇叶** — `exhaust-fan.ts`  
`Shape` + `ShapeGeometry`（无厚度薄片）。

### `quadraticCurveTo` 速记

```ts
shape.quadraticCurveTo(cpx, cpy, x, y)
//                      控制点     终点
```

- 起点 = 当前笔位置
- 控制点 = 把线「拉弯」的磁铁（线一般**不经过**它）
- 终点 = 落点  
二次贝塞尔只有 1 个控制点，弯得比较钝、好调，够用画扇叶/圆角。

---

## 重点：CatmullRomCurve3（本项目已用）

### 是什么

一条 **3D 空间平滑曲线**，保证**穿过**你给的每个控制点。

```ts
const curve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(x0, y0, z0),
  new THREE.Vector3(x1, y1, z1),
  // ...
])
```

适合：软管、走线、以后若要做「物体沿路径移动」也可复用同一条 curve。

### 下游：TubeGeometry

```ts
new THREE.TubeGeometry(
  curve,   // 路径
  20,      // 路径分段（越大越圆滑，面数越多）
  0.012,   // 管子半径
  10,      // 圆周分段
)
```

### 本项目用法：采样总管软管

`sampling-manifold.ts` → `createHose()`：

```ts
const curve = new THREE.CatmullRomCurve3([
  new THREE.Vector3(0, 1.15, 0),              // 立柱侧
  new THREE.Vector3(midX + 0.04, 1.2, ...),   // 中间鼓一下
  new THREE.Vector3(midX - 0.03, 1.08, ...),
  new THREE.Vector3(wallX, 1.15, wallZ),      // 墙面板侧
])
new THREE.Mesh(
  new THREE.TubeGeometry(curve, 20, 0.012, 10),
  new THREE.MeshStandardMaterial({ color: 0x3a3e46, roughness: 0.7 }),
)
```

调形状：主要改中间控制点的坐标，软管就会鼓、绕、垂，不必手拼多段弯管。

---

## 选型口诀（学以致用）

```text
自定义平面外形（扇叶、异形面板） → Shape + quadraticCurveTo / absarc
需要一点厚度                     → 再加 ExtrudeGeometry
弯管 / 软管 / 走线               → CatmullRomCurve3 + TubeGeometry
标准柱/盒/球                     → 继续用 Cylinder / Box / Sphere
真·3D 扭曲螺旋桨叶片             → 不靠 Shape；自定义网格或 glTF（本项目暂未做）
```

---

## 扩展：相关 API（有个印象即可）

未在本项目深入使用，知道「还有这些亲戚」即可。

### 同属路径层

| API | 一句话 |
|-----|--------|
| `Path` | Shape 的父类；2D 路径 API 相同，语义上不一定当「填充轮廓」 |
| `CurvePath` | 多段 Curve 串成一条路径 |
| `QuadraticBezierCurve` / `CubicBezierCurve3` | 单独的一段贝塞尔曲线对象（Shape 内部也会用到类似概念） |
| `LineCurve3` | 两点之间的直线段 |
| `curve.getPoint(t)` | `t ∈ [0,1]`，取路径上一点；常用于动画沿路径移动 |
| `curve.getPoints(n)` | 采样成折线点列 |

### 常见下游 Geometry（在 geometry.md 也有）

| Geometry | 和路径的关系 |
|----------|--------------|
| `ShapeGeometry` | Shape → 无厚度面片 |
| `ExtrudeGeometry` | Shape → 直线挤出；也可配置沿路径挤出（进阶，本项目未用） |
| `TubeGeometry` | Curve3 → 圆管 |
| `LatheGeometry` | 2D 轮廓绕 Y 旋转成型（易法线问题，慎用） |

### 和 Geometry 层的边界

- 路径层：描述「线」
- Geometry 层：已经是「顶点 + 三角形」
- 详见：[Geometry 几何体](geometry.md)

---

## 相关文档

- [Geometry 几何体](geometry.md) — Box / Plane / Sphere / Cylinder，以及 Tube / Extrude / ShapeGeometry
- [材质与光照](material-lighting.md) — 路径变成 Mesh 之后怎么着色

**最后更新**: 2026/07/11
