# 文档中心

> 站房数字孪生系统完整文档

AGENTS 是 AI Agent 的文档，用于指导 AI Agent 如何使用和开发。

文档索引是项目的文档索引，用于导航项目的各个文档。

及时维护更新 AGENTS 和 docs/README.md 以及其他相关文档，以保证文档的准确性和完整性。

> 站房数字孪生系统完整文档

## 📚 文档导航

### 🚀 快速开始

- [README](../README.md) - 项目介绍和快速开始
- [需求文档](需求.md) - 项目需求和设备清单

### 🏗️ 架构设计

- [架构文档](architecture.md) - 详细的系统架构设计
  - 技术架构
  - 模块设计
  - 数据流
  - 性能优化

### 🤖 开发指南

- [AGENTS.md](../AGENTS.md) - AI Agent 开发指南
  - 项目结构
  - 开发指南
  - 代码规范
  - 最佳实践

### 📖 API 文档

- [API 参考](api/README.md) - 函数和类型 API
  - 类型定义
  - 设备 API
  - 场景 API
  - UI 组件 API
  - 工具函数 API

### 🔧 技术文档

- [技术推荐](推荐.md) - 技术选型和建议
- [Three.js 笔记](three/README.md) - Three.js 技术文档索引
  - [场景图与 HTML/SVG 类比](three/scene-graph.md) - 场景树、对象查找、Group、glTF/GLB
  - [DOM 纹理](three/dom-ui.md) - DOM 转纹理技术
  - [材质光照](three/material-lighting.md) - 材质和光照配置
  - [Geometry 几何体](three/geometry.md) - Box / Plane / Sphere / Cylinder 及常用扩展
  - [路径与曲线 Curve / Path](three/curve-path.md) - Shape、CatmullRomCurve3（扇叶 / 软管）及相关扩展
  - [设备铭牌与 PlaneGeometry](three/device-nameplate.md) - 铭牌实现、背面剔除、双面方案选型
  - [相机控制系统](three/camera-controls.md) - OrbitControls、键盘控制、坐标系

### 📈 项目历史

- [重构进度](refactor-progress.md) - 重构进度记录
- [重构历史](refactor-history.md) - 完整重构历史文档

### 🛠️ 开发工具

- [文档索引检查脚本](check-index.mjs) - 检查文档索引完整性

## 🗂️ 文档结构

```
docs/
├── README.md                      # 本文件 - 文档索引
├── check-index.mjs               # 文档索引检查脚本
├── 需求.md                        # 需求文档
├── 推荐.md                        # 技术推荐
├── architecture.md               # 架构文档
├── three/                        # Three.js 笔记
│   ├── README.md                 # 笔记索引
│   ├── scene-graph.md            # 场景图与 HTML/SVG 类比
│   ├── dom-ui.md                 # DOM 纹理技术
│   ├── material-lighting.md      # 材质光照
│   ├── geometry.md               # Geometry 几何体
│   ├── curve-path.md             # 路径与曲线 Curve / Path
│   ├── device-nameplate.md       # 设备铭牌与 PlaneGeometry
│   └── camera-controls.md        # 相机控制系统
├── refactor-progress.md          # 重构进度
├── refactor-history.md           # 重构历史
└── api/                          # API 文档
    └── README.md                 # API 参考
```

## 📝 文档说明

### 适用人群

| 文档            | 适用人群     | 主要内容           |
| --------------- | ------------ | ------------------ |
| README.md       | 所有人       | 项目介绍、快速开始 |
| 需求.md         | 产品、开发   | 功能需求、设备清单 |
| architecture.md | 架构师、开发 | 系统架构、模块设计 |
| AGENTS.md       | AI Agent     | 项目结构、开发指南 |
| api/            | 开发人员     | 函数 API、类型定义 |
| three/          | 开发人员     | Three.js 技术细节  |

### 文档优先级

**必读文档** (⭐⭐⭐):

- README.md
- AGENTS.md (AI 开发者)
- architecture.md (架构师)

**推荐阅读** (⭐⭐):

- api/README.md
- 需求.md
- 推荐.md

**参考文档** (⭐):

- three/
- refactor-progress.md

## 🔄 文档更新

### 最近更新

- **2026/06/24**: 完成重构,更新所有文档
- **2026/06/24**: 创建 AGENTS.md 和 architecture.md
- **2026/06/24**: 创建 API 文档
- **2026/06/25**: Three.js 文档迁入 `docs/three/` 目录
- **2026/06/25**: 新增场景图与 HTML/SVG 类比文档
- **2026/06/23**: 更新 Three.js 技术文档
- **2026/07/11**: 新增 Geometry 几何体笔记（Box / Plane / Sphere / Cylinder）
- **2026/07/02**: 新增设备铭牌与 PlaneGeometry 文档

### 待办事项

- [ ] 添加更多代码示例
- [ ] 创建视频教程
- [ ] 添加常见问题 FAQ
- [ ] 创建故障排查指南

## 💡 使用建议

### 新手入门路径

1. 阅读 [README.md](../README.md) 了解项目
2. 查看 [需求.md](需求.md) 了解功能
3. 运行项目,熟悉界面和交互
4. 阅读 [AGENTS.md](../AGENTS.md) 了解代码结构
5. 参考 [API 文档](api/README.md) 开始开发

### AI Agent 使用路径

1. **必读**: [AGENTS.md](../AGENTS.md)
2. **参考**: [architecture.md](architecture.md)
3. **查询**: [API 文档](api/README.md)
4. **实践**: 根据开发指南添加功能

### 架构师/技术 Leader 路径

1. 阅读 [architecture.md](architecture.md) 了解架构
2. 查看 [重构历史](refactor-history.md) 了解重构过程
3. 审阅代码结构和模块划分
4. 评估技术选型和优化空间

## 🤝 贡献文档

### 文档规范

- 使用 Markdown 格式
- 保持简洁清晰
- 提供代码示例
- 添加必要的图表

### 提交流程

1. 编写/修改文档
2. 检查格式和拼写
3. 提交 PR 并说明修改内容
4. 等待审核

## 📮 反馈

如果你发现文档有任何问题或建议,欢迎:

- 提交 Issue
- 发起 Pull Request
- 联系项目维护者

---

**最后更新**: 2026/07/11  
**文档版本**: 1.0.2
