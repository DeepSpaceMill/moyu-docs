---
title: 系统 API
sidebar:
  order: 7
---

系统 API 通过 `executePluginCommand('system', ...)` 调用，提供窗口管理、截图和应用控制等能力。

## 窗口管理

### setWindowSize — 设置窗口大小

```typescript
executePluginCommand('system', {
  subCommand: 'setWindowSize',
  width: 1920,
  height: 1080,
  factor: 1.0,          // 可选：缩放因子
});
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `width` | `number` | 窗口宽度（像素） |
| `height` | `number` | 窗口高度（像素） |
| `factor` | `number` | 可选，缩放因子（DPI 缩放） |

### setWindowState — 设置窗口状态

```typescript
executePluginCommand('system', {
  subCommand: 'setWindowState',
  state: 'fullscreen',   // 'idle' | 'maximized' | 'minimized' | 'fullscreen'
});
```

### getWindowState — 获取窗口状态

```typescript
const state = executePluginCommand('system', {
  subCommand: 'getWindowState',
});
// 返回 'idle' | 'maximized' | 'minimized' | 'fullscreen'
```

### startDragWindow — 启动窗口拖拽

启动操作系统交互式窗口拖拽，通常在无边框窗口标题栏的指针按下事件中调用。

```typescript
executePluginCommand('system', {
  subCommand: 'startDragWindow',
});
```

`@momoyu-ink/kit` 也提供了封装函数 `startDragWindow()` 与无素材组件 [`<WindowDragRegion>`](/customize/kit-ui/#windowdragregion)。

### setTitle — 设置窗口标题

```typescript
executePluginCommand('system', {
  subCommand: 'setTitle',
  title: '末语 — 第一章',
});
```

### getWindowInnerPosition — 获取窗口内部位置

返回窗口内容区域左上角相对于屏幕的坐标。

```typescript
const pos = executePluginCommand('system', {
  subCommand: 'getWindowInnerPosition',
});
// 返回 { x: number, y: number }
```

### getWindowInnerSize — 获取窗口内部尺寸

返回窗口内容区域的实际像素尺寸。

```typescript
const size = executePluginCommand('system', {
  subCommand: 'getWindowInnerSize',
});
// 返回 { width: number, height: number }
```

### setCustomCursors — 设置自定义鼠标指针

在运行时更换鼠标指针。参数与 `index.json` 中的 `cursor` 字段格式完全一致。

```typescript
// 换成一套指针
await executePluginCommand('system', {
  subCommand: 'setCustomCursors',
  cursors: {
    default: 'ui/arrow.png',
    pointer: { src: 'ui/hand.png', hotspot: [14, 3] },
  },
});

// 恢复为系统指针
await executePluginCommand('system', {
  subCommand: 'setCustomCursors',
  cursors: {},
});
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `cursors` | `string \| object` | 指针配置。字符串表示所有状态共用一张图；对象按状态名指定，值为路径或 `{ src, hotspot }` |

传入空对象 `{}` 会清空所有自定义指针，回到系统指针。

命令返回 `Promise`。图片读取与解码是异步的，`await` 之后新配置已经生效。

:::note
每次调用都会整体替换之前的配置。想在保留部分状态的同时修改另一部分，需要在一次调用里写全。

每次调用都会重新读取图片，适合场景切换之类的低频操作。
:::

配置说明、热点含义与注意事项见[自定义鼠标指针](/customize/custom-cursor/)。

## 系统外观

### getSystemAppearance — 获取系统外观

查询操作系统当前的明暗主题与强调色。

```typescript
const appearance = await executePluginCommand('system', {
  subCommand: 'getSystemAppearance',
});
// 返回 { theme: 'light' | 'dark' | null, accentColor: string | null }
```

也可以直接调用 `@momoyu-ink/kit` 导出的 `getSystemAppearance()`。

| 字段 | 类型 | 说明 |
|------|------|------|
| `theme` | `'light' \| 'dark' \| null` | 操作系统当前的明暗主题；平台无法提供时为 `null` |
| `accentColor` | `string \| null` | 系统强调色（`#rrggbb` 十六进制格式）；平台不支持或无法读取时为 `null` |

