# AI Brain Trust - 智能多Agent会议系统

<p align="center">
  <img src="https://img.shields.io/badge/React-18-blue?style=flat-square&logo=react" alt="React">
  <img src="https://img.shields.io/badge/NestJS-10-red?style=flat-square&logo=nestjs" alt="NestJS">
  <img src="https://img.shields.io/badge/TypeScript-5.3-blue?style=flat-square&logo=typescript" alt="TypeScript">
  <img src="https://img.shields.io/badge/PostgreSQL-14+-blue?style=flat-square&logo=postgresql" alt="PostgreSQL">
  <img src="https://img.shields.io/badge/License-MIT-green?style=flat-square" alt="License">
</p>

## 项目简介

**AI Brain Trust（AI智囊团）** 是一个基于多Agent协作的智能会议系统，模拟专家顾问团讨论决策过程。该系统通过引入多个具有不同专业背景、性格特征和思维方式的AI Agent，模拟真实世界中专家团队的问题解决和决策制定流程。

### 核心特性

- **多Agent协作**: 多个AI专家角色同时参与讨论，每个角色拥有独立的记忆和思维模式
- **物理隔离记忆**: Agent之间记忆空间完全隔离，仅共享公共对话框，确保观点多样性
- **分支推演**: 支持Git-like Forking机制，可同时探索多个解决方案
- **裁判系统**: 主裁判Agent负责调度发言权柄，控制讨论流程
- **投票决策**: 置信度打分机制，识别风险点和潜在问题
- **实时交互**: WebSocket支持实时消息推送和流式响应

## 系统架构

```
┌─────────────────────────────────────────────────────────────────────────────┐
│                           终端接入层 (Presentation Layer)                   │
├─────────────────────────────────────────────────────────────────────────────┤
│  ┌──────────────┐  ┌──────────────┐  ┌─────────────────────────────────────┐│
│  │   PC端Web    │  │  移动端Web   │  │         Open Claw API              ││
│  │  React应用   │  │   PWA        │  │      (RESTful + WebSocket)         ││
│  └──────────────┘  └──────────────┘  └─────────────────────────────────────┘│
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                         业务服务层 (Business Service Layer)                 │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐             │
│  │  会议管理服务    │  │  角色管理服务    │  │  讨论引擎服务    │             │
│  │ Meeting Service │  │  Agent Service  │  │ Discussion Svc  │             │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘             │
│                                                                             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐             │
│  │  裁判系统服务    │  │  投票决策服务    │  │  导出系统服务    │             │
│  │  Referee Svc    │  │  Voting Service │  │  Export Service │             │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          AI智能体层 (AI Agent Layer)                        │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────┐ ┌─────────────┐ ┌─────────────┐ ┌─────────────────────────┐│
│  │ 主裁判Agent │ │ 专家Agent群 │ │ 影子挑战者   │ │   事实检查员Agent        ││
│  │  Referee    │ │  Experts    │ │ Challenger  │ │   Fact Checker          ││
│  └─────────────┘ └─────────────┘ └─────────────┘ └─────────────────────────┘│
│                                                                             │
│  ┌─────────────────────────────────────────────────────────────────────────┐│
│  │                    LLM编排调度器 (LLM Orchestrator)                      ││
│  │  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐  ┌─────────┐       ││
│  │  │ Prompt  │  │ Context │  │ Memory  │  │ Tool    │  │ Response│       ││
│  │  │ Manager │  │ Builder │  │ Manager │  │ Router  │  │ Parser  │       ││
│  │  └─────────┘  └─────────┘  └─────────┘  └─────────┘  └─────────┘       ││
│  └─────────────────────────────────────────────────────────────────────────┘│
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
                                      │
                                      ▼
┌─────────────────────────────────────────────────────────────────────────────┐
│                          数据存储层 (Data Storage Layer)                    │
├─────────────────────────────────────────────────────────────────────────────┤
│                                                                             │
│  ┌─────────────────┐  ┌─────────────────┐  ┌─────────────────┐             │
│  │   PostgreSQL    │  │     Redis       │  │   向量数据库     │             │
│  │  (关系型数据)    │  │  (缓存/会话)     │  │  (记忆存储)      │             │
│  │  会议/用户/配置  │  │  实时状态/锁     │  │   Pinecone      │             │
│  └─────────────────┘  └─────────────────┘  └─────────────────┘             │
│                                                                             │
└─────────────────────────────────────────────────────────────────────────────┘
```

