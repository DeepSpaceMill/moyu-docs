---
title: 快速上手与配置
sidebar:
  order: 2
---

`myui` 通过 `App<E = ()>` 创建并运行事件循环，通过 `AppConfig` 统一配置脚本入口、窗口外观、双窗模式、调试桥与初始帧率调度。

## 平台构造入口

| 平台 | 构造方法 | 说明 |
|------|----------|------|
| 桌面端（`#[cfg(desktop)]`） | `App::new(config: AppConfig) -> anyhow::Result<Self>` | 优先复用 `config.tokio_handle` 或调用方当前的 Tokio runtime；否则自动创建内部多线程 runtime |
| Android（`#[cfg(android)]`） | `App::new_android(android_app, config) -> anyhow::Result<Self>` | 绑定 `AndroidApp` 并初始化平台环境与事件循环 |
| Web（`#[cfg(web)]`） | `App::new_web(config).await -> anyhow::Result<Self>` | 初始化浏览器端 Wasm 运行时与事件循环 |

创建 `App` 后，可在调用 `run` 前通过 `app.create_proxy()` 获取可克隆、线程安全的 `AppProxy<E>`，最后调用 `app.run(handler)` 启动事件循环；不需要自定义 Rust 回调时直接传入 `EmptyHandler`。

## 脚本入口：`EntrySource`

`AppConfig` 支持四种构造方式，对应 `EntrySource` 枚举：

| 构造方法 | 对应 `EntrySource` | 说明 |
|----------|--------------------|------|
| `AppConfig::platform_default()` | `EntrySource::PlatformDefault` | 使用平台默认发现逻辑（`--entry` / `--params` / `./index.json`、Android 启动 Intent 或 Web `__moyu_entry`） |
| `AppConfig::from_entry_file(path)` | `EntrySource::EntryFile { path, params: None }` | 从指定的 `index.json`、皮肤清单路径或 URL 加载 |
| `AppConfig::from_entry_file_with_params(path, params)` | `EntrySource::EntryFile { path, params }` | 同上，并传入自定义 `params` 字符串 |
| `AppConfig::from_config(moyu_config)` | `EntrySource::Config(MoyuConfig)` | 直接以编程方式构造 `MoyuConfig`，无需 `index.json` |
| `AppConfig::from_directory(dir, entry_filename)` | `EntrySource::Config(...)` | 便捷方法，直接加载指定目录下的 JS 入口，默认启用 `StageSizeConfig::Auto`、`window_resizable: true` 与 `skip_splash: true` |

外部 JS 加载机制既便于开发期通过 `--entry` 参数指定调试入口，也支持在发布版中从应用数据目录加载或切换不同皮肤包。

## `AppConfig` 与 `WindowConfig` 默认值

| 配置方法 | 对应字段 | 默认值 | 说明 |
|----------|----------|--------|------|
| `with_title(title)` | `window.title` | `None`（回退至 `MoyuConfig::window_title`） | 主窗口标题 |
| `with_initial_size(w, h)` | `window.initial_size` | `None`（回退至 `MoyuConfig::initial_surface_size`） | 初始逻辑尺寸 |
| `with_min_size(min)` | `window.min_size` | `Some((400, 300))` | 窗口最小逻辑尺寸 |
| `with_resizable(resizable)` | `window.resizable` | `None`（回退至 `MoyuConfig::window_resizable`） | 是否允许调整大小 |
| `with_decorations(decorations)` | `window.decorations` | `true` | 是否显示系统标题栏与边框 |
| `with_transparent(transparent)` | `window.transparent` | `None`（回退至 `MoyuConfig::window_transparent`） | 是否启用窗口背景透明 |
| `with_window_mode(mode)` | `window.mode` | `WindowMode::Single` | `Single` 单窗或 `NativeBackdrop` 双窗覆盖层模式 |
| `with_win11_rounded_corners(rounded)` | `window.win11_rounded_corners` | `true` | Windows 11 无边框窗口是否请求系统圆角 |
| `with_resize_border_width(px)` | `window.resize_border_width` | `6.0` | 无边框窗口边缘缩放命中宽度（逻辑像素）；设为 `0.0` 禁用 |
| `with_overlay_title(title)` | `window.overlay_title` | `"UI Overlay"` | `NativeBackdrop` 模式下覆盖层窗口标题 |
| `with_web_mount_element_id(id)` | `window.web_mount_element_id` | `"app"` | Web 构建时的 DOM 挂载容器 ID |
| `with_debugger(enable)` | `enable_debugger` | `cfg!(debug_assertions)` | 是否启用调试桥 |
| `with_logger(setup)` | `setup_logger` | `true` | 是否初始化日志系统 |
| `with_initial_pacing(pacing)` | `initial_pacing` | `FramePacing::NativeRefresh` | 初始帧率调度策略 |
| `with_tokio_handle(handle)` | `tokio_handle`（`#[cfg(native)]`） | `None` | 显式复用的 Tokio runtime 句柄 |

## 最小可运行示例

### Rust 宿主

```rust
use myui::{App, AppConfig, EmptyHandler};

fn main() -> anyhow::Result<()> {
    let config = AppConfig::from_directory("./ui", "index.js")
        .with_title("MYUI Demo")
        .with_initial_size(960, 640);

    App::new(config)?.run(EmptyHandler)
}
```

### 前端入口（React + `@momoyu-ink/kit`）

```tsx
import { createRoot } from '@momoyu-ink/kit';

function App() {
  return (
    <vbox padding={24} gap={12}>
      <text text="Hello MYUI" fontSize={28} fillColor="#FFFFFF" />
    </vbox>
  );
}

createRoot().render(<App />);
```

需要响应无边框拖拽、剪贴板、窗口状态或顶层弹层时，可直接使用 `@momoyu-ink/kit` 提供的 `<WindowDragRegion>`、`<Portal>`、`<BoxShadow>` 以及系统快捷函数，见 [UI 组件库（Kit）](/customize/kit-ui/)。
