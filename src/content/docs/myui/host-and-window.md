---
title: 窗口、交互与渲染控制
sidebar:
  order: 3
---

构建实际桌面应用时，你通常不只是展示一个静态窗口，还需要叠加原生视频/视图、在界面静止时省电、响应全局快捷键或从后台线程推送消息。摸鱼UI（MYUI）通过 `AppHandler`、`AppContext` 与 `AppProxy` 提供这些能力。

## 在原生画面之上叠加透明 UI

如果你正在开发视频播放器、嵌入式 WebView 或 3D 视口应用，通常希望在原生渲染画面上方叠加半透明控制栏、菜单和弹层。

将窗口模式设为 `WindowMode::NativeBackdrop` 后，摸鱼UI会在桌面端创建双窗结构：底层是供外部渲染器挂载的原生窗口，上层是无边框透明的 UI 覆盖层。

```rust
let config = AppConfig::from_directory("./ui", "index.js")
    .with_window_mode(WindowMode::NativeBackdrop);
```

- 在 `on_init` 或 `on_ready` 中通过 `ctx.backdrop_window_handle()` 或 `ctx.backdrop_native_wid()` 获取底层窗口句柄，挂载你的外部渲染器。
- 当控制栏等覆层不需要显示时，调用 `ctx.set_overlay_visible(false)` 可以直接暂停覆层绘制，节省 GPU 开销。
- 在 Web 与移动端，该模式会自动回退为标准单窗模式。

## 按需降帧与零帧待机

界面静止、窗口退居后台或全屏播放原生内容时，持续高帧率重绘只会浪费电量与 GPU。你可以随时调用 `ctx.set_frame_pacing(...)` 切换刷新策略：

| 策略 | 适用场景 |
|------|----------|
| `FramePacing::NativeRefresh`（默认） | 跟随显示器刷新率，适合常规交互与动画 |
| `FramePacing::FixedInterval(Duration)` | 按固定间隔刷新，适合限制功耗或与外部内容帧率对齐 |
| `FramePacing::Paused` | 暂停画面重绘（0 fps），适合界面完全静止或后台待机；界面中的 `setTimeout` / `setInterval` 定时器与宿主的 `on_idle` 定时任务仍会准时唤醒，不中断业务逻辑 |

## 全局快捷键、输入拦截与关闭确认

通过实现 `AppHandler`，宿主可以在事件进入界面之前先做处理——例如按 `F11` 切换全屏、在用户点击关闭按钮时弹窗确认或转为最小化到托盘。

输入拦截回调返回值含义如下：

- `EventAction::Consumed`：宿主已处理完毕，不再交给界面。
- `EventAction::Propagate`：继续传递给界面正常处理。

在双窗模式下，回调参数 `target` 还可以区分事件来自 UI 覆盖层（`EventTarget::Primary`）还是底层原生窗口（`EventTarget::Backdrop`）。

```rust
use myui::input::{KeyInput, KeyboardEventKind};
use myui::{AppContext, AppHandler, CloseAction, EventAction, EventTarget};

struct MyHandler {
    has_unsaved_changes: bool,
}

impl AppHandler for MyHandler {
    fn on_key_event(
        &mut self,
        _target: EventTarget,
        input: &KeyInput,
        ctx: &mut AppContext,
    ) -> EventAction {
        if input.kind == KeyboardEventKind::KeyDown && input.key == "F11" {
            ctx.set_fullscreen(!ctx.is_fullscreen());
            return EventAction::Consumed;
        }
        EventAction::Propagate
    }

    fn on_close_requested(&mut self, _ctx: &mut AppContext) -> CloseAction {
        if self.has_unsaved_changes {
            // Trigger confirmation UI or minimize to tray instead of closing immediately.
            return CloseAction::Prevent;
        }
        CloseAction::Allow
    }
}
```

除了全屏切换，`AppContext` 还提供常用窗口控制：`ctx.set_cursors_visible(bool)`（隐藏/显示鼠标指针，适合全屏观影）、`ctx.start_drag_window()`（开始拖动窗口）与 `ctx.request_quit()`（主动退出应用）。如需在界面或宿主侧响应最大化、最小化、全屏等状态变化，可覆盖 `on_window_state_changed`。

## 从后台线程更新界面

网络请求、文件扫描、下载进度或外部设备消息通常在后台线程产生。在调用 `app.run(...)` 之前先获取一个线程安全、可克隆的 `AppProxy`：

```rust
enum AppEvent {
    ScanProgress(u32),
}

let proxy = app.create_proxy();
std::thread::spawn(move || {
    let _ = proxy.send_event(AppEvent::ScanProgress(50));
});
```

消息会回到主线程的 `AppHandler::on_user_event` 中处理。`AppProxy` 同时提供 `request_redraw()` 与 `request_quit()`，方便后台任务触发界面刷新或优雅退出。

## 生命周期回调速查

所有回调都有默认空实现，只需按需覆盖：

| 回调 | 触发时机 | 常见用途 |
|------|----------|----------|
| `on_init` | 窗口与渲染环境准备就绪、界面脚本启动前 | 注册业务插件、挂载底层原生渲染器 |
| `on_ready` | 界面加载完成、窗口展示后 | 启动首屏业务、恢复上次会话 |
| `on_user_event` | 收到后台线程通过 `AppProxy::send_event` 发来的消息 | 将后台结果同步给界面或更新应用状态 |
| `on_idle` | 主循环空闲时 | 驱动轻量的定时检查，可返回下次唤醒延迟 |
| `on_window_state_changed` | 窗口在常规、最大化、最小化、全屏间切换 | 调整全屏状态下的降帧或界面表现 |
| `on_close_requested` | 用户点击关闭窗口时 | 保存确认或最小化到托盘 |
| `on_shutdown` | 应用即将退出前 | 持久化状态、释放外部资源 |
