---
title: 概览与定位
sidebar:
  order: 1
---

:::note
`myui` 的文档目前临时放在末语文档站的末尾目录中，两个项目暂未拆分为独立文档站。
:::

`myui`（`crates/myui`）是从末语引擎中沉淀出来的可嵌入通用 GUI 宿主库。它复用末语基于 `wgpu` 的保留模式场景图、布局与文本渲染以及 QuickJS / `@momoyu-ink/kit` React 运行时，对外暴露一组不依赖 `winit` 类型的 Rust API，用于在桌面、Web 与 Android 应用中承载现代 UI。

## 与 `moyu` 的并行关系

`moyu`（视觉小说引擎）和 `myui`（通用 GUI 宿主库）位于同一层级，彼此不产生上下游依赖，共同复用底层共享 crate：

- **共享底层**：`moyu_core`、`moyu_nodes`、`moyu_runtime`、`moyu_ops`、`moyu_resource`、`moyu_pal`、`moyu_winit`、`moyu_debugger`、`moyu_macros`。
- **`moyu` 宿主**：面向完整游戏运行场景，额外集成音频（`moyu_audio`）、剧本（`moyu_scenario`）、视频（`moyu_video`）、手柄（`moyu_gamepad`）、Steam、Live2D、Spine 等能力。
- **`myui` 宿主**：面向通用 GUI 应用，以 Rust lib crate 形式被宿主应用直接依赖，默认只装配 UI 所需节点、渲染器与系统插件。

## 内置 UI 节点与精简依赖

`myui` 启动时会注册以下内置节点与渲染器，并装配 `SystemPlugin` 与自定义鼠标指针支持：

- **容器与布局**：`container`、`vbox`、`hbox`、`clip`
- **基础视觉**：`sprite`、`animation`、`text`、`filter`、`backdrop`
- **输入与编辑**：`input`、`editable`
- **着色器**：`shader`、`shader-slot`

以下游戏侧模块与可选编解码依赖**不在** `myui` 的依赖树中：

- `moyu_audio`、`moyu_scenario`、`moyu_video`、`moyu_gamepad`
- Steam、Live2D、Spine 插件与节点
- `moyu_pal` 的可选 `symphonia` feature（`opus` / `symphonia` 编解码库仅在 `moyu_audio` / `moyu_video` 中启用）

## 跨平台支持

- **桌面端**：Windows、macOS、Linux（支持单窗模式与双窗透明覆盖层模式）
- **Web 端**：WebAssembly（`App::new_web`）
- **Android 端**：`App::new_android`（双窗模式自动回退为单窗）

## 下一步

- [快速上手与配置](/myui/getting-started/) — `App`、`AppConfig`、`EntrySource` 与最小可运行示例
- [宿主回调、窗口模式与帧率调度](/myui/host-and-window/) — `AppHandler`、`AppContext`、`AppProxy`、`WindowMode`、`FramePacing`
- [插件扩展与 JS 桥接](/myui/plugins-and-bridge/) — 使用 `myui::bridge` 注册自定义插件并向前端派发事件