:::tip
在 React 组件中响应系统主题或强调色变化，推荐直接使用 [`useSystemAppearance`](/customize/kit-ui/#usesystemappearance)；需要手动订阅时，可监听 [`systemAppearanceChanged`](/engine-api/events/#systemappearancechanged--系统外观变化) 事件。
:::

## 舞台

### getStageSize — 获取舞台尺寸

返回引擎渲染区域的逻辑尺寸（与 `index.json` 中的配置对应）。

```typescript
const size = executePluginCommand('system', {
  subCommand: 'getStageSize',
});
// 返回 { width: number, height: number }
```

:::tip
`getStageSize` 返回的是逻辑尺寸（设计分辨率），`getWindowInnerSize` 返回的是实际物理像素尺寸。布局时应以 `getStageSize` 为依据。
:::

### getPlatform — 获取运行平台

同步返回引擎构建目标对应的平台标记。所有字段均在编译期确定，可用于按平台选择功能或资源。

```typescript
import { getPlatform } from '@momoyu-ink/kit';

const platform = getPlatform();

if (platform.isAndroid || platform.isIOS) {
  // Use touch controls.
}
```

也可以直接调用 system plugin：

```typescript
const platform = executePluginCommand('system', {
  subCommand: 'getPlatform',
});
```

| 字段 | 类型 | 说明 |
|------|------|------|
| `isLinux` | `boolean` | 是否为 Linux |
| `isMacOS` | `boolean` | 是否为 macOS |
| `isAndroid` | `boolean` | 是否为 Android |
| `isIOS` | `boolean` | 是否为 iOS |
| `isWasm` | `boolean` | 是否为 WebAssembly 构建，与 `isWeb` 等价 |
| `isNative` | `boolean` | 是否为原生平台（即所有非 Web 平台）构建 |
| `isDesktop` | `boolean` | 是否为桌面平台（即 Windows、macOS 或 Linux）构建 |
| `isMobile` | `boolean` | 是否为移动平台（即 Android 或 iOS）构建 |
| `isWeb` | `boolean` | 是否为 Web 构建 |

## 截图

### takeSnapshot — 截取当前画面

截取当前画面并保存在引擎内部。用 `await` 等待截图完成后再存档。不传宽高时，截图保留原始像素尺寸。

```typescript
await executePluginCommand('system', { subCommand: 'takeSnapshot' });
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `width` | `number` | 可选，目标宽度（像素），默认使用原图宽度 |
| `height` | `number` | 可选，目标高度（像素），默认使用原图高度 |
| `keepAspectRatio` | `boolean` | 可选，默认为 `true`，等比缩放至目标宽高内能容纳的最大尺寸。设为 `false` 时，按目标宽高分别缩放 |

例如，原图为 1280 × 720 像素时，只传 `width: 640` 会得到 640 × 360 的截图。如果同时设置 `keepAspectRatio: false`，截图尺寸为 640 × 720。

要等比放大截图，请同时指定宽高。只传 `width: 1920` 时，目标高度仍为 720，截图会保持 1280 × 720。

```typescript
await executePluginCommand('system', {
  subCommand: 'takeSnapshot',
  width: 1920,
  height: 1080,
});
```

## 文件读取

### readFile — 读取文件

读取指定路径的文件内容，以 `Promise<string | ArrayBuffer>` 形式返回。路径使用 URL 格式，仅允许以下三种 scheme：

| scheme | 对应目录 |
|--------|----------|
| `assets:` | 游戏资源目录（`assets/`） |
| `saves:` | 存档目录 |
| `data:` | 应用数据目录 |

```typescript
const text = await executePluginCommand('system', {
  subCommand: 'readFile',
  path: 'assets:///data/config.json',
  format: 'text',   // 可选，默认 'text'
});
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `path` | `string` | 文件 URL，格式为 `scheme:///path/to/file` |
| `format` | `'text' \| 'binary'` | 可选，文件格式，默认 `'text'` |

:::caution
`format: 'binary'` 暂不支持，传入后会返回错误。
:::

## 剪贴板

### readClipboard — 读取剪贴板文本

```typescript
const text = await executePluginCommand('system', {
  subCommand: 'readClipboard',
});
// 返回 string | null
```

### writeClipboard — 写入剪贴板文本

```typescript
await executePluginCommand('system', {
  subCommand: 'writeClipboard',
  text: 'hello moyu',
});
```

## 应用控制

### openUrl — 在默认浏览器中打开链接

在系统默认浏览器中打开 HTTP 或 HTTPS 链接。

```typescript
executePluginCommand('system', {
  subCommand: 'openUrl',
  url: 'https://momoyu.ink/',
});
```

| 参数 | 类型 | 说明 |
|------|------|------|
| `url` | `string` | 要打开的 HTTP 或 HTTPS URL |

:::caution
出于安全考虑，仅支持 `http:` 和 `https:` 协议。其他协议会返回错误。
:::

### getParams — 获取自定义参数

```typescript
const params = executePluginCommand('system', {
  subCommand: 'getParams',
});
```

### quit — 退出应用

```typescript
executePluginCommand('system', {
  subCommand: 'quit',
});
```

:::caution
此命令会立即关闭应用，请确保在调用前已保存用户数据。
:::

## Kit 快捷函数

`@momoyu-ink/kit` 针对常用系统命令导出了强类型异步封装，可直接导入使用：

- `startDragWindow()`
- `readClipboardText()` / `writeClipboardText(text)`
- `getWindowState()` / `setWindowState(state)`
- `getSystemAppearance()`
- `setWindowTitle(title)`
- `quit()`