## 项目结构

```
ai-brain-trust/
├── backend/                 # NestJS 后端
│   ├── src/
│   │   ├── modules/        # 业务模块
│   │   │   ├── meeting/   # 会议管理 - 会议生命周期、状态机
│   │   │   ├── agent/     # 角色管理 - Agent模板、角色配置
│   │   │   ├── discussion/# 讨论引擎 - 消息流、分支推演
│   │   │   ├── referee/   # 裁判系统 - 权柄分配、流程控制
│   │   │   ├── voting/    # 投票决策 - 置信度打分、共识计算
│   │   │   ├── export/    # 导出系统 - Markdown报告、Open Claw
│   │   │   └── auth/      # 认证授权 - JWT认证
│   │   ├── prisma/        # 数据库服务
│   │   └── websocket/      # WebSocket实时通信
│   │
│   └── prisma/
│       └── schema.prisma  # 数据模型
│
└── frontend/               # React 前端
    └── src/
        ├── components/     # UI组件
        │   └── layout/    # 布局组件
        ├── pages/         # 页面
        │   ├── Dashboard.tsx      # 仪表盘
        │   ├── MeetingList.tsx     # 会议列表
        │   ├── MeetingDetail.tsx  # 会议详情
        │   ├── CreateMeeting.tsx   # 创建会议
        │   ├── ExpertLibrary.tsx   # 专家库
        │   ├── Settings.tsx       # 设置
        │   └── Login.tsx          # 登录
        ├── services/      # API服务
        ├── stores/        # Zustand状态管理
        └── test/          # 测试文件
```

## 核心功能

### 1. 会议管理 (Meeting Management)

- **创建会议**: 设置主题、需求描述、资源边界约束（预算、时间、技术栈）
- **状态管理**: 完整的会议生命周期（初始化 → 准备 → 进行中 → 暂停 → 完成 → 归档）
- **分支推演**: 支持创建对话分支，进行多线方案推演

### 2. 角色管理 (Agent Management)

| 角色类型 | 说明 | 功能 |
|---------|------|------|
| 主裁判 (Referee) | 调度权柄，控制讨论流程 | 发言调度、阶段转换 |
| 领域专家 (Expert) | 各专业背景的AI Agent | 参与讨论、提供专业意见 |
| 影子挑战者 (Shadow) | 建设性挑战者 | 质疑共识、识别风险 |
| 事实检查员 (Fact Checker) | 验证事实陈述 | 多源验证、争议标记 |

- **预设专家库**: 预定义多种专家角色（CTO、CFO、架构师、DBA等）
- **自定义角色**: 支持用户创建和管理自定义Agent角色
- **记忆隔离**: 每个Agent拥有独立的私有记忆空间

### 3. 讨论引擎 (Discussion Engine)

- **物理隔离记忆**: Agent只能访问公共对话框 + 自己的私有记忆
- **发言调度**: 基于权柄机制的发言顺序控制
- **共识计算**: 实时计算观点重合度，生成共识热力图
- **消息编辑**: 支持"上帝之手" - 人类编辑AI生成的消息

### 4. 裁判系统 (Referee System)

```
权柄分配状态机:
┌──────────┐     发言请求      ┌──────────┐
│  空闲态   │ ───────────────→ │  排队态   │
│  IDLE    │                  │ QUEUED   │
└──────────┘                  └────┬─────┘
     ▲                             │
     │ 释放权柄                    │ 裁判分配
     │                             ▼
┌──────────┐                  ┌──────────┐
│  完成态   │ ←─────────────── │  发言态   │
│ COMPLETED│    发言结束       │ SPEAKING │
└──────────┘                  └────┬─────┘
                                   │
                                   │ 超时/完成
                                   ▼
                              ┌──────────┐
                              │  休眠态   │
                              │ DORMANT  │
                              └──────────┘
```

### 5. 投票决策 (Voting & Decision)

- **置信度打分**: 每个Agent对议题给出1-100分及理由
- **一票否决**: 超过50% Agent认为有风险时触发
- **风险识别**: 自动收集和归类风险点
- **强制收敛**: 架构人可强制做出最终决策

### 6. 报告导出 (Export)

