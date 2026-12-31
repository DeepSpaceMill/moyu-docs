---
title: 与 Godot 集成
sidebar:
  order: 12
---

:::note
末语的 Godot 插件正在持续开发中，欢迎试用并[反馈问题](https://github.com/Icemic/moyu/issues)。
:::

假设你在做一款 3D 探索游戏或 2D 解谜游戏。玩家走到一台终端前，屏幕上出现角色立绘和对话选项。你可以用 Godot 搭建房间、控制相机和处理遮挡，用末语编写终端里的剧本、界面和演出。也可以作为覆盖层直接显示在 Godot 的 UI 上。

末语以 GDExtension 插件的形式集成到 Godot 中。插件提供 `MoyuEngine` 节点，用于运行末语工程、接收 Godot 的输入事件，并将末语画面输出为 `Texture2D`。

这张纹理可以直接用于 2D 界面的 `TextureRect`，也可以作为 3D 模型的材质贴图。末语与 Godot 共享 Vulkan 设备，显示时无需将画面读回 CPU。

## 下载与运行示例

前往 [GitHub Releases](https://github.com/Icemic/moyu/releases)，在对应版本的 **Assets** 中下载 `moyu-godot-<版本号>.7z`。开发版的文件名为 [`moyu-godot-dev.7z`](https://github.com/Icemic/moyu/releases/tag/dev)。

示例使用以下配置：

- 系统：Windows x86_64
- 编辑器：官方 Godot 4.7.2 stable
- 渲染：Forward+、Vulkan 1.2 及以上、主线程渲染、关闭 XR

解压后，在 Godot 项目管理器中导入 `project.godot`。按 **F5** 运行 2D 示例，或打开 `scenes/vn_3d.tscn` 后按 **F6** 运行 3D 示例。点击推进对话，按 **P** 暂停或恢复，按 **Esc** 退出。

## 安装与配置

将压缩包中的 `addons/moyu/` 复制到 Godot 项目的 `res://addons/moyu/`，重新打开项目。Godot 会自动加载插件并注册 `MoyuEngine` 节点。

在「项目设置 → Moyu → General → Project Directory」中指定末语工程目录，默认为 `res://moyu-project`。可以直接使用压缩包中的 `moyu-project/`，其目录结构如下：

```text
moyu-project/
├── .gdignore
├── index.json
├── index.js
└── assets/
```

`index.json` 中的 `entryFilename` 指定入口脚本，示例中为 `index.js`。在工程目录下放置空文件 `.gdignore`，让 Godot 跳过资源导入，由末语直接加载这些文件。

## 在 2D 界面中显示

以 `Control` 为根节点，添加 `MoyuEngine` 和 `TextureRect` 两个子节点，将 `TextureRect` 命名为 `Screen`。将根节点和 `Screen` 的布局设为 **Full Rect**，`Screen` 的 **Expand Mode** 设为 **Ignore Size**。

在根节点上添加以下脚本：

```gdscript
extends Control

@onready var engine: MoyuEngine = $MoyuEngine
@onready var screen: TextureRect = $Screen

func _ready() -> void:
    mouse_filter = Control.MOUSE_FILTER_IGNORE
    screen.mouse_filter = Control.MOUSE_FILTER_IGNORE
    engine.output_size = Vector2i.ZERO
    engine.output_ready.connect(func(): screen.texture = engine.get_texture())
    engine.output_released.connect(func(): screen.texture = null)
    engine.quit_requested.connect(get_tree().quit)
```

`MoyuEngine` 在第一帧启动。收到 `output_ready` 信号后绑定纹理，收到 `output_released` 后解除绑定。上例将末语的退出请求 `quit_requested` 连接到 `SceneTree.quit()`，也可以由场景自行处理。

插件通过 `_unhandled_input()` 接收输入。将根节点和 `Screen` 的 `mouse_filter` 设为 `IGNORE`，避免显示控件拦截鼠标事件。

## 在 3D 场景中显示

3D 示例使用 `QuadMesh` 显示末语画面。将 `StandardMaterial3D` 的 **Shading Mode** 设为 **Unshaded**，在收到 `output_ready` 信号后，将 `engine.get_texture_srgb()` 赋给材质的 `albedo_texture`。

当画面只占视口的一部分时，需要设置 `MoyuEngine` 的 `stage_rect`，以便将点击位置转换为末语的舞台坐标。

| 属性 | 说明 |
| --- | --- |
| `stage_rect` | 画面在 Godot 视口坐标系中的显示区域。默认为零矩形，表示整个视口 |
| `output_size` | 输出纹理的像素尺寸。默认为 `1920×1080`，设为 `(0, 0)` 时根据显示区域和视口缩放自动计算 |

示例中的平面正对相机。`scenes/vn_3d.gd` 使用 `Camera3D.unproject_position()` 将平面的左上角和右下角投影到视口，计算 `stage_rect`，并在视口尺寸变化时更新。

## 调试与导出

以[标准框架](/start/quick-start/)为例，在末语工程中运行 `yarn run dev`，将 `MoyuEngine` 节点的 **Debug Project Path** 设为开发服务器的入口地址，例如 `http://localhost:6020/index.json`。从 Godot 编辑器运行游戏时即可使用热更新。

**Debug Project Path** 仅在编辑器运行时覆盖工程入口。该属性留空时，以及导出 Debug 或 Release 版本时，插件均使用项目设置中的 **Project Directory**。

导出 Windows 游戏的步骤如下：

1. 在末语工程中运行 `yarn run build`。
2. 将 `index.json`、`assets/` 和生成的 `dist/main.js` 复制到 **Project Directory** 指定的目录中。`main.js` 与 `index.json` 放在同一级目录。
3. 在 Godot 的「项目 → 导出」中添加 **Windows Desktop** 预设，选择「导出项目」，导出到空目录。

插件会将末语工程复制到可执行文件旁的 `moyu-project/`。发布时请一并分发该目录和插件库 `moyu.windows.x86_64.dll`。存档及全局变量保存在 `user://moyu/`。
