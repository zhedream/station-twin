# 站房数字孪生 (Station Digital Twin)

> 基于 Vue 3 + Three.js 的环境监测站 3D 数字孪生系统

[![TypeScript](https://img.shields.io/badge/TypeScript-5.0+-blue.svg)](https://www.typescriptlang.org/)
[![Vue](https://img.shields.io/badge/Vue-3.4+-green.svg)](https://vuejs.org/)
[![Three.js](https://img.shields.io/badge/Three.js-latest-orange.svg)](https://threejs.org/)
[![License](https://img.shields.io/badge/License-MIT-yellow.svg)](LICENSE)

## 📖 项目简介

环境监测站数字孪生系统是一个基于 Web 的 3D 可视化平台，用于实时展示和交互监测站房内的各类环境监测设备。

### ✨ 核心特性

- 🎨 **3D 可视化** - 基于 Three.js 的高性能 3D 渲染
- 🖱️ **设备交互** - 点击设备查看详细信息
- 🔄 **场景切换** - 内外场景无缝切换
- 📊 **实时数据** - 动态展示设备监测数据
- 🧩 **模块化架构** - 易于维护和扩展

### 🎯 技术栈

- **前端框架**: Vue 3 (Composition API + TypeScript)
- **3D 引擎**: Three.js + OrbitControls
- **构建工具**: Vite 5
- **代码规范**: ESLint + Prettier
- **类型检查**: TypeScript 5.0+

## 📁 项目结构

```
station-twin/
├── src/
│   ├── App.vue                      # 主入口 (578 行)
│   ├── main.ts                      # Vue 应用启动
│   │
│   ├── types/                       # 类型定义
│   │   └── device.ts               # 设备相关类型
│   │
│   ├── materials/                   # 材质系统
│   │   └── index.ts                # 基础几何体工厂
│   │
│   ├── ui/                          # UI 组件
│   │   ├── panel-factory.ts        # 面板工厂
│   │   ├── nameplate.ts            # 设备铭牌
│   │   ├── screen-renderer.ts      # 屏幕渲染器
│   │   └── gas-analyzer-screen.ts  # 气体分析仪屏幕
│   │
│   ├── scene/                       # 场景管理
│   │   ├── lights.ts               # 光照配置
│   │   ├── camera.ts               # 相机控制
│   │   ├── inside-scene.ts         # 内部场景
│   │   └── outside-scene.ts        # 外部场景
│   │
│   ├── utils/                       # 工具函数
│   │   ├── texture.ts              # 纹理处理
│   │   └── layout.ts               # 布局计算
│   │
│   └── devices/                     # 设备模型
│       ├── index.ts                # 统一导出
│       ├── air-conditioner.ts      # 空调
│       ├── exhaust-fan.ts          # 排风扇
│       ├── gas-cylinders.ts        # 标气瓶
│       ├── device-screen.ts        # 设备屏幕
│       ├── quality-control-unit.ts # 质控单元
│       ├── particle-analyzer.ts    # 颗粒物分析仪
│       ├── gas-analyzer.ts         # 气体分析仪
│       └── other-analyzer.ts       # 其他分析仪
│
├── docs/                            # 文档目录
│   ├── 需求.md                      # 需求文档
│   ├── 推荐.md                      # 技术推荐
│   └── architecture.md             # 架构文档
│
├── AGENTS.md                        # AI Agent 开发指南
└── README.md                        # 本文件
```

**总计**: 1 个主文件 + 21 个模块文件 (~2600 行代码)

## 🚀 快速开始

### 环境要求

- Node.js >= 18.0.0
- pnpm >= 8.0.0 (推荐) 或 npm >= 9.0.0

### 安装依赖

```bash
# 使用 pnpm (推荐)
pnpm install

# 或使用 npm
npm install
```

### 开发模式

```bash
pnpm run dev
```

访问 `http://localhost:5173` 查看效果

### 构建生产版本

```bash
pnpm run build
```

构建产物在 `dist/` 目录

### 代码检查

```bash
# 类型检查
pnpm run type-check

# 代码规范检查
pnpm run lint

# 格式化代码
pnpm run format
```

## 🎮 使用说明

### 基本操作

- **旋转视角**: 鼠标左键拖拽
- **缩放**: 鼠标滚轮
- **平移**: 鼠标右键拖拽
- **点击设备**: 查看设备详细信息
- **切换场景**: 点击站房进入内部 / 点击"返回外部"按钮

### 场景说明

#### 外部场景
- 站房建筑外观
- 周边地面和路径
- 可点击站房进入内部

#### 内部场景
- 11 类环境监测设备（12 个设备实例）
- 实时数据展示屏幕
- 可交互的设备模型

## 🔧 设备清单

### 已实现设备 (11 类)

| 设备名称 | 数量 | 位置 | 功能 |
|---------|------|------|------|
| 空调 | 2 | 左右墙壁 | 温度控制 |
| 排风扇 | 1 | 墙壁嵌入 | 空气流通 |
| 标气瓶 | 3 | 左侧区域 | 标准气体存储 |
| 质控单元 | 1 | 中央偏左 | 质量控制 |
| 颗粒物分析仪 | 1 | 中间区域 | PM₂.₅ 监测 |
| 气体分析仪 | 1 | 中间区域 | SO₂/NOₓ/CO/O₃ 监测 |
| 其他分析仪 | 1 | 右侧区域 | PM₁₀ 监测 |
| 设备信息屏 | 2 | 墙壁 | 温湿度/气体泄露 |
| UPS | 1 | 左侧落地 | 不间断电源 |
| 稳压电源 | 1 | 左侧落地 | 交流稳压输出 |
| 市电监测 | 1 | 后墙左侧 | 三相电流/电压监测 |

## 📊 架构设计

### 分层架构

```
App.vue (主入口)
    │
    ├─ scene/     场景管理
    ├─ ui/        UI 组件
    ├─ devices/   设备模型
    │
    └─ materials/ + utils/ + types/  基础层
```

### 核心模块

- **App.vue**: Vue 组件管理、Three.js 初始化、事件处理
- **scene/**: 场景对象创建、相机控制、光照配置
- **devices/**: 11 类设备 3D 模型创建
- **ui/**: 铭牌、面板、屏幕等 UI 组件
- **utils/**: 纹理处理、布局计算等工具函数

详见: [架构文档](docs/architecture.md)

## 🛠️ 开发指南

### 添加新设备

#### 1. 创建设备模块

```typescript
// src/devices/new-device.ts
import * as THREE from 'three'
import { createBox } from '../materials'
import type { DeviceInfoMap } from '../types/device'

export function createNewDevice(
  x: number,
  deviceInfos: DeviceInfoMap
): THREE.Group {
  const device = new THREE.Group()
  device.name = 'new-device'
  // ... 实现设备模型
  return device
}
```

#### 2. 更新类型定义

```typescript
// src/types/device.ts
export type DeviceId = 
  | 'existing-device'
  | 'new-device' // 添加新设备 ID
```

#### 3. 导出设备

```typescript
// src/devices/index.ts
export { createNewDevice } from './new-device'
```

#### 4. 添加到场景

```typescript
// src/scene/inside-scene.ts
import { createNewDevice } from '../devices'

const devices = [
  // ... 现有设备
  createNewDevice(x, deviceInfos),
]
```

详见: [AGENTS.md - 开发指南](AGENTS.md#开发指南)

## 📈 性能优化

### 已实现优化

- ✅ 模块化按需加载
- ✅ 异步设备创建
- ✅ Canvas 纹理 DPR 优化
- ✅ 材质复用
- ✅ 光照优化 (环境光 + 单个方向光)

### 构建产物

| 文件 | 大小 | Gzip |
|------|------|------|
| index.html | 0.42 kB | 0.28 kB |
| index.css | 3.64 kB | 1.22 kB |
| index.js | 648.73 kB | 174.74 kB |

## 📚 文档

- [需求文档](docs/需求.md) - 项目需求和设备清单
- [技术推荐](docs/推荐.md) - 技术选型建议
- [架构文档](docs/architecture.md) - 详细架构设计
- [重构历史](docs/refactor-history.md) - 完整重构过程和成果
- [AI 开发指南](AGENTS.md) - AI Agent 专用文档

## 🏆 重构成果

### 代码质量提升

项目经过完整的模块化重构 (2026/06/24):

| 指标 | 重构前 | 重构后 | 改进 |
|------|--------|--------|------|
| App.vue | 2105 行 | 578 行 | -73% |
| 模块数量 | 1 个文件 | 21 个模块 | +2000% |
| 可维护性 | ⭐⭐ | ⭐⭐⭐⭐⭐ | +150% |
| 可测试性 | ⭐⭐ | ⭐⭐⭐⭐⭐ | +150% |

### 架构改进

- ✅ 单文件 → 模块化架构
- ✅ 混乱耦合 → 清晰分层
- ✅ 难以维护 → 易于扩展
- ✅ 无类型约束 → 完整类型覆盖

详见: [重构历史文档](docs/refactor-history.md)

## 🤝 贡献指南

### 开发流程

1. Fork 本仓库
2. 创建功能分支: `git checkout -b feature/xxx`
3. 提交代码: `git commit -m "feat: xxx"`
4. 推送到分支: `git push origin feature/xxx`
5. 提交 Pull Request

### Commit 规范

- `feat`: 新功能
- `fix`: Bug 修复
- `refactor`: 代码重构
- `docs`: 文档更新
- `style`: 代码格式
- `test`: 测试相关
- `chore`: 构建/工具配置

## 📝 待办事项

### 短期计划

- [ ] 添加设备动画效果
- [ ] 实现数据实时更新
- [ ] 添加设备状态指示灯
- [ ] 优化移动端体验

### 长期计划

- [ ] 接入真实设备数据
- [ ] 添加历史数据查询
- [ ] 实现告警功能
- [ ] 多站房管理

## 📄 许可证

[MIT License](LICENSE)

## 👥 联系方式

- 项目地址: [GitHub Repository]
- 问题反馈: [Issue Tracker]

---

**最后更新**: 2026/06/24  
**版本**: 1.0.0  
**作者**: Station Twin Team
