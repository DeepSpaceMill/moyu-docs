---
title: JS 桥接机制
sidebar:
  order: 5
---

引擎通过 `moyu_ops` crate 将 Rust 功能暴露给 JavaScript 层。本文介绍桥接的内部工作原理。

## 全局对象注入

引擎启动时，`moyu_ops` 在 QuickJS 全局作用域中注入 `moyu` 对象：

```javascript
globalThis.moyu = {
  pushCommand,           // 通用命令（创建节点、更新属性等）
  executeNodeCommand,    // 节点命令
  executePluginCommand,  // 插件命令
};
```

Kit SDK 将这些底层函数封装为用户友好的 API（`createRoot`、`executePluginCommand` 等）。

## 命令分发

### pushCommand

处理节点树操作，支持的命令名：

| 命令 | 功能 |
|------|------|
| `create_instance` | 创建节点实例 |
| `destroy_instance` | 销毁节点 |
| `add_child` | 添加子节点 |
| `insert_child` | 在指定位置插入子节点 |
| `insert_child_before` | 在指定节点前插入 |
| `remove_child` | 移除子节点 |
| `remove_child_at` | 按索引移除子节点 |
| `update_props` | 更新节点属性 |
| `update_props_batch` | 批量更新多个节点的任意属性（扁平 `[id0, props0, ...]` 数组） |
| `update_transforms_batch` | 基于 `Uint32Array` + `Float32Array` + 12 位 `TransformMask` 的高频数值变换/透明度批量更新（跳过 `serde::from_js`） |
| `get_node_bounds` | 同步查询节点在舞台逻辑坐标系中的边界（`{ x, y, width, height }`） |
| `focus_editable` | 聚焦可编辑文本节点 |
| `blur_editable` | 取消聚焦可编辑文本节点 |

### executeNodeCommand / executePluginCommand

分别调用节点和插件的 `Command::execute` 方法，传递 JSON payload 并返回结果。

## moyu_bindgen 宏

`#[moyu_bindgen]` 属性宏为 Rust 函数生成 QuickJS 绑定代码：

```rust
#[moyu_bindgen]
pub fn create_instance(
    node_type: String,
    label: Option<String>,
    mut props: JSValue,
) -> Result<u32, String> {
    // Rust implementation
}
```

宏自动生成：
1. QuickJS 的 `RawJSValue` 参数解析
2. Rust 函数调用
3. 返回值到 `JSValue` 的转换
4. 错误处理

在 Web 平台上，同样的函数通过 `#[wasm_bindgen]` 暴露给浏览器 JS。

## 属性更新流程

React Reconciler（`prepareForCommit` → `commitUpdate` → `resetAfterCommit`）与 `react-spring` 帧回调均已内置透明批处理。同一提交或同一动画帧内，针对同一个 `nodeId` 的多次属性变更会先在 JS 侧合并，并在 `useLayoutEffect` / 动画帧回调返回前同步 flush；若中途发生同步读取或命令操作（`getNodeBounds`、`executeNodeCommand`、`focusEditable`、`blurEditable`、`removeChild`），也会先触发屏障 flush，保持与逐条调用完全一致的时序。

flush 时按更新内容自动分流：

```
React Reconciler / react-spring（按 nodeId 合并）
  ├── 纯有限数值变换与透明度（NodeBase 全部 12 个连续 f32 标量，按 mask 分桶）
  │     → moyu.pushCommand('update_transforms_batch', [ids, values, mask])
  │       → Native 通过 JS_GetTypedArrayBuffer 零拷贝读取 / Web 直接传递 &[u32]、&[f32]
  │         → 直接调用 NodeBase 对应 setter（跳过 serde::from_js）
  │
  └── 通用属性或含 null 复位（Patch::Reset）
        → 单条直调 update_props；多条合并为扁平 [id0, props0, ...] 调 update_props_batch
          → node.base_mut().update_properties(&mut props)
          → node.update_properties(&mut props)
```

12 位 `TransformMask` 按位序对应 `x`、`y`、`scaleX`、`scaleY`、`rotation`、`skewX`、`skewY`、`anchorX`、`anchorY`、`pivotX`、`pivotY`、`opacity`（JS 侧 `scale` / `skew` / `anchor` / `pivot` 简写会自动展开，并遵循显式单轴覆盖简写的顺序语义）。`NodeBase` 处理通用属性，各节点类型只需处理自己的专有属性。

## 事件传递流程

事件从引擎传递到 JS 的路径：

```
Rust 层事件源（节点、插件、输入系统）
  → dispatch_event_async(CustomEvent { ... })
    → 事件队列
      → __moyu_receive_event(name, payload)  // 注入到 JS 的全局函数
        → Kit SDK 事件分发器
          → React 组件的事件处理器 / addEventListener 回调
```
