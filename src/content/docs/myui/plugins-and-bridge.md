---
title: Rust 与界面通信
sidebar:
  order: 4
---

在摸鱼UI（MYUI）应用中，推荐保持清晰的职责分工：

- **React 界面**：负责布局、外观、交互状态与动效。
- **Rust 宿主**：负责本地文件系统、数据库、系统调用、硬件访问与后台并发任务。

两边通过两条简单通道协作：

| 方向 | 方式 | 适用场景 |
|------|------|----------|
| 界面 → Rust | `executePluginCommand(name, payload)` | 读取配置、触发业务动作、发起异步任务并返回结果 |
| Rust → 界面 | `emit_event(eventName, payload)` + `addEventListener` | 推送进度更新、状态变化与后台通知 |

## 完整示例：把 Rust 业务暴露给 React

下面以一个简单的 `workspace` 插件为例，演示同步命令、异步任务（`create_promise`）和主动事件推送（`emit_event`）。

### Rust 侧

```rust
use myui::bridge::{Command, JSValue, Plugin, create_promise, emit_event, from_js, to_js};
use myui::{App, AppConfig, AppContext, AppHandler};
use serde::{Deserialize, Serialize};
use ts_rs::TS;

#[derive(Debug, Deserialize)]
#[serde(tag = "subCommand", rename_all = "camelCase")]
enum WorkspaceCommand {
    GetName,
    SyncNow,
}

#[derive(Debug, Serialize, TS)]
#[serde(rename_all = "camelCase")]
struct SyncStatus {
    done: bool,
    summary: String,
}

#[derive(Plugin, Default)]
struct WorkspacePlugin {
    name: String,
}

impl Plugin for WorkspacePlugin {
    fn plugin_name(&self) -> &'static str {
        "workspace"
    }

    fn as_command(&mut self) -> Option<&mut dyn Command> {
        Some(self)
    }
}

impl Command for WorkspacePlugin {
    fn execute(&mut self, payload: &mut JSValue) -> anyhow::Result<Option<JSValue>> {
        let cmd: WorkspaceCommand = from_js(payload)?;
        match cmd {
            // Return synchronously for fast in-memory reads.
            WorkspaceCommand::GetName => Ok(Some(to_js(&self.name)?)),

            // Return a Promise for IO or long-running work so the UI stays responsive.
            WorkspaceCommand::SyncNow => {
                let promise = create_promise(async move {
                    let summary = "3 items updated".to_string();
                    emit_event(
                        "workspace:sync",
                        SyncStatus {
                            done: true,
                            summary: summary.clone(),
                        },
                    );
                    Ok::<_, anyhow::Error>(summary)
                })?;
                Ok(Some(promise))
            }
        }
    }
}

struct MyHandler;

impl AppHandler for MyHandler {
    fn on_init(&mut self, ctx: &mut AppContext) {
        ctx.register_plugin(
            "workspace",
            WorkspacePlugin {
                name: "My Workspace".to_string(),
            },
        );
    }
}

fn main() -> anyhow::Result<()> {
    let config = AppConfig::from_directory("./ui", "index.js");
    App::new(config)?.run(MyHandler)
}
```

### React 侧

```tsx
import { useEffect, useState } from 'react';
import { addEventListener, executePluginCommand } from '@momoyu-ink/kit';

function SyncPanel() {
  const [name, setName] = useState('');
  const [status, setStatus] = useState('Idle');

  useEffect(() => {
    void executePluginCommand('workspace', { subCommand: 'getName' }).then((value) => {
      if (typeof value === 'string') {
        setName(value);
      }
    });

    return addEventListener('workspace:sync', (event) => {
      setStatus(event.summary);
    });
  }, []);

  const handleSync = async () => {
    setStatus('Syncing...');
    const summary = await executePluginCommand('workspace', { subCommand: 'syncNow' });
    if (typeof summary === 'string') {
      setStatus(summary);
    }
  };

  return (
    <vbox padding={24} gap={12}>
      <text text={name} fontSize={24} fillColor="#FFFFFF" />
      <text text={status} fontSize={16} fillColor="#BBBBBB" />
      <container interactive onClick={handleSync}>
        <text text="Sync now" fontSize={16} fillColor="#4ECDC4" />
      </container>
    </vbox>
  );
}
```

## 实用建议

- **耗时操作走异步**：磁盘读写、网络请求或重计算建议用 `create_promise` 异步返回，避免卡顿界面。
- **事件推送无需手动切线程**：`emit_event` 采用异步入队投递，可在异步任务或插件状态更新中放心调用。
- **通用系统能力直接复用**：窗口拖拽、标题修改、最大化/全屏、退出和系统剪贴板均已内置在 `@momoyu-ink/kit` 中，无需重复编写插件封装，详见 [UI 组件库（Kit）](/customize/kit-ui/) 与 [系统 API](/engine-api/system/)。
