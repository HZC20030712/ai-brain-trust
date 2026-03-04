# AI Brain Trust - 测试指南

## 测试概述

本项目包含完整的测试体系，覆盖单元测试、集成测试和端到端测试。

## 测试技术栈

| 类型 | 框架 | 配置文件 |
|------|------|----------|
| 单元测试 | Jest | `jest.config.js` |
| 集成测试 | Jest + Supertest | `test/jest-e2e.json` |
| 前端单元测试 | Vitest | `vitest.config.ts` |
| E2E测试 | Playwright | `playwright.config.ts` |

## 后端测试

### 运行测试

```bash
cd backend

# 安装依赖
npm install

# 运行单元测试
npm test

# 运行测试并生成覆盖率报告
npm run test:cov

# 运行E2E测试
npm run test:e2e

# 监听模式（开发时）
npm run test:watch
```

### 测试文件结构

```
backend/
├── src/
│   └── modules/
│       ├── meeting/
│       │   └── meeting.service.spec.ts    # 会议服务测试
│       ├── agent/
│       │   └── agent.service.spec.ts       # 角色服务测试
│       ├── discussion/
│       │   └── discussion.service.spec.ts  # 讨论服务测试
│       ├── voting/
│       │   └── voting.service.spec.ts      # 投票服务测试
│       └── auth/
│           └── auth.service.spec.ts         # 认证服务测试
├── test/
│   ├── app.e2e-spec.ts                     # E2E测试
│   └── jest-e2e.json                      # E2E配置
```

### 测试覆盖范围

- **MeetingService**: 创建、查询、更新、状态流转、分支管理
- **AgentService**: 模板管理、角色分配、专家库
- **DiscussionService**: 消息管理、共识计算
- **VotingService**: 投票、结果计算、一票否决
- **AuthService**: 注册、登录、令牌验证

## 前端测试

### 运行测试

```bash
cd frontend

# 安装依赖
npm install

# 运行单元测试
npm test

# 监听模式
npm run test:watch

# 覆盖率报告
npm run test:coverage

# E2E测试
npm run test:e2e

# E2E UI模式
npm run test:e2e:ui
```

### 测试文件结构

```
frontend/
├── src/
│   ├── pages/
│   │   ├── Login.test.tsx         # 登录页面测试
│   │   ├── Dashboard.test.tsx    # 仪表盘测试
│   │   └── MeetingList.test.tsx  # 会议列表测试
│   └── test/
│       ├── setup.ts               # 测试环境配置
│       └── mocks.ts               # Mock数据
├── e2e/
│   └── app.spec.ts                # E2E测试用例
├── vitest.config.ts
└── playwright.config.ts
```

### 测试覆盖范围

- **组件渲染**: 验证UI组件正确渲染
- **用户交互**: 表单提交、按钮点击、导航
- **状态管理**: Zustand store测试
- **API集成**: Mock API响应
- **E2E场景**: 完整用户流程

## 覆盖率要求

- **单元测试覆盖率**: > 70%
- **集成测试覆盖率**: > 60%
- **关键路径E2E**: 100%

## CI/CD集成

测试在以下情况自动运行：
- Pull Request 创建/更新
- Merge到main分支
- 定时任务（每日）

### GitHub Actions示例

```yaml
name: Test

on: [push, pull_request]

jobs:
  test:
    runs-on: ubuntu-latest
    steps:
      - uses: actions/checkout@v3
      - name: Backend tests
        run: |
          cd backend
          npm install
          npm test
      - name: Frontend tests
        run: |
          cd frontend
          npm install
          npm test
      - name: E2E tests
        run: |
          cd frontend
          npm install
          npm run test:e2e
```

## 测试数据

Mock数据定义在 `frontend/src/test/mocks.ts`：
- `mockMeetings`: 模拟会议数据
- `mockRoles`: 模拟角色数据
- `mockMessages`: 模拟消息数据
- `mockConsensus`: 模拟共识数据
