# AI Brain Trust - 智能会议系统

基于多Agent协作的智能会议系统，模拟专家顾问团讨论决策过程。

## 项目结构

```
ai-brain-trust/
├── backend/                 # NestJS 后端
│   ├── src/
│   │   ├── modules/        # 业务模块
│   │   │   ├── meeting/   # 会议管理
│   │   │   ├── agent/     # 角色管理
│   │   │   ├── discussion/# 讨论引擎
│   │   │   ├── referee/   # 裁判系统
│   │   │   ├── voting/    # 投票决策
│   │   │   ├── export/    # 导出系统
│   │   │   └── auth/      # 认证授权
│   │   ├── prisma/        # 数据库服务
│   │   └── websocket/      # WebSocket服务
│   └── prisma/
│       └── schema.prisma  # 数据模型
│
└── frontend/               # React 前端
    └── src/
        ├── components/     # UI组件
        ├── pages/         # 页面
        ├── services/      # API服务
        └── stores/       # Zustand状态管理
```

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

## 核心功能

- **会议管理**: 创建、配置、启动、暂停、结束会议
- **角色管理**: 预设专家库、自定义角色、影子挑战者
- **讨论引擎**: 物理隔离记忆、分支推演、共识计算
- **裁判系统**: 权柄分配、发言调度、流程控制
- **投票决策**: 置信度打分、一票否决、风险识别
- **报告导出**: Markdown报告、Open Claw JSON

## 技术栈

| 层级 | 技术 |
|------|------|
| 前端 | React 18 + TypeScript + Vite + TailwindCSS + Zustand |
| 后端 | Node.js + NestJS + TypeScript + Prisma |
| 数据库 | PostgreSQL + Redis |
| AI | LangChain + OpenAI/Claude API |

## 设计规范

采用 Glassmorphism 毛玻璃设计风格：
- 背景渐变动画
- 半透明面板
- 圆角设计
- 微妙阴影

配色方案参考 `E:/桌面/skills/style.html`

## 许可证

MIT
