# ChemViz · 化学立体课堂

面向高中化学课堂的交互式知识可视化应用。基于 three.js，把教材中的分子结构、晶胞、轨道、能量变化与电化学过程做成可操作的三维 / 二维画面。

**`index.html` 是唯一交付物**：样式、three.js 和全部应用代码都已内联，双击即可在浏览器打开，无需安装、无需联网、不发起任何外部请求。

![用法](https://img.shields.io/badge/打开方式-双击%20index.html-blue)
![教材范围](https://img.shields.io/badge/教材-人教版%202019%20五册-green)
![节数](https://img.shields.io/badge/目录-60%20节-orange)

## 主要功能

- **按教材目录浏览**：覆盖人教版 2019 必修第一、二册与选择性必修第一、二、三册共 60 节，左侧目录可直接跳转。
- **六个可复用渲染器**（内容差异全部来自配置，不为单个知识点写渲染逻辑）：
  - `R1` 分子：球棍 / 空间填充 / 骨架，σ/π 键分色，杂化轨道，键角可拖拽量角，电子转移动画。
  - `R2` 晶胞：晶胞 ↔ 超胞，配位数与最近邻距离，面对角线 / 体对角线摊平展开尺，剖切与实心截面。
  - `R3` 轨道：电子云点云、相位双色、能级图逐级填充、元素周期律趋势图。
  - `R4` 能量：速率 / 浓度—时间曲线（RK4 实时积分），温度、压强、催化剂对平衡的影响。
  - `R5` 电化学：电子流、离子定向迁移、盐桥、电极反应式随电子流高亮。
  - `R6` 二维数据层：通用图表、分类树、丁达尔效应二维示意。
- **课堂友好**：教材结论卡、随堂题与诊断、操作提示、四个标准视角（等轴 / 正视 / 俯视 / 侧视）。
- **内置自检**：在地址栏给 `index.html` 加 `?selftest=1`，可逐节查看断言结果与三态表格。

## 快速开始

```bash
# 方式一：直接使用
双击 index.html

# 方式二：本地起个静态服务器（可选）
python -m http.server 8000
# 浏览器打开 http://localhost:8000
```

操作快捷键：`1` / `2` / `3` / `4` 切换等轴 / 正视 / 俯视 / 侧视；`←` / `→` 切换模块。

## 目录结构

```
chemviz/
├── index.html              # 单文件成品（直接打开这个文件即可）
├── build.mjs               # 构建脚本：把 src/ 打包成单文件 index.html
├── src/
│   ├── core/               # 应用外壳、引擎、UI、自检
│   ├── configs/            # 教材目录与 60 节知识点的配置对象
│   ├── renderers/          # R1—R6 渲染器
│   ├── styles.css
│   └── vendor/             # three.js 及许可证、OrbitControls、CSS2DRenderer
├── .tools/                 # 验收 / 冒烟 / 数值断言脚本与报告
└── 交付说明*.md             # 各轮次的设计与验收记录
```

## 从源码重新构建

需要 Node.js（无运行时依赖，构建脚本只用内置模块）：

```bash
node build.mjs
```

脚本会把 `src/styles.css`、`src/vendor/`、`src/core/`、`src/configs/`、`src/renderers/` 按固定顺序合并，覆盖生成根目录的 `index.html`。

## 自检与验收脚本

`.tools/` 下的脚本用于开发期验收，需要先安装一个测试依赖：

```bash
cd .tools
npm install          # 仅安装 jsdom
node acceptance.mjs
node acceptance2.mjs
node run-selftest.mjs
```

最新一轮验收结果：60 节全部实现并通过，`acceptance2` 53/53，冒烟测试 393/393，A1 断言 0 失败。细节见 `交付说明-补丁B14B01.md`。

## 说明

- 项目最初借助 DeepSeek 辅助开发，内容为高中化学教学演示，不替代实验操作。
- 现象卡片只呈现教材描述，不做实验仿真、不生成实验数据。
- 第三方库 three.js 的使用条款见 `src/vendor/THREE-LICENSE.txt`。
