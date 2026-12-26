---
title: 宿主回调、窗口模式与帧率调度
sidebar:
  order: 3
---

`myui` 将底层事件循环、窗口组合和帧调度收口在 `AppHandler<E>`、`AppContext`、`AppProxy<E>`、`WindowMode` 与 `FramePacing` 中。公开 API **不暴露任何 `winit` 类型**；归一化后的输入类型统一由 `myui::input` 重新导出。

## `AppHandler<E = ()>`

宿主应用实现 `AppHandler<E>` 来挂载自定义插件、接收跨线程事件、拦截输入或控制退出行为。所有回调均提供默认空实现，无需自定义行为时可使用 `EmptyHandler`。

### 生命周期回调

| 方法 | 调用时机 |
|------|----------|
| `on_init(&mut self, ctx)` | `Core` 与图形后端初始化完成、用户脚本启动前；适合在这里注册领域插件 |
| `on_ready(&mut self, ctx)` | 用户脚本加载完毕、窗口展示后 |
| `on_user_event(&mut self, event: E, ctx)` | 收到通过 `AppProxy::send_event` 投递的自定义事件 |
| `on_idle(&mut self, ctx) -> Option<Duration>` | 事件循环空闲时调用；返回 `Some(delay)` 可指定下次唤醒延迟 |
| `on_window_state_changed(&mut self, state: WindowState, ctx)` | 窗口状态（`idle` / `maximized` / `minimized` / `fullscreen`）变化时 |
| `on_close_requested(&mut self, ctx) -> CloseAction` | 请求关闭窗口时；返回 `CloseAction::Allow` 允许关闭，`CloseAction::Prevent` 拦截 |
| `on_shutdown(&mut self, ctx)` | 退出流程中、销毁 `QuickVM` 与 `Core` 之前 |

### 输入拦截回调

输入拦截回调返回 `EventAction::Propagate`（继续传递给 `Core` 与 JS）或 `EventAction::Consumed`（由宿主消费）：

| 方法 | 参数说明 |
|------|----------|
| `on_key_event(target, input, ctx) -> EventAction` | `target` 为 `EventTarget::Primary` 或 `EventTarget::Backdrop`，`input` 为 `&KeyInput` |
| `on_pointer_event(target, event, ctx) -> EventAction` | `event` 为 `PointerEvent::{Moved { physical_x, physical_y }, Entered, Left, Button { button, pressed }}` |
| `on_wheel_event(target, delta_x, delta_y, mode, ctx) -> EventAction` | `mode` 为 `WheelEventDeltaMode` |

`myui::input` 重新导出 `KeyInput`、`KeyboardModifiers`、`PointerButton`、`TouchPhase`、`KeyboardEventKind`、`KeyboardLocation`、`WheelEventDeltaMode`。

## `AppContext<'a>`

传递给各个 `AppHandler` 回调的运行时控制句柄：

| 方法 | 说明 |
|------|------|
| `core() -> Option<&Arc<Core>>` | 在 `Core` 初始化后访问底层实例 |
| `register_plugin(name, plugin)` | 向 `Core` 注册自定义插件 |
| `backdrop_window_handle() -> Option<RawWindowHandle>` | 获取宿主/背景窗口的原生句柄（用于嵌入外部渲染表面） |
| `backdrop_native_wid() -> Option<i64>` | 获取宿主/背景窗口的平台窗口 ID（Windows `HWND`、Linux Xlib/Xcb ID） |
| `set_overlay_visible(visible)` / `is_overlay_visible()` | 控制覆盖层窗口显示状态；在 `NativeBackdrop` 模式下隐藏会停止覆盖层的 `wgpu` 渲染 |
| `set_fullscreen(fullscreen) -> bool` / `is_fullscreen()` | 切换宿主窗口无边框全屏并同步覆盖层尺寸与外观 |
| `set_cursors_visible(visible)` | 在宿主与覆盖层窗口上显示或隐藏系统鼠标指针 |
| `frame_pacing() -> FramePacing` / `set_frame_pacing(pacing)` | 读取或立即切换当前帧率调度策略 |
| `start_drag_window()` | 在宿主窗口上启动操作系统交互式拖拽 |
| `request_redraw()` | 请求 UI 表面重绘一帧 |
| `request_quit()` | 请求运行退出钩子并干净结束事件循环 |

## `AppProxy<E>`

通过 `app.create_proxy()` 在运行前获取的轻量级、可克隆、线程安全句柄，适合在后台线程或异步任务中唤醒主事件循环：

- `send_event(event: E) -> anyhow::Result<()>` — 投递自定义事件到 `AppHandler::on_user_event`
- `request_redraw()` — 请求 UI 表面重绘
- `request_quit()` — 请求运行退出钩子并退出

## 窗口模式：`WindowMode`

| 模式 | 说明 |
|------|------|
| `WindowMode::Single` | 默认标准单窗模式，支持有边框、无边框和透明窗口 |
| `WindowMode::NativeBackdrop` | 桌面双窗合成模式：原生宿主窗口暴露 `backdrop_window_handle()` / `backdrop_native_wid()`（可用于嵌入外部播放器、WebView 等原生视图），其上覆盖一个无边框透明的归属窗口运行 `wgpu` UI。Web 与移动端自动回退为 `Single` |

在 `NativeBackdrop` 模式下，当上层界面无需展示时调用 `ctx.set_overlay_visible(false)` 可以直接停止覆盖层的 `wgpu` 绘制，避免无谓开销。

## 帧率调度：`FramePacing`

| 策略 | 行为 |
|------|------|
| `FramePacing::NativeRefresh` | 默认值，按当前显示器原生刷新率驱动重绘 |
| `FramePacing::FixedInterval(Duration)` | 按固定间隔驱动重绘（例如与外部媒体帧率匹配） |
| `FramePacing::Paused` | 暂停 UI 重绘（0 fps），但仍会在 QuickJS `setTimeout` / `setInterval` 定时器到期（通过 `vm_wake_hook` 与 `next_timer_deadline`）或 `on_idle` 返回延迟时精确唤醒 |

当应用切入后台、最小化或纯原生视频全屏播放且 UI 静止时，可在 `AppHandler` 中切换到 `FramePacing::Paused`；需要恢复动画或交互反馈时再切回 `NativeRefresh` 或 `FixedInterval`。