- **Markdown报告**: 结构化会议报告
- **Open Claw格式**: 标准JSON输出，支持Jira、飞书等集成
- **Webhook**: 支持自定义回调推送

## 技术栈

| 层级 | 技术 | 说明 |
|------|------|------|
| **前端** | React 18 + TypeScript | UI框架 |
| | Vite | 构建工具 |
| | TailwindCSS | 样式框架 |
| | Zustand | 状态管理 |
| | Socket.io Client | WebSocket客户端 |
| **后端** | Node.js + NestJS | 服务端框架 |
| | TypeScript | 开发语言 |
| | Prisma | ORM框架 |
| | Socket.io | WebSocket服务 |
| **数据库** | PostgreSQL 14+ | 主数据库 |
| | Redis 7+ | 缓存/会话 |
| **AI** | LangChain | Agent框架 |
| | OpenAI/Claude API | LLM服务 |

## 快速开始

### 前置要求

- Node.js 18+
- PostgreSQL 14+
- Redis 7+

### 后端启动

```bash
cd backend

# 安装依赖
npm install

# 复制环境变量
cp .env.example .env
# 编辑 .env 配置数据库连接

# 生成 Prisma Client
npm run prisma:generate

# 启动数据库迁移
npm run prisma:migrate

# 启动开发服务器
npm run start:dev
```

### 前端启动

```bash
cd frontend

# 安装依赖
npm install

# 启动开发服务器
npm run dev
```

### 访问

- 前端: http://localhost:5173
- 后端API: http://localhost:3000
- API文档: http://localhost:3000/api/docs

## 数据模型

### 核心实体关系

```
┌─────────────┐         ┌─────────────┐         ┌─────────────┐
│    User     │◄────────┤   Meeting   ├────────►│    Role     │
│   (用户)    │  1:N    │   (会议)    │  1:N    │   (角色)    │
└─────────────┘         └──────┬──────┘         └─────────────┘
                              │
              ┌───────────────┼───────────────┐
              ▼               ▼               ▼
      ┌─────────────┐ ┌─────────────┐ ┌─────────────┐
      │   Message  │ │    Vote     │ │   Report   │
      │   (消息)   │ │   (投票)    │ │   (报告)   │
      └─────────────┘ └─────────────┘ └─────────────┘
```

### 会议状态流转

```
preparing → running → paused → completed → archived
    │          │          │
    └──────────┴──────────┘ (可恢复)
```

## 设计规范

### UI设计

采用 **Glassmorphism（毛玻璃）** 设计风格：
- 背景渐变动画
- 半透明面板
- 圆角设计
- 微妙阴影

### 代码规范

- ESLint + Prettier 代码规范
- TypeScript 严格模式
- 单元测试覆盖率 > 80%

## 贡献指南

欢迎提交 Pull Request 或 Issue！

1. Fork 本仓库
2. 创建特性分支 (`git checkout -b feature/amazing-feature`)
3. 提交更改 (`git commit -m 'Add amazing feature'`)
4. 推送分支 (`git push origin feature/amazing-feature`)
5. 打开 Pull Request

### Git 配置说明

> 如果遇到 GitHub 连接问题，请先运行初始化脚本：

```bash
# 方式1: 运行初始化脚本
.\scripts\install-git-config.bat

# 方式2: 手动配置
git config --global http.sslbackend openssl
git config --global http.postBuffer 524288000
git config --global http.lowSpeedLimit 1000
git config --global http.lowSpeedTime 60

# 方式3: 使用推送脚本 (Windows)
.\scripts\git-push.bat

# 方式4: 使用推送脚本 (PowerShell)
powershell -ExecutionPolicy Bypass -File .\scripts\git-push.ps1
```

**常见问题：**
- `schannel` 错误 → 使用 `openssl` 后端
- 连接超时 → 增加 `lowSpeedTime`
- 大文件推送失败 → 增加 `postBuffer`

## 许可证

MIT License - 查看 [LICENSE](LICENSE) 文件了解详情

## 相关链接

- [GitHub 仓库](https://github.com/HZC20030712/ai-brain-trust)
- [顶层设计文档](./docs顶层设计文档/)
- [API 接口文档](./docs/接口契约.md)

---

<p align="center">Made with ❤️ by AI Brain Trust Team</p>
