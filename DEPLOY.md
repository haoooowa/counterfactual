# 部署指南 — Counterfactual 反事实推理引擎

## 部署架构

```
用户浏览器 → 云服务器 (Docker) → FastAPI:8000
                                  ├── /api/*    后端 API
                                  └── /*        前端 SPA (React)
```

单个 Docker 容器即包含前后端全部服务，架构极简。

---

## 方案一：阿里云 ECS 部署（推荐）

### 1. 购买服务器

- 登录 [阿里云 ECS](https://ecs.console.aliyun.com/)
- 配置建议（入门级就够用）：
  - **实例规格**：2 vCPU / 4 GB 内存（共享型 s6 或突发性能 t6）
  - **系统盘**：40 GB ESSD
  - **操作系统**：Ubuntu 22.04 LTS
  - **带宽**：按量付费 1-5 Mbps
- 在安全组中开放端口：**8000**（以及 22 用于 SSH、443/80 如果后续配域名）

### 2. 连接服务器并安装 Docker

```bash
ssh root@<你的服务器公网IP>

# 安装 Docker（Ubuntu）
curl -fsSL https://get.docker.com | sh
systemctl enable docker
systemctl start docker
docker --version  # 验证安装
```

### 3. 上传项目

**方式 A：从本机直接上传（推荐）**

在本机 PowerShell 中：
```powershell
# 压缩项目（排除 node_modules 等）
cd C:\Users\123456\counterfactual
tar -czf counterfactual.tar.gz --exclude=node_modules --exclude=__pycache__ --exclude=frontend/dist --exclude=backend/static --exclude=.git --exclude=*.db .
scp counterfactual.tar.gz root@<服务器IP>:~/
```

然后 SSH 到服务器解压：
```bash
ssh root@<服务器IP>
mkdir -p ~/counterfactual
tar -xzf counterfactual.tar.gz -C ~/counterfactual
cd ~/counterfactual
```

**方式 B：使用 Git**

如果已将项目推送到 GitHub/Gitee：
```bash
git clone <你的仓库地址> ~/counterfactual
cd ~/counterfactual
```

### 4. 构建并运行

```bash
cd ~/counterfactual

# 设置 API Key 并启动
export ANTHROPIC_API_KEY="sk-ant-api03-你的key"
docker compose up -d --build

# 查看运行状态
docker compose logs -f
```

构建约需 3-5 分钟（首次）。完成后访问 `http://<服务器公网IP>:8000`。

### 5. 验证

```bash
# 检查容器状态
docker compose ps

# 测试 API
curl http://localhost:8000/api/health
# → {"status":"ok"}

# 测试前端
curl http://localhost:8000/
# → <!doctype html>...
```

---

## 方案二：腾讯云轻量应用服务器部署

类似阿里云，流程完全一致：

1. [腾讯云轻量应用服务器](https://cloud.tencent.com/product/lighthouse) → 购买（2C4G 入门款）
2. 防火墙开放 **8000** 端口
3. SSH 连接后，同方案一第 2-5 步

---

## 方案三：Railway（免费额度，无需服务器）

如果暂时不想买服务器，Railway 提供免费额度：

```bash
# 安装 Railway CLI
npm i -g @railway/cli

cd ~/counterfactual
railway login
railway init

# 设置环境变量
railway variables set ANTHROPIC_API_KEY=sk-ant-api03-xxx

# 部署
railway up
```

Railway 会自动检测 Dockerfile 并构建部署，提供一个 `xxx.up.railway.app` 域名。

---

## 配置域名 + HTTPS（可选，有域名后）

### 使用 Nginx 反向代理

在服务器上：
```bash
apt install -y nginx certbot python3-certbot-nginx
```

创建 Nginx 配置 `/etc/nginx/sites-available/counterfactual`：
```nginx
server {
    listen 80;
    server_name 你的域名.com;

    location / {
        proxy_pass http://127.0.0.1:8000;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        proxy_set_header X-Forwarded-For $proxy_add_x_forwarded_for;
        proxy_set_header X-Forwarded-Proto $scheme;
    }
}
```

启用站点并申请 HTTPS 证书：
```bash
ln -s /etc/nginx/sites-available/counterfactual /etc/nginx/sites-enabled/
nginx -t && systemctl reload nginx
certbot --nginx -d 你的域名.com
```

---

## 维护操作

```bash
# 查看日志
docker compose logs -f counterfactual

# 重启服务
docker compose restart

# 更新代码后重新构建
git pull  # 或用 scp 重新上传
docker compose up -d --build

# 停止服务
docker compose down

# 数据备份（SQLite 数据库在容器内）
docker cp counterfactual:/app/counterfactual.db ./backup.db
```

---

## 环境变量

| 变量 | 必填 | 说明 |
|---|---|---|
| `ANTHROPIC_API_KEY` | ✅ | Claude API 密钥 |
| `PORT` | ❌ | 服务端口，默认 8000 |
