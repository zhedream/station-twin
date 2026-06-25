# Three.js 材质与光照

## MeshStandardMaterial 的关键参数

### roughness (粗糙度)
- **取值范围**: 0.0 - 1.0
- **作用**: 控制表面的光滑程度和高光反射
  - `0.0`: 完全光滑，镜面反射，高光明显
  - `1.0`: 完全粗糙，漫反射，无高光
- **常见问题**: 
  - 粗糙度过低（< 0.5）会导致顶部表面在光照下过曝、泛白
  - 室内场景建议使用较高粗糙度（0.85-0.95）模拟哑光材质
- **本项目默认值**: `0.92` - 接近完全漫反射，避免顶部过曝

### metalness (金属度)
- **取值范围**: 0.0 - 1.0
- **作用**: 控制材质的金属特性
  - `0.0`: 非金属，主要反射基础色
  - `1.0`: 完全金属，主要反射环境光
- **常见问题**:
  - **高金属度（> 0.7）在没有环境贴图时会显示很暗/发黑**
  - 原因: 金属材质依赖环境反射，缺少环境贴图时无法正确显示颜色
- **解决方案**:
  - 降低金属度到 0.4-0.6
  - 提高基础色亮度
  - 或添加环境贴图 (environment map)
- **气瓶材质案例**:
  ```javascript
  // ❌ 问题: 显示为黑色
  metalness: 0.85, color: 0x8d9499
  
  // ✅ 解决: 降低金属度，提高亮度
  metalness: 0.5, color: 0xd0d5da
  ```

## 光照设置

### 光照强度平衡
- **问题**: 过强的光照导致白色表面过曝
- **原因**: 环境光 + 方向光总强度过高（如 2.6 + 2.4 = 5.0）
- **室内场景建议**:
  - `HemisphereLight`: 1.2-1.6
  - `DirectionalLight`: 1.0-1.5
  - 总强度控制在 2.5-3.0

### 方向光角度
- **影响**: 光源位置决定了表面接收的光照强度
- **公式**: 光照强度 ∝ cos(光线与表面法线夹角)
  - 顶面（水平）接收垂直光线 → 最强光照 → 容易过曝
  - 侧面（垂直）接收斜向光线 → 较弱光照
- **优化**:
  ```javascript
  // ❌ 从正上方照射，顶部过曝
  sun.position.set(5, 8, 4)
  
  // ✅ 更侧面的角度，减少顶部直射
  sun.position.set(3, 6, 5)
  ```

### 本项目光照配置
```javascript
function addLights() {
  // 环境光 - 模拟室内均匀光照
  const ambient = new THREE.HemisphereLight(0xdcefff, 0x53635a, 1.4)
  scene.add(ambient)

  // 方向光(主光源) - 降低强度，调整角度，模拟室内顶灯
  const sun = new THREE.DirectionalLight(0xffffff, 1.2)
  sun.position.set(3, 6, 5)
  sun.castShadow = true
  scene.add(sun)
}
```

## 调试材质显示问题的思路

### 1. 材质显示过暗/发黑
- 检查 `metalness` 是否过高（> 0.7）
- 检查是否有足够的光照（总强度 < 2.0）
- 提高 `color` 亮度值
- 考虑降低 `metalness` 或添加环境贴图

### 2. 表面过曝/泛白
- 提高 `roughness`（0.85+ 减少高光）
- 降低光照总强度
- 调整方向光角度（避免垂直照射）
- 检查是否使用了 `MeshBasicMaterial`（不受光照影响）

### 3. 顶部和侧面亮度差异过大
- 调整方向光位置（更侧面，减少Y轴高度）
- 提高 `roughness`（增强漫反射，减少镜面反射）
- 增加环境光比例，减少方向光比例
- 确保材质 `receiveShadow` 正确设置

## 最佳实践

### 室内场景材质建议
```javascript
// 哑光白色设备
new THREE.MeshStandardMaterial({
  color: 0xf4f7f8,
  roughness: 0.92,
  metalness: 0.05,
})

// 金属灰色设备（如气瓶）
new THREE.MeshStandardMaterial({
  color: 0xd0d5da,
  roughness: 0.4,
  metalness: 0.5,  // 适中的金属度
})
```

### 调试流程
1. 先调整光照到合理范围（总强度 2.5-3.0）
2. 从低 `metalness`（0.2-0.3）开始测试
3. 根据需要逐步提高 `roughness` 减少高光
4. 最后微调颜色亮度

## 实际案例：白色材质显示为暗灰色

### 问题描述
- 设置了白色 `0xfafafa`，但实际显示为暗灰色 `#a2a9ad`
- 墙壁、空调、排风扇都偏暗

### 原因分析
光照强度不足，白色材质无法正确反射：
```javascript
// 问题配置
HemisphereLight: 天空色 0xdcefff + 地面色 0x53635a + 强度 1.4
DirectionalLight: 强度 1.2
总强度: 2.6 (过低)
```

### 解决方案
提高光照强度，使用纯白环境光：
```javascript
// 解决配置
const ambient = new THREE.HemisphereLight(
  0xffffff,  // 天空色改为纯白
  0xffffff,  // 地面色改为纯白
  2.0        // 提高强度
)

const sun = new THREE.DirectionalLight(0xffffff, 1.8)  // 提高方向光
总强度: 3.8
```

### 关键要点
- **环境光颜色影响整体色调**: 使用纯白 `0xffffff` 避免色偏
- **地面色很重要**: `HemisphereLight` 的地面色会影响下半部分物体
- **白色材质需要更强光照**: 相比深色材质，白色需要更多光才能正确显示
- **平衡光照和粗糙度**: 提高光照后，同时保持高粗糙度（0.92）避免过曝

