# Three.js 笔记

> Three.js 相关技术文档索引

## 文档

- [场景图与 HTML/SVG 类比](scene-graph.md) — 场景树、对象查找、Group、glTF/GLB
- [DOM 纹理](dom-ui.md) — DOM 转 CanvasTexture 贴到 Mesh
- [材质与光照](material-lighting.md) — MeshStandardMaterial、光照配置
- [Geometry 几何体](geometry.md) — Box / Plane / Sphere / Cylinder 及常用扩展
- [路径与曲线 Curve / Path](curve-path.md) — Shape、CatmullRomCurve3（扇叶 / 软管）及相关扩展
- [设备铭牌与 PlaneGeometry](device-nameplate.md) — 单面渲染、背面剔除、双面方案选型、定位实践
- [相机控制系统](camera-controls.md) — OrbitControls、键盘控制、平滑移动、坐标系

## 实践技巧

### UI 层次感增强

**问题**: 平面元素（抽屉门、屏幕、铭牌）缺乏层次感和边界

**解决方案**: 添加描边
- 在主面板周围添加细边框（0.006 宽度）
- 使用深灰色 `#8a9199` 作为描边颜色
- 边框 Z 轴偏移 `0.0001` 避免 Z-fighting

**实现**:
```javascript
// 创建带描边的面板
function createPanelWithBorder(name, size, position, color, borderColor = 0x8a9199, borderWidth = 0.006) {
  const group = new THREE.Group()
  // 主面板
  const panel = new THREE.Mesh(new THREE.PlaneGeometry(...size), new THREE.MeshBasicMaterial({ color }))
  group.add(panel)
  
  // 四条边框
  const [width, height] = size
  const borderMaterial = new THREE.MeshBasicMaterial({ color: borderColor })
  // ... 创建上下左右四条边框
  // 边框 position.z = 0.0001 (稍微向前)
  
  group.position.set(...position)
  return group
}
```

**适用场景**:
- 设备抽屉门
- 显示屏幕
- 设备铭牌（原理与双面方案见 [设备铭牌与 PlaneGeometry](device-nameplate.md)）
- 需要明确边界的平面元素

