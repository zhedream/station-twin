# three 笔记

[Three.js 中展示 DOM UI 的方案](three-dom.md)

[Three.js 材质与光照](three-material-lighting.md)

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
- 设备铭牌
- 需要明确边界的平面元素

