# Agent Roookie - 前端智能体开发学习仓库

基于《跟月影学前端智能体开发》课程的实践项目仓库。

## 项目结构

```
agent-rookie/
├── apps/
│   ├── lesson1-10/      # 基础入门篇 (01-10章)
│   ├── lesson11-20/     # 框架与项目实战篇
│   ├── lesson21-30/     # 多轮对话与交互篇
│   └── ...
├── packages/            # 共享包 (可选)
└── pnpm-workspace.yaml
```

## 快速开始

### 安装依赖

```bash
# 安装 pnpm (如果没有)
npm install -g pnpm

# 安装所有依赖
pnpm install
```

### 开发

```bash
# 启动 lesson1-10 项目
pnpm dev:lesson1-10

# 启动所有项目
pnpm dev
```

### 添加新项目

```bash
# 1. 创建新项目目录
mkdir apps/lesson11-20

# 2. 在新目录中初始化项目
cd apps/lesson11-20
pnpm create vite . --template vue-ts

# 3. 修改 package.json 的 name 为 @agent-rookie/lesson11-20

# 4. 回到根目录安装依赖
cd ../..
pnpm install
```

## 课程章节

| 篇 | 章节 | 内容 |
|----|------|------|
| 基础入门 | 01-10 | API调用、提示词工程、Coze入门 |
| 框架实战 | 11-20 | Ling框架、项目实战 |
| 对话交互 | 21-30 | 多轮对话、记忆系统 |
| 智能体部署 | 31-39 | MCP、RAG、本地部署 |
