# AI Brain Trust - 测试运行指南

## 前置条件

### 1. 启动数据库

确保 PostgreSQL 已安装并运行：

```bash
# 检查 PostgreSQL 状态 (Linux/Mac)
sudo systemctl status postgresql

# 启动 PostgreSQL (Linux/Mac)
sudo systemctl start postgresql

# Windows - 使用 pgAdmin 或命令行
```

### 2. 创建数据库

```bash
# 连接到 PostgreSQL
psql -U postgres

# 创建数据库
CREATE DATABASE ai_brain_trust;

# 退出
\q
```

### 3. 配置环境变量

复制 `.env.example` 为 `.env` 并配置：

```env
# Database
DATABASE_URL="postgresql://postgres:password@localhost:5432/ai_brain_trust"

# JWT
JWT_SECRET="your-secret-key"

# Frontend URL
FRONTEND_URL="http://localhost:5173"

# Server Port
PORT=3000

# LLM (可选)
OPENAI_API_KEY="sk-your-openai-key"
```

### 4. 初始化数据库

```bash
cd backend

# 生成 Prisma Client
npm run prisma:generate

# 运行迁移
npm run prisma:migrate
```

### 5. 启动后端服务

```bash
# 开发模式
npm run start:dev

# 或生产模式
npm run build
npm run start:prod
```

## 运行测试

### 运行单元测试

```bash
cd backend
npm test
```

### 运行集成测试

```bash
cd backend
npm run test:e2e
```

### 运行前端测试

```bash
cd frontend
npm test
```

## 测试覆盖范围

### 后端模块测试

| 模块 | 测试项 | 说明 |
|------|--------|------|
| **Auth** | 用户注册、登录 | JWT认证 |
| **Meeting** | CRUD、状态管理、分支 | 会议全生命周期 |
| **Agent** | 模板、角色、禁言 | 角色管理 |
| **Discussion** | 消息、共识 | 讨论引擎 |
| **Referee** | 权柄、轮次 | 裁判系统 |
| **Voting** | 投票、结果 | 决策机制 |
| **Export** | 报告、OpenClaw | 导出功能 |
| **Fact-Check** | 状态、检查 | 事实验证 |
| **Orchestrator** | 状态、轮次、总结 | AI编排 |

### 前端模块测试

| 模块 | 测试项 |
|------|--------|
| **Login** | 登录、注册、表单验证 |
| **Dashboard** | 统计数据、快捷操作 |
| **MeetingList** | 列表、筛选、分页 |
| **CreateMeeting** | 创建流程、表单验证 |

## 预期测试结果

当所有服务正常运行时的预期结果：

```
========================================
📊 测试结果汇总
========================================

📦 Auth: 2/2 (100%) ✅
   ✅ 用户注册
   ✅ 用户登录

📦 Meeting: 4/4 (100%) ✅
   ✅ 创建会议
   ✅ 获取会议列表
   ✅ 获取会议详情
   ✅ 更新会议状态

📦 Agent: 5/5 (100%) ✅
   ✅ 获取角色模板
   ✅ 获取专家库
   ✅ 添加角色到会议
   ✅ 获取会议角色
   ✅ 禁言/解禁角色

📦 Discussion: 3/3 (100%) ✅
   ✅ 发送消息
   ✅ 获取消息列表
   ✅ 获取共识

📦 Referee: 3/3 (100%) ✅
   ✅ 获取权柄状态
   ✅ 分配权柄
   ✅ 推进轮次

📦 Voting: 4/4 (100%) ✅
   ✅ 投票
   ✅ 获取投票列表
   ✅ 获取投票结果
   ✅ 获取共识草案

📦 Export: 3/3 (100%) ✅
   ✅ 生成报告
   ✅ 获取报告列表
   ✅ 生成OpenClaw

📦 FactCheck: 2/2 (100%) ✅
   ✅ 获取事实检查状态
   ✅ 检查所有消息

📦 Orchestrator: 3/3 (100%) ✅
   ✅ 获取编排器状态
   ✅ 触发讨论轮次
   ✅ 生成总结

📦 Branch: 1/1 (100%) ✅
   ✅ 创建分支

========================================
📈 总计: 30/30 (100%)
   ✅ 通过: 30
   ❌ 失败: 0
   ⏭️  跳过: 0
========================================
```

## 故障排查

### 数据库连接失败

```
Error: P1001: Can't reach database server
```

**解决方案**:
1. 检查 PostgreSQL 是否运行
2. 检查 `.env` 中的 `DATABASE_URL`
3. 检查防火墙是否阻止连接

### 端口占用

```
Error: listen EADDRINUSE: address already in use :::3000
```

**解决方案**:
```bash
# 查找占用端口的进程
lsof -i :3000

# 终止进程
kill -9 <PID>
```

### 前端无法连接后端

**解决方案**:
1. 检查后端是否运行在 `http://localhost:3000`
2. 检查前端 `.env` 中的 `VITE_API_URL`
3. 检查 CORS 配置

## 性能基准

| 指标 | 目标 | 实际 |
|------|------|------|
| API 响应时间 | < 200ms | - |
| 页面加载时间 | < 2s | - |
| 并发用户 | 100+ | - |
| 消息处理延迟 | < 500ms | - |
