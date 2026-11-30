---
title: 快速开始
sidebar:
  order: 2
---

在本章节中，你将快速了解如何使用官方提供的标准框架来构建一个简单的视觉小说。推荐优先使用官方桌面端开发工具来创建和管理项目，也可以按传统命令行方式手动配置。

## 使用开发工具（推荐）

**末语开发工具（`moyu-devtool`）** 是末语引擎官方提供的桌面端开发伴侣，将项目创建、环境与引擎管理、实时调试预览和跨平台打包集成在一个轻量级界面中。

![末语开发工具界面](../../../assets/devtool.jpg)

与手动操作命令行相比，使用开发工具有以下优势：

- **可视化操作，易于上手**：新建项目、下载或切换引擎版本、调整项目配置、启动预览和打包发布都可以在界面中直观完成，无需记忆命令参数。
- **一键安装依赖与环境**：自动准备 Node.js、Yarn、项目依赖以及引擎本体，避免手动配置环境带来的兼容问题。
- **自然融入 IDE 与 AI 工作流**：项目仍是标准的本地前端与剧本工程，支持一键在 VS Code、Cursor 等常用编辑器中打开；同时内置 MCP 能力，方便与 Claude Code、Codex 等 AI Harness 结合，完成脚本编写、界面开发与自动化调试。

### 快速上手步骤

1. **下载并启动开发工具**：前往[首页](/)下载对应平台版本，或直接获取压缩包解压运行：
   - [Windows (x64)](https://atelier.momoyu.ink/get/latest-devtool?platform=windows-amd64)
   - [macOS (Apple Silicon)](https://atelier.momoyu.ink/get/latest-devtool?platform=macos-aarch64) / [macOS (Intel)](https://atelier.momoyu.ink/get/latest-devtool?platform=macos-amd64)
   - [Linux (x64)](https://atelier.momoyu.ink/get/latest-devtool?platform=linux-amd64) / [Linux (ARM64)](https://atelier.momoyu.ink/get/latest-devtool?platform=linux-aarch64)
2. **新建或打开项目**：在欢迎页点击「新建项目」并选择目录，工具会自动拉取官方标准框架模板，并一键完成依赖与引擎本体的安装。
3. **预览与编辑**：在开发工具中直接启动原生窗口或 Web 预览（均支持热更新），点击「在编辑器中打开」即可在你熟悉的 IDE 或 AI 编程工具中开始创作。

:::tip[什么是框架？]
框架是与引擎本体配套的一个前端工程项目，其提供给开发者标题界面、舞台、存读档、音乐鉴赏等界面组件，内置各种可直接调用的命令实现，并且包含了一个示例剧本。你可以在此基础上进行修改和扩展，来创建属于你自己的视觉小说。
:::

## 传统方式

如果你更习惯纯命令行工作流，或在无图形界面的环境中开发，也可以按以下步骤手动初始化项目。

### 必要准备

在开始之前，请确保你已经安装了以下工具：

- [Node.js](https://nodejs.org/)（建议使用最新的 LTS 版本）
- [Git](https://git-scm.com/)（用于克隆项目模板，非必需）

### 安装标准框架

我们提供了一个官方的标准框架，包含了基本的文件结构和示例代码。你可以通过以下命令克隆这个框架：

```bash
# Git 需要开启 LFS 支持
git clone https://github.com/DeepSpaceMill/framework.git my-vn-project
```

如果你不想使用 Git，也可以直接从 GitHub 上下载 ZIP 文件并解压到你硬盘上的任意位置。

**准备 Node.js 和 Yarn**

- Node.js 需要 `22.20` 或更高版本，你可以在[Node.js 官网](https://nodejs.org/zh-cn/download)下载并安装。
- 这个项目使用 Yarn 4。第一次在新机器上运行时，先启用 Corepack：

```bash
corepack enable
yarn
```

然后，进入项目目录并安装依赖：

```bash
cd my-vn-project
yarn install
```

### 安装和更新引擎本体

当前我们只下载并安装了框架的代码，但引擎本体是一个独立的程序，需要单独安装。
你可以通过以下命令来安装引擎：

```bash
yarn run engine:update
```

这一命令用于从远端服务器获取最新的引擎版本，并将其安装到你的项目中。请确保在运行此命令之前已经连接到互联网。

### 开发和预览

安装完成后，你可以通过以下命令启动开发服务器：

```bash
yarn run dev
```

之后，开启一个**新的控制台窗口**：

如果你想要使用本地程序来预览你的视觉小说，可以运行以下命令：

```bash
yarn run engine:native
```

如果你更喜欢在浏览器中预览，可以运行：

```bash
yarn run engine:web
```

二者均支持热更新，这意味着你在编辑代码时，预览窗口会自动无刷新更新以显示最新的更改。

## 下一步

现在你已经成功安装了引擎并启动了开发环境，下一步你将了解如何放置自己的资源文件，并编写自己的剧本。
