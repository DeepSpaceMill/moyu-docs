---
title: 插件扩展与 JS 桥接
sidebar:
  order: 4
---

`myui::bridge` 重新导出了编写插件和 JS/Rust 双向通信所需的常用类型与宏，业务应用通常无需直接依赖 `moyu_core` 或 `moyu_macros`。

## `myui::bridge` 导出项

| 导出项 | 作用 |
|--------|------|
| `Plugin` / `Command` / `PluginBaseTrait` | 插件与命令 trait |
| `#[derive(Plugin)]` | 自动实现 `PluginBaseTrait` 的过程宏 |
| `JSValue` / `from_js` / `to_js` | QuickJS 值与 Rust serde 类型之间的转换 |
| `create_promise` | 将 Rust `Future` 封装为返回给 JS 的 Promise |
| `emit_event(name, body)` | 向 JS 虚拟机队列异步派发全局自定义事件（`target_id: 0`） |

`emit_event` 的签名要求 `T: Serialize + ts_rs::TS + Send + 'static`。它采用异步入队方式，在 `Plugin::update()` 内部调用时不会在持有插件互斥锁期间同步重入 JS。

## 端到端示例

### Rust 插件与注册

```rust
use myui::bridge::{Command, JSValue, Plugin, emit_event, from_js, to_js};
use myui::{App, AppConfig, AppContext, AppHandler};
use serde::{Deserialize, Serialize};
use ts_rs::TS;

#[derive(Debug, Deserialize)]
#[serde(tag = "subCommand", rename_all = "camelCase")]
enum GreetingCommand {
    Ping { message: String },
}

#[derive(Debug, Serialize, TS)]
#[serde(rename_all = "camelCase")]
struct PongPayload {
    reply: String,
}

#[derive(Plugin, Default)]
struct GreetingPlugin;

impl Plugin for GreetingPlugin {
    fn plugin_name(&self) -> &'static str {
        "greeting"
    }

    fn as_command(&mut self) -> Option<&mut dyn Command> {
        Some(self)
    }
}

impl Command for GreetingPlugin {
    fn execute(&mut self, payload: &mut JSValue) -> anyhow::Result<Option<JSValue>> {
        let cmd: GreetingCommand = from_js(payload)?;
        match cmd {
            GreetingCommand::Ping { message } => {
                let reply = format!("pong: {message}");
                emit_event("greeting:pong", PongPayload { reply: reply.clone() });
                Ok(Some(to_js(&reply)?))
            }
        }
    }
}

struct MyHandler;

impl AppHandler for MyHandler {
    fn on_init(&mut self, ctx: &mut AppContext) {
        ctx.register_plugin("greeting", GreetingPlugin);
    }
}

fn main() -> anyhow::Result<()> {
    let config = AppConfig::from_directory("./ui", "index.js");
    App::new(config)?.run(MyHandler)
}
```

### 前端调用与事件监听

```typescript
import { addEventListener, executePluginCommand } from '@momoyu-ink/kit';

const stop = addEventListener('greeting:pong', (event) => {
  console.log('Event:', event.reply);
});

const reply = await executePluginCommand('greeting', {
  subCommand: 'ping',
  message: 'hello',
});
console.log('Return:', reply);

// Clean up listener on unmount.
stop();
```

## 相关资源

- [UI 组件库（Kit）](/customize/kit-ui/) — 面向桌面 GUI 的 `<WindowDragRegion>`、`<Portal>`、`<BoxShadow>`、`<Select>` 与系统快捷函数
- [系统 API](/engine-api/system/) — 内置 `SystemPlugin` 窗口、剪贴板与系统控制命令参考
