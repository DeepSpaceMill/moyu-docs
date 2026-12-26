---
title: 快速开始
sidebar:
  order: 2
---

使用摸鱼UI（MYUI）启动一个桌面窗口只需要两段代码：Rust 宿主负责创建窗口并加载界面，React 入口负责描述界面内容。

## 跑起第一个窗口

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

### React 界面（`@momoyu-ink/kit`）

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

启动后即可看到一个 960×640 的原生窗口，窗口尺寸变化时画布会自动适配。

## 选择界面加载方式

摸鱼UI将界面代码和资源与 Rust 主程序解耦，你可以按开发与分发场景选择合适的入口：

| 场景 | 构造方法 | 说明 |
|------|----------|------|
| 快速起步 / 单套界面 | `AppConfig::from_directory("./ui", "index.js")` | 直接指向前端构建目录，无需配置文件；画布默认自动跟随窗口大小 |
| 完整配置 / 多皮肤切换 | `AppConfig::from_entry_file(path)` / `from_entry_file_with_params(path, params)` | 通过 `index.json` 配置字体、多倍图、自定义鼠标指针等；适合从应用数据目录动态加载和切换皮肤包 |
| 开发期命令行调试 | `AppConfig::platform_default()` | 自动读取启动参数 `--entry` / `--params` 或当前目录的 `index.json`，开发时可直接指向本地输出目录 |
| 在 Rust 代码中直接配置 | `AppConfig::from_config(moyu_config)` | 不依赖外部 `index.json`，适合把字体、背景色、抗锯齿等配置直接写进主程序 |

## 常见场景：无边框自定义标题栏窗口

很多桌面工具希望去掉系统默认标题栏，自己绘制标题栏和阴影。在 Rust 侧关闭系统边框并保留边缘缩放与系统圆角即可：

```rust
let config = AppConfig::from_directory("./ui", "index.js")
    .with_title("My Tool")
    .with_initial_size(1024, 680)
    .with_decorations(false)
    .with_resize_border_width(6.0)
    .with_win11_rounded_corners(true);
```

然后在 React 界面中配合 `@momoyu-ink/kit` 的 `<WindowDragRegion>`（左键拖拽移动窗口、双击切换最大化/还原）与 `<BoxShadow>` 即可完成自定义标题栏与窗口投影，详见 [UI 组件库（Kit）](/customize/kit-ui/)。

## 常用窗口配置速查

| 配置方法 | 默认值 | 说明 |
|----------|--------|------|
| `with_title(title)` | 配置文件标题 | 主窗口标题 |
| `with_initial_size(w, h)` | 配置文件尺寸 | 初始窗口逻辑尺寸 |
| `with_min_size(min)` | `Some((400, 300))` | 窗口最小逻辑尺寸 |
| `with_resizable(resizable)` | 配置文件设置 | 是否允许调整窗口大小 |
| `with_decorations(decorations)` | `true` | 是否显示系统标题栏与边框 |
| `with_transparent(transparent)` | 配置文件设置 | 是否启用窗口背景透明 |
| `with_win11_rounded_corners(rounded)` | `true` | Windows 11 无边框窗口是否启用系统圆角 |
| `with_resize_border_width(px)` | `6.0` | 无边框窗口边缘缩放拖拽宽度（逻辑像素）；设为 `0.0` 禁用 |
| `with_window_mode(mode)` | `WindowMode::Single` | `Single` 单窗模式或 `NativeBackdrop` 双窗覆盖层模式 |
| `with_overlay_title(title)` | `"UI Overlay"` | 双窗模式下覆盖层窗口标题 |
| `with_web_mount_element_id(id)` | `"app"` | Web 构建时挂载到的 DOM 容器 ID |
| `with_initial_pacing(pacing)` | `FramePacing::NativeRefresh` | 初始帧率调度策略 |

:::tip
如果主程序已经自行初始化了 Tokio 异步运行时或日志系统，可通过 `with_tokio_handle(handle)` 与 `with_logger(false)` 直接复用。
:::

## 多平台入口

除了桌面端的 `App::new(config)`，同一套应用代码也可以在 Web 与 Android 上启动：

- **桌面端（Windows / macOS / Linux）**：`App::new(config)?.run(handler)`
- **Web**：`App::new_web(config).await?.run(handler)`
- **Android**：`App::new_android(android_app, config)?.run(handler)`
