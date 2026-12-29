---
title: 引擎架构概览
sidebar:
  order: 2
---

本章面向希望深入了解甚至参与末语引擎 Rust 层开发的读者。阅读前，建议先了解 [为什么采用这种架构](/deep-into/why-use-this-architecture)。

## Crate 结构

```
crates/
├── moyu/          # 主入口 crate（游戏可执行入口），整合全部游戏模块
├── myui/          # 可嵌入通用 GUI 宿主库 crate
├── winit/         # moyu 与 myui 共用的 winit 事件转换与窗口辅助
├── core/          # 核心引擎：渲染循环、事件、节点树、插件系统
├── nodes/         # 内置节点类型（Sprite、Text、Animation 等）
├── runtime/       # QuickJS VM 封装
├── ops/           # JS ↔ Rust 桥接操作
├── resource/      # 资源加载与管理（纹理、字体等）
├── audio/         # 音频系统（Kira + Symphonia）
├── video/         # 视频播放
├── platform/      # 平台抽象层（文件系统、日志、时间等）
├── scenario/      # 剧情脚本执行器
├── gamepad/       # 手柄输入
├── debugger/      # 运行时调试桥
├── macros/        # 过程宏（#[derive(Node)]、#[derive(Plugin)] 等）
├── devtool/       # 统一 Rust CLI / GUI 开发工具链
└── run_wasm/      # WASM 构建与开发服务器
```

`moyu`（视觉小说引擎）与 `myui`（通用 GUI 宿主库）属于并行宿主层，共用下方的 `core`、`nodes`、`runtime`、`ops` 等模块。详见 [摸鱼UI（MYUI）介绍](/myui/overview/)。

## 启动流程

引擎启动经历以下阶段：

1. **平台入口** — 桌面使用 `main()` + tokio，移动端和 Web 使用 `moyu_init()`
2. **事件循环创建** — 使用 winit 的 `EventLoop`
3. **`ApplicationHandler::resumed`** — 创建窗口和 `Core` 实例
4. **多阶段初始化**（通过 `ApplicationInitEvent`）：
   - `Start` — 初始化资源管理器
   - `Graphic` — 创建 wgpu 图形管线和内置渲染器
   - `Plugin` — 注册节点类型、插件和渲染器
   - `LoadUserScript` — 启动 QuickJS VM 并加载用户脚本
   - `ShowAndStart` — 显示窗口，分发 `GameEvent::Ready`

## 核心数据结构

```rust
pub struct Core {
    pub window: Arc<Window>,
    pub graphics: ArcSwapOption<Graphics>,
    pub node_factories: DashMap<String, NodeFactory>,   // 节点工厂注册表
    pub plugins: DashMap<String, PluginLock>,           // 插件注册表
    pub node_map: NodeMap,            // 所有活跃节点（DashMap<u32, NodeLock>）
    pub stage_size: Arc<RwLock<SurfaceSize>>,  // 逻辑舞台尺寸
    // ...
}
```

## 渲染循环

每帧执行的核心流程：

1. **插件更新** — 遍历所有插件调用 `plugin.update(vsync)`
2. **Pass A（准备与测量）** — 深度优先遍历逻辑树：进入时调用 `renderer.prepare()`，在开启按需脏绘且节点处于可见未遮蔽子树时紧接着调用只读 `renderer.needs_redraw()`；退出时调用 `measure()`
3. **Pass B（布局与变换）** — 执行 `pre_update()`、`NodeBase::update()`（返回本帧是否发生变换/透明度变更）、`arrange()` 与内容边界计算
4. **Pass C（命令收集与提交）** — 开启按需脏绘且本帧无任何变更时直接跳过整个 Pass C（不发送 `BeginFrame` / `EndFrame`）；否则遍历可见渲染树调用 `renderer.update()` 与 `renderer.collect_commands()`，将渲染命令发送到 GPU 线程
5. **GPU 绘制** — 渲染线程消费命令队列，执行 wgpu 绘制

## 事件系统

引擎内部事件通过 `dispatch_event_async()` 分发：

```rust
pub trait Event: Serialize + TS + Send + 'static {
    fn name(&self) -> &'static str;
}
```

- **节点事件**：通过 `NodeEventSource` trait 从节点发送
- **插件事件**：通过 `PluginEventSource` trait 从插件发送
- 事件最终通过 `__moyu_receive_event` 传递到 JS 层

## 条件编译

```rust
#[cfg(native)]    // 桌面 + 移动原生平台
#[cfg(web)]       // WebAssembly 平台
#[cfg(desktop)]   // 仅桌面
#[cfg(mobile)]    // 仅移动端
```
