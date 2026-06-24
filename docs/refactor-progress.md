# App.vue 重构说明

## 重构目标

将 App.vue (2105行) 拆分为多个模块，提高代码可维护性和可复用性。

## 已完成的模块

### 1. 类型定义 (`src/types/`)
- **device.ts** - 设备相关类型定义
  - `DeviceInfo`, `DeviceId`, `DeviceInfoMap`
  - `GasAnalyzerScreenLayout`, `GasAnalyzerScreenData`

### 2. 材质系统 (`src/materials/`)
- **index.ts** - 材质工厂函数
  - `createMaterial()` - 创建标准材质
  - `createBox()` - 创建立方体

### 3. UI 组件 (`src/ui/`)
- **panel-factory.ts** - 面板工厂
  - `createFlatPanel()` - 创建平面面板
  - `createPanelWithBorder()` - 创建带描边的面板
- **nameplate.ts** - 设备铭牌
  - `createDeviceNameplate()` - 创建铭牌（背景+文字）
  - `createDeviceNameplateLabel()` - 创建铭牌标签
- **screen-renderer.ts** - 屏幕渲染器（占位）
  - `initScreenRenderer()` - 初始化渲染器
  - 复杂的屏幕渲染逻辑暂时保留在 App.vue

### 4. 场景管理 (`src/scene/`)
- **lights.ts** - 光照配置
  - `addLights()` - 添加场景光照
- **camera.ts** - 相机控制
  - `saveCurrentCameraView()` - 保存相机视图
  - `applyCameraView()` - 应用相机视图
  - `defaultCameraViews` - 默认相机预设

### 5. 工具函数 (`src/utils/`)
- **texture.ts** - 纹理处理
  - `getTextureDevicePixelRatio()` - 获取设备像素比
  - `getGasAnalyzerTextureMetrics()` - 获取纹理尺寸
  - `getGasAnalyzerScreenTypography()` - 获取排版参数
  - `createCanvasWithDpr()` - 创建Canvas
- **layout.ts** - 布局计算
  - `getAnalyzerBodyLayoutMetrics()` - 获取分析仪布局
  - `getStackedSectionCenters()` - 计算堆叠区域中心点
  - `deviceNameplateLayout` - 铭牌布局参数
  - `analyzerBodyLayout` - 分析仪布局参数

### 6. 设备模型 (`src/devices/`)
- **air-conditioner.ts** - 空调模型
- **exhaust-fan.ts** - 排风扇模型
- **gas-cylinders.ts** - 标气瓶模型
- **device-screen.ts** - 设备屏幕（标气泄露屏/温湿度计屏）
- **index.ts** - 设备导出索引

## 暂未完成（保留在 App.vue）

### 复杂设备
- `createQualityControlUnit()` - 质控单元
- `createParticleAnalyzer()` - 颗粒物分析仪
- `createGasAnalyzer()` - 气体分析仪
- `createOtherAnalyzer()` - 其他分析仪

### 屏幕渲染系统
- `createGasAnalyzerScreenDom()` - 创建屏幕DOM
- `rasterizeDomToCanvas()` - DOM栅格化
- `renderGasAnalyzerScreenToCanvas()` - Canvas渲染
- `createGasAnalyzerScreenTexture()` - 创建屏幕纹理
- `createGasAnalyzerScreenPanel()` - 创建屏幕面板

### 场景构建
- `buildOutsideScene()` - 构建外部场景
- `buildInsideScene()` - 构建内部场景

**原因**：这些模块依赖复杂的屏幕渲染系统，需要完整的DOM栅格化流程。为了降低风险，采用渐进式重构策略。

## 下一步计划

1. **修改 App.vue** - 引入已抽取的模块，验证可用性
2. **测试验证** - 确保页面功能正常
3. **继续抽取** - 逐步完成屏幕渲染和复杂设备的抽取
4. **优化导入** - 统一导入路径，简化引用

## 预期效果

- **App.vue**: 2105行 → ~1500行 (第一阶段)
- **最终目标**: ~500行 (只保留核心逻辑和交互)
- **单个模块**: 50-200行
- **便于维护**: 修改某功能只需找到对应模块文件

## 文件结构

```
src/
├── App.vue (主入口，将引用下列模块)
├── types/
│   └── device.ts
├── materials/
│   └── index.ts
├── ui/
│   ├── panel-factory.ts
│   ├── nameplate.ts
│   └── screen-renderer.ts
├── scene/
│   ├── lights.ts
│   └── camera.ts
├── utils/
│   ├── texture.ts
│   └── layout.ts
└── devices/
    ├── index.ts
    ├── air-conditioner.ts
    ├── exhaust-fan.ts
    ├── gas-cylinders.ts
    └── device-screen.ts
```
