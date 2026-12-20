# ChemViz · 化学立体课堂

[![version](https://img.shields.io/badge/version-v1.0.0-blue.svg)](https://github.com/ytl1202/chemviz/releases)
[![offline](https://img.shields.io/badge/运行-单文件离线-green.svg)](index.html)
[![textbook](https://img.shields.io/badge/教材-人教版%202019%20五册-orange.svg)](#功能亮点)
[![sections](https://img.shields.io/badge/目录-60%20节-purple.svg)](#功能亮点)
[![three.js](https://img.shields.io/badge/渲染-three.js%20r157-teal.svg)](src/vendor/THREE-LICENSE.txt)

面向高中化学课堂的交互式知识可视化应用。它把教材里的分子结构、晶胞、原子轨道、反应能量变化与电化学过程，做成可以旋转、剖切、测量和提问的三维 / 二维画面。

**`index.html` 是唯一交付物**：样式、three.js 和全部应用代码都已内联，双击即可在浏览器打开。无需安装、无需联网、不发起任何外部请求。

---

## 目录

- [功能亮点](#功能亮点)
- [快速开始](#快速开始)
- [操作指南](#操作指南)
- [模块与渲染器](#模块与渲染器)
- [目录结构](#目录结构)
- [从源码重建](#从源码重建)
- [自检与验收](#自检与验收)
- [常见问题](#常见问题)
- [说明与许可](#说明与许可)

---

## 功能亮点

### 按教材目录组织

覆盖人教版 2019 必修第一册、必修第二册、选择性必修第一至第三册，共 **60 节**。左侧目录按「册 → 章 → 节」展开，点击即进入对应可视化模块。

### 七个可复用渲染器

内容差异全部来自配置对象，渲染器不为单个知识点写专用逻辑。新增一节通常只需追加一个配置对象。

| 渲染器 | 可视化内容 | 关键交互 |
| --- | --- | --- |
| `R1` 分子 | 球棍 / 空间填充 / 骨架，σ/π 键分色，杂化轨道，孤对电子 | 键角**拖拽量角**（实时 `arccos`）、电子转移动画 |
| `R2` 晶胞 | 简单立方 / 体心 / 面心 / 离子晶体等 6 种晶型 | 晶胞 ↔ 超胞、点击原子看配位数与间距、对角线摊平展开尺、剖切与实心截面 |
| `R3` 轨道 | 电子云点云（真实 `|ψ|²` 采样）、等值面、相位双色 | 能级图逐级填充动画、元素周期律趋势图 |
| `R4` 能量 | 速率—时间、浓度—时间曲线 | RK4 实时积分，升温 / 加压 / 催化剂后平衡移动箭头 |
| `R5` 电化学 | 原电池、盐桥、离子迁移 | 电子流与电极反应式联动高亮，单液 ↔ 双液切换 |
| `R6` 数据层 | 通用二维图表、分类树 | 丁达尔效应二维示意、悬停说明 |
| `R8` 长链反应 | 加聚 / 共聚 / 缩聚 / 开环聚合 / 逐步加成，6 条反应的方程式与 3D 链增长 | 点击基团反向定位原子、分步推进、时间轴播放与练习判错 |

长链反应库入口：选修三 第五章第一节「合成高分子的基本方法」页内按钮，或直接访问 `?id=r8-poly` / `#/r8-poly`。

### 课堂友好

- 每节带**教材结论卡**、随堂题与错因诊断；
- 顶栏 `?` 按钮给出本节操作提示；
- 标准四视角：等轴 / 正视 / 俯视 / 侧视；
- 二维与三维图层自动切换，避免空白舞台。

### 离线与单文件

所有依赖内联在 `index.html` 中（约 1.4 MB），没有 CDN、字体或接口请求。可拷到 U 盘、教室电脑直接打开。

---

## 快速开始

### 方式一：直接打开

下载 [最新 Release](https://github.com/ytl1202/chemviz/releases/latest) 中的 `index.html`，或直接使用仓库里的 [`index.html`](index.html)，双击即可。

### 方式二：本地静态服务器（可选）

```bash
python -m http.server 8000
# 浏览器打开 http://localhost:8000
```

> 推荐环境：Chrome / Edge 最新版。首次打开会有少量三维场景初始化时间。

---

## 操作指南

| 操作 | 效果 |
| --- | --- |
| `1` / `2` / `3` / `4` | 等轴 / 正视 / 俯视 / 侧视 |
| `←` / `→` | 上一节 / 下一节 |
| 鼠标拖拽 | 旋转三维场景 |
| 滚轮 | 缩放 |
| 点击原子 | 高亮最近邻，读出配位数与距离（R2） |
| 右栏分段控件 | 切换球棍 / 空间填充 / 晶胞 / 剖切等视图 |
| `?` 按钮 | 查看本节操作提示 |
| 地址栏加 `?selftest=1` | 打开内置自检报告 |

---

## 模块与渲染器

每个知识点是一个配置对象，包含 `id`、`renderer`、`chapter`、`title`、`conclusion`、`hint`、`quiz` 等字段；渲染器只接收通用配置。

```js
CV.configs.m4 = {
  id: 'm4',
  renderer: 'R2',
  chapter: '选择性必修2/第三章/第三节',
  title: '金属晶体与离子晶体',
  // ... 变体、晶格、原子坐标、随堂题
};
```

目录与模块的对应关系维护在 [`src/configs/catalog.js`](src/configs/catalog.js)。新增一节时，在 `src/configs/` 追加配置对象，并在 `catalog.js` 中把对应节的第三个参数改为该模块 id。

---

## 目录结构

```text
chemviz/
├── index.html                 # 单文件成品，直接打开
├── build.mjs                  # 构建脚本：src/ → index.html
├── README.md
├── src/
│   ├── core/                  # 应用外壳、引擎、UI、自检
│   ├── configs/               # 教材目录 + 60 节配置
│   ├── renderers/             # R1—R6、R8 渲染器
│   ├── styles.css
│   └── vendor/                # three.js、OrbitControls、CSS2DRenderer、许可证
├── .tools/                    # 验收 / 冒烟 / 数值断言脚本与报告
└── 交付说明*.md                # 各轮次设计与验收记录
```

---

## 从源码重建

需要 Node.js；构建脚本只使用内置模块，无运行时依赖。

```bash
node build.mjs
```

脚本按固定顺序合并 `src/styles.css`、`src/vendor/`、`src/core/`、`src/configs/`、`src/renderers/`，覆盖生成根目录的 `index.html`。

---

## 自检与验收

### 页面内置自检

打开 `index.html?selftest=1`，可逐节查看断言结果与三态表格（已实现 / 未实现 / 失败）。

### 开发期脚本

```bash
cd .tools
npm install          # 仅安装 jsdom
node verify-math.mjs
node verify-ruler.mjs
node acceptance.mjs
node acceptance2.mjs
node smoke.mjs
node run-selftest.mjs
```

最新一轮结果：

| 项目 | 结果 |
| --- | --- |
| 教材目录 | 60 节，全部实现 |
| `selftest` | 60 / 60 通过，A1 断言 0 失败 |
| `acceptance` | 18 / 18 通过 |
| `acceptance2` | 78 / 78 通过（含 R8 检查） |
| 冒烟测试 | 393 / 393 通过，0 脚本错误，0 `console.error` |
| 数值断言 | `verify-math` 204、`verify-math2` 155、`verify-ruler` 170、`verify-truncate` 26 |

细节见 [`交付说明-补丁B14B01.md`](交付说明-补丁B14B01.md) 及各轮次交付说明。

---

## 常见问题

**Q：打开后是一整页乱码或空白？**
A：请确认使用较新的 Chrome / Edge，并直接打开完整的 `index.html`，不要只复制其中一段代码。

**Q：能离线使用吗？**
A：可以。页面不加载任何外部资源，也不需要服务器。

**Q：为什么某些节只有信息卡没有三维画面？**
A：项目只呈现教材明确描述的结论；没有可靠几何或数据来源的节次保留为信息卡，不编造实验画面或数据。

**Q：可以改造成课件或二次开发吗？**
A：可以。优先修改 `src/configs/` 下的配置对象；如需新能力，再在 `src/renderers/` 中扩展渲染器。改完运行 `node build.mjs` 重新生成成品。

---

## 说明与许可

- 项目最初借助 DeepSeek 辅助开发，内容定位为高中化学教学演示，不替代真实实验操作。
- 现象卡片仅呈现教材描述，不做实验仿真、不生成实验数据。
- 第三方库 three.js、OrbitControls、CSS2DRenderer 的使用条款见 [`src/vendor/THREE-LICENSE.txt`](src/vendor/THREE-LICENSE.txt)。
- 下载成品：[GitHub Releases](https://github.com/ytl1202/chemviz/releases/latest)
