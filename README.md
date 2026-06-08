# Counterfactual 反事实推理引擎

基于 DeepSeek API 的反事实推理引擎，帮助用户探索"如果……会怎样？"的因果推理场景。

## 技术栈

- **后端**: Python FastAPI
- **前端**: React
- **AI**: DeepSeek API
- **部署**: Docker / Docker Compose

## 快速开始

```bash
# 配置 API Key
cp .env.example .env
# 编辑 .env 填入 DEEPSEEK_API_KEY

# Docker 部署
docker compose up -d
```

访问 http://localhost:8000

## 部署

支持阿里云 ECS 一键部署，详见 [DEPLOY.md](DEPLOY.md)
