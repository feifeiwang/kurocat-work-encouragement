<div align="center">
  <img src="website/public/assets/kurocat-icon.png" alt="KuroCat" width="84" height="84" />
  <h1>KuroCat 打工鼓励版</h1>
  <p>一只会跟随键鼠的小黑猫，也会陪你记录今天挣到的每一块钱。</p>
  <p>
    <a href="https://github.com/qianyiai/KuroCat">继承自 KuroCat 原项目</a> ·
    <a href="https://github.com/feifeiwang/kurocat-work-encouragement/releases">下载本修改版</a> ·
    <a href="./LICENSE">MIT License</a> ·
    Tauri v2 + Rust + TypeScript
  </p>
</div>

> **开源与继承声明**：本项目是 [qianyiai/KuroCat](https://github.com/qianyiai/KuroCat) 的非官方修改版（fork），基于上游 `v5.1.3` 源码开发。上游版权归 KuroCat Contributors 所有；本修改版继续使用与上游相同的 [MIT License](./LICENSE)，并保留原始版权声明。本项目不代表原项目作者，也不由原项目作者维护或提供支持。

## 打工鼓励功能

当鼠标悬停在猫咪身上时，不再触发普通撸猫，而是显示一个与界面同风格的小气泡：

![打工鼓励功能一览：左侧是设置面板（月薪 10000 元、每月工作 23 天、上午 09:00–12:00、下午 12:00–17:00、晚上 19:00–23:00，底部自动算出「日薪 ¥434.7826 · 总工时 12 小时 · 时薪 ¥36.2319」），右侧是桌宠猫咪头顶的收入气泡，显示今日已挣金额与收入可买数量](./docs/work-income-bubble.png)

- 上班前、工作中、下班后均按秒更新今日收入，金额固定显示 4 位小数。
- 随机展示当前收入能购买奶茶、火锅、螃蟹、iPhone、小米手环、汽油、数码用品和按月会员等物品，数量固定显示 1 位小数，气泡配色跟随当前猫咪。
- 仅随机展示数量在 0.2～8 之间的商品；没有合适商品时隐藏购买提示。
- 每次重新悬停会重新随机商品；商品价格和数量是用于鼓励的换算示例。
- 气泡尺寸和位置会随桌宠缩放自动调整，缩小猫咪时也能完整显示。
- 键盘跟随、鼠标跟随、点击和拖动等原有互动保留；2D 与 3D 渲染均支持。
- 工资与作息配置只保存在本机，不会上传到收入统计服务。

## 设置方法

右键打开菜单，进入「互动」→「打工鼓励」，可以配置：

- 月薪
- 每月工作天数
- 上午、下午、晚上三个工作时段的开始与结束时间（两个时间都留空表示停用该时段）

计算规则：

```text
日薪 = 月薪 ÷ 每月工作天数
总工时 = 上午 + 下午 + 晚上的有效时段时长
时薪 = 日薪 ÷ 总工时
每秒收入 = 日薪 ÷（总工时 × 3600）
```

收入只在配置的工作时段内累计，午休等空白时间不计入，并封顶为当天日薪。时段需按上午、下午、晚上顺序排列且不能重叠；晚上支持跨午夜。默认配置为月薪 10,000 元、每月 22 个工作日、上午 09:00–12:00、下午 13:00–18:00，共 8 小时，晚上停用——8 小时只是首次启动的默认值，实际总工时始终等于你填写的三段时长之和。

时间框可直接键入，`9:30`、`0930`、`930`、`9` 都会被识别成 `HH:MM`；聚焦后用 ↑/↓ 以 5 分钟为步进调整，离开输入框即自动保存。升级前旧版记录的单一班次（`workStartTime` / `workEndTime` / `dailyWorkHours`）会自动折算成上午、下午（或晚上）时段，不会被默认值覆盖。

Windows 7/8 的 ULW 兼容渲染模式使用原生像素帧显示桌宠。该模式下的打工鼓励气泡会直接绘制到 2D Canvas，并随透明帧一起显示，不会因不支持 DOM 透明覆盖而消失；气泡会跟随猫咪头部移动，缩小界面后也不会留在窗口顶部远离猫咪。

## 自定义随机商品

编辑 [`src/workIncome.ts`](./src/workIncome.ts) 中的 `PURCHASE_CATALOG`，可以新增、删除条目或直接修改 `price`。价格单位为人民币元，`nameKey` 和 `unitKey` 对应各语言文件中的 `income.*` 文案。修改后需要重新构建应用，已生成的 exe 不会自动读取源码。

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

### 兼容版与普通版为什么一样大

两个 exe 只差几百字节，这是正常的：ULW 兼容渲染（`src-tauri/src/win7_layered.rs`）在每个 Windows 构建里都会编译进去，程序启动时用 `ntdll!RtlGetVersion` 读真实版本，只要低于 NT 10（也就是 Windows 7 / 8 / 8.1）就自动启用；前端资源同样已打进 exe，`win7` 这个 Cargo feature 只是额外打开 `tauri/custom-protocol`。

Windows 7 上真正缺的不是 exe，而是它外面的几样东西：**链接期的 COM 垫片**、**运行期的 WebView2 109**，外加 **Rust 工具链自带的 Windows 8 API 基线**（见下面第 4 条）。上游发布的 `KuroCat-v5.1.3-win7-x64-portable.zip` 有 187,971,195 字节（179.3 MB），Win10/11 安装包只有 2,516,711 字节（2.4 MB）。把这 91 个文件解压开来是 387,864,771 字节，其中 `KuroCat.exe` 本身只有 5,156,864 字节——和上面两个 exe 一样大，其余全是随包的 `WebView2Runtime` 固定版本运行时（单一个 `msedge.dll` 就占 240,089,032 字节）。绿包里那份 Win7 说明原文也是这么交代的：

> 系统要求：Windows 7 SP1 64 位（x64）。已内置微软官方最后一版支持 Win7 的 WebView2 109.0.1518.78 离线内核，无需联网安装，不会报 `PackageIdFromFullName` 错误。请先把压缩包**全部解压**，保持 `KuroCat.exe` 与 `WebView2Runtime` 在同一目录，再直接双击运行。

也就是说：体积差异发生在 exe 之外，普通版和兼容版一样大恰恰是正确的。（顺带一提，那个绿包里的说明文件标题还写着 `KuroCat v4.7.0`，exe 的时间戳却是 2026-11-27——上游的 win7 包是手工组装的，说明文字不总跟得上版本号。）

### 打 Windows 7 / 8 / 8.1 兼容版

推荐用脚本，它会依次编译垫片、带 `--features win7` 链接、用 `dumpbin` 校验导入表和 Windows 8+ 入口、并组装绿包：

```powershell
# 建议同时给出 YY-Thunks 对象，否则新版 rustc 会把 Windows 8 才有的 API 留进导入表（见下方第 4 条）
powershell -ExecutionPolicy Bypass -File scripts\build-win7.ps1 -YYThunksObj D:\YY-Thunks\objs\x64\YY_Thunks_for_Win7.obj
# 想把 WebView2 固定版本运行时一起打包（约 180 MB）时再加 -WebView2Source：
powershell -ExecutionPolicy Bypass -File scripts\build-win7.ps1 -YYThunksObj D:\YY-Thunks\objs\x64\YY_Thunks_for_Win7.obj -WebView2Source D:\webview2\109\x64
```

手工做就是 `npm run build` → `cd src-tauri` → `cargo build --release --features win7`，产物在 `src-tauri/target/release/KuroCatWork.exe`（安装包产物在 `src-tauri/target/release/bundle/`）。四个前提：

1. **必须把链接期垫片打进去。** `src-tauri/win7/` 下有两个源文件：
   - `combase_ole32_shim.c`：Windows 8 起 `CoTaskMemAlloc`、`CoTaskMemFree`、`CoCreateFreeThreadedMarshaler` 从 `ole32.dll` 搬到了 `combase.dll`，而 Windows 7 根本没有 `combase.dll`，未打垫片的 exe 双击即报"找不到 combase.dll"。
   - `win8_import_thunks.c`：把 `bcryptprimitives!ProcessPrng` 与 `api-ms-win-core-winrt-error!RoOriginateErrorW` 改成运行时按需解析，分别回落到 `advapi32!SystemFunction036`（RtlGenRandom）和直接返回 `FALSE`，这样未打全补丁的 Win7 也能加载。

   两者用 `cl /nologo /c /O2 /GS- /Zl xxx.c` 编译成 obj 放在同目录，`build.rs` 会自动找到并链接；缺哪个就发 `cargo:warning`。这里还修了一个 fork 才有的坑：`build.rs` 原先把链接参数发给上游的 bin 名 `KuroCat`，而本 fork 的可执行文件叫 `KuroCatWork`，cargo 直接忽略，所以垫片从未生效。32 位另需 `ml /c /coff /safeseh combase_ole32_shim_x86.asm`。

2. **需要 WebView2 Runtime 109。** [微软说明](https://learn.microsoft.com/en-us/microsoft-edge/webview2/)：109 是支持 Windows 7/8/8.1 的最后一个 WebView2 Runtime，110.0.1519.0 及以后不再支持这些系统（在老系统上装新版会直接失败，常见报错是 `KERNEL32.dll` 中找不到 `GetProcessMitigationPolicy`）。两种做法：目标机装 109.0.1518.x；或把固定版本运行时目录命名为 `WebView2Runtime`（或 `WebView2`）放在 exe 同级——`win_configure_local_webview2_runtime()` 启动时会认出该目录，免安装、可离线。只要认出了同级运行时、或者这个 exe 是带 `win7` feature 编的，数据目录就会隔离到 `%LOCALAPPDATA%\KuroCat\EBWebView-Win7`，不会和系统里新版 WebView2 的 profile 串台。现成的 `WebView2Runtime` 目录有两条零成本的路子，本仓库故意不再重复托管那 180 MB：一条是在目标机装一次 [微软 Fixed Version 的 WebView2 Runtime 109](https://developer.microsoft.com/microsoft-edge/webview2/)（在下载页的 Fixed Version 里选 109.0.1518.x 的 x64 包，需联网安装）；另一条是完全离线——直接下载上游的 [`KuroCat-v5.1.3-win7-x64-portable.zip`](https://github.com/qianyiai/KuroCat/releases/download/v5.1.3/KuroCat-v5.1.3-win7-x64-portable.zip)，解压后把其中 `KuroCat-Win7\WebView2Runtime` 整个文件夹（内含 109.0.1518.78）搬到本修改版的 `KuroCatWork-Win7-*.exe` 同级，双击 exe 即可，不用装任何东西。GitHub 没有"把别人 Release 的资产搬进自己的 Release"这种服务端拷贝接口，资产只能由客户端重新下载再上传，所以把上游那份现成的内核直接指给用户，比在本仓库再存一份 180 MB 更快也更省。

3. **需要 SP1 和 UCRT。** 产物导入 `api-ms-win-crt-*`，因此 Windows 7 必须是 SP1，并装有通用 C 运行库（[KB2999226 或 KB3118401](https://learn.microsoft.com/en-us/cpp/windows/latest-supported-vc-redist)，或任一 VC++ 2015–2022 运行库）。上游的 win7 exe 走的是另一条路：它导入 `msvcrt.dll` 而不是 UCRT api-set，所以不挑这个补丁。

4. **需要把 Rust std 的 Windows 8 基线补回来。** 这一条比前三条更容易踩，而且不是本 fork 的代码问题：自 [rust-lang/compiler-team#651](https://github.com/rust-lang/compiler-team/issues/651) 之后，Tier 1 的 Windows 目标允许假定 Windows 8 以上基线，**1.77.2 是 std 仍能在 Windows 7 上加载的最后一个版本**。用本机 rustc 1.100 编出来的 exe，哪怕垫片全部链接成功，导入表里依然有 4 个 Windows 7 上不存在的入口（微软文档把 [WaitOnAddress](https://learn.microsoft.com/en-us/windows/win32/api/synchapi/nf-synchapi-waitonaddress) 标为 Minimum supported client: Windows 8）：

   ```text
   api-ms-win-core-synch-l1-2-0.dll   WaitOnAddress / WakeByAddressSingle / WakeByAddressAll
   kernel32.dll                       GetSystemTimePreciseAsFileTime
   ```

   这些是 **链接期硬导入**，进程在 `main()` 之前就被加载器判死；`WaitOnAddress` 尤其绕不开，它来自 std 自己的 park 实现（用一个只 `HashMap` + `println` 的最小 rustc 程序对照即可复现）。两条出路：

   - 链接 [YY-Thunks](https://github.com/Chuyu-Team/YY-Thunks) 的 `YY_Thunks_for_Win7` 对象——`build.rs` 里那个看起来莫名其妙的 `KUROCAT_YY_THUNKS_OBJ` 环境变量正是给它准备的，传入后脚本还会顺带链接 `/SUBSYSTEM:WINDOWS,6.01`。取 v1.2.3 的 `YY-Thunks-Objs.zip`（21,838,540 字节），里面就是 `objs/x64/YY_Thunks_for_Win7.obj`（6,541,684 字节）和 x86 版本。注意 YY-Thunks 自己就转发了 `ProcessPrng` 和 `RoOriginateErrorW`，和第 1 条里的 `win8_import_thunks.obj` 会撞成 `LNK2005/LNK1169`，所以 `build.rs` 在检测到 YY 对象时会自动只保留 `combase_ole32_shim`：
     ```powershell
     powershell -ExecutionPolicy Bypass -File scripts\build-win7.ps1 -YYThunksObj D:\YY-Thunks\objs\x64\YY_Thunks_for_Win7.obj
     ```
   - 或者给 win7 flavor 单独装老工具链：`rustup toolchain install 1.77.2` + `cargo +1.77.2 build --release --features win7`。但这条路对本仓库当前状态走不通：`Cargo.lock` 解析到的是 tauri 2.12.7 / tauri-runtime-wry 2.12.5，`rust-version = "1.90"`，wry 0.57.3 也要 1.85，1.77.2 直接被 cargo 拒编；上游的 win7 包应是更早的工具链（配合 GNU 目标的 `msvcrt`）产物。真要回退就得连 tauri 一起降级，代价远大于第一条。

   实测结论：加上 YY-Thunks 重链之后，本仓库 win7 flavor 的导入表里 `combase.dll`、`bcryptprimitives.dll`、`api-ms-win-core-winrt-*`、`api-ms-win-core-synch-l1-2-0.dll` 全部消失，PE 头也从 `6.00` 变成 `6.01 operating system version / 6.01 subsystem version`——和上游 win7 包里那个 exe 一致。产物从 5,201,920 字节涨到 5,220,352 字节，多出来的 18 KB 就是垫片本身。剩下的 `SleepConditionVariableSRW`、`SetThreadStackGuarantee`、`CreateWaitableTimerExW` 按微软文档都是 Vista 起的 API，Windows 7 上本来就存在，不用管。

校验导入表。第一条命令列出的模块里不应再出现 `combase.dll`、`bcryptprimitives.dll`、`api-ms-win-core-winrt-*`、`api-ms-win-core-synch-l1-2-0.dll`；第二条命令必须完全没有输出，否则这台 Windows 7 仍然打不开它：

```powershell
dumpbin /nologo /imports src-tauri\target\release\KuroCatWork.exe | findstr /i ".dll"
dumpbin /nologo /imports src-tauri\target\release\KuroCatWork.exe | findstr /i "WaitOnAddress WakeByAddress GetSystemTimePreciseAsFileTime"
```

顺便说一下上游那个包：它没有 Win8 才有的入口（`SleepConditionVariableSRW` 等三个虽然看着新，微软文档写的最低客户端都是 Vista），链的是 `msvcrt.dll` 所以连 UCRT 补丁都不挑——这正好解释了为什么它的绿包能在老机器上直接跑。我们的产物走 UCRT，因此 KB2999226 仍然要装。至于“真机能跑到什么程度”，本机没有 Windows 7，只能靠导入表推断，最终以实机为准。

本机没有真实 Windows 7 时，可用环境变量 `KUROCAT_WIN7_ULW=1` 在 Win10/11 上强制走 ULW 路径，验证透明帧与打工鼓励气泡的绘制。实测做法：把 `APPDATA`/`LOCALAPPDATA` 指到临时目录再带 `KUROCAT_WIN7_ULW=1` 启动 win7 版，进程正常存活、窗口与 WebView2 子进程齐全，并在临时 `%LOCALAPPDATA%\KuroCat\EBWebView-Win7` 下建立了数据目录——说明 ULW 分支和运行时隔离都生效；但“系统缺 API 导致加载失败”这类问题本机验证不了，仍需真机确认。本 fork 目前只提供 x64 兼容版，上游另有 win7-x86 包——若要 32 位，需要 `rustup target add i686-pc-windows-msvc` 并准备好 `ml.exe` 汇编出的 x86 垫片。

## 原项目

KuroCat 原项目还提供 3D/2D 桌宠、键鼠跟随、多种猫咪、透明度设置、OBS 与 MCP 等功能。完整上游说明请查看 [qianyiai/KuroCat](https://github.com/qianyiai/KuroCat)。

本修改版已关闭原项目自动更新，避免上游安装包覆盖本地修改；如需升级，请从[本修改版的发布页](https://github.com/feifeiwang/kurocat-work-encouragement/releases)获取源码或安装包，不要使用上游安装包。
