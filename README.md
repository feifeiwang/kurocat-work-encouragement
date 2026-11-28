<div align="center">
  <img src="website/public/assets/kurocat-icon.png" alt="KuroCat" width="84" height="84" />
  <h1>KuroCat 打工鼓励版</h1>
  <p>一只会跟随键鼠的小黑猫，也会陪你记录今天挣到的每一块钱。</p>
  <p>
    <a href="https://github.com/qianyiai/KuroCat">继承自 KuroCat 原项目</a> ·
    <a href="./LICENSE">MIT License</a> ·
    Tauri v2 + Rust + TypeScript
  </p>
</div>

> **开源与继承声明**：本项目是 [qianyiai/KuroCat](https://github.com/qianyiai/KuroCat) 的非官方修改版（fork），基于上游 `v5.1.3` 源码开发。上游版权归 KuroCat Contributors 所有；本修改版继续使用与上游相同的 [MIT License](./LICENSE)，并保留原始版权声明。本项目不代表原项目作者，也不由原项目作者维护或提供支持。

## 打工鼓励功能

当鼠标悬停在猫咪身上时，不再触发普通撸猫，而是显示一个与界面同风格的小气泡：

- 上班前、工作中、下班后均按秒更新今日收入，金额固定显示 4 位小数。
- 随机展示当前收入能购买多少汉堡、炸鸡、可乐、咖啡、自行车、数码用品和按月会员等物品，气泡配色跟随当前猫咪。
- 仅随机展示数量在 0.2～8 之间的商品；没有合适商品时隐藏购买提示。
- 每次重新悬停会重新随机商品；商品价格和数量是用于鼓励的换算示例。
- 气泡尺寸和位置会随桌宠缩放自动调整，缩小猫咪时也能完整显示。
- 键盘跟随、鼠标跟随、点击和拖动等原有互动保留；2D 与 3D 渲染均支持。
- 工资与作息配置只保存在本机，不会上传到收入统计服务。

## 设置方法

右键打开菜单，进入「互动」→「打工鼓励」，可以配置：

- 月薪
- 每月工作天数
- 每天工作小时数
- 上班时间
- 下班时间

计算规则：

```text
日薪 = 月薪 ÷ 每月工作天数
时薪 = 日薪 ÷ 每天工作小时数
每秒收入 = 日薪 ÷（每天工作小时数 × 3600）
```

收入只在配置的工作时段内累计，并封顶为当天日薪。支持跨午夜作息。每天工作小时数不能超过上班到下班的时间跨度。默认配置为月薪 10,000 元、每月 22 个工作日、每天 8 小时、09:00 上班、17:00 下班，请按自己的实际情况修改。

Windows 7 的 ULW 兼容渲染模式不支持 DOM 气泡，因此该模式下自动隐藏打工鼓励气泡，其他桌宠功能不受影响。

## 扩充随机商品

编辑 [`src/workIncome.ts`](./src/workIncome.ts) 中的 `PURCHASE_CATALOG`，按现有格式添加条目即可。价格单位为人民币元，`nameKey` 和 `unitKey` 对应各语言文件中的 `income.*` 文案。

## 本地开发

需要 Node.js 22+、Rust stable、Visual Studio C++ 生成工具，以及 Tauri v2 对应平台的依赖。

```bash
npm ci
npm run test:income
npm run build
npm run tauri dev
```

构建 Windows 安装包：

```bash
npm run tauri build
```

产物位于 `src-tauri/target/release/bundle/`。

## 原项目

KuroCat 原项目还提供 3D/2D 桌宠、键鼠跟随、多种猫咪、透明度设置、OBS 与 MCP 等功能。完整上游说明请查看 [qianyiai/KuroCat](https://github.com/qianyiai/KuroCat)。

本修改版已关闭原项目自动更新，避免上游安装包覆盖本地修改；如需升级，请从本修改版仓库获取源码或发布包。
