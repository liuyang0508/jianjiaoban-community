# 话题圈 & 社区相册 设计文档

## 背景

84期尖角班二组社区网络平台已完成成员展示功能。现需新增两个社区互动功能：
1. **话题圈** — 成员发帖、评论、分享话题
2. **社区相册** — 图片上传、浏览、下载，支持相册分组和时间线视图

## 技术选型

- **后端**: Python FastAPI + SQLite
- **前端**: 复用现有 React + Vite + Tailwind CSS + Framer Motion 技术栈
- **部署**: Docker Compose（frontend + backend 两个容器）

选择 FastAPI 的理由：自动生成 API 文档、原生文件上传支持、异步性能好、代码简洁。
选择 SQLite 的理由：零配置、单文件数据库、9 人团队规模完全够用。

## 项目结构

```
jianjiaoban/
├── docker-compose.yml
├── backend/
│   ├── Dockerfile
│   ├── requirements.txt
│   ├── main.py                 # FastAPI 入口，CORS，挂载路由
│   ├── database.py             # SQLite 连接，建表
│   ├── models.py               # Pydantic 请求/响应模型
│   ├── routers/
│   │   ├── topics.py           # 话题圈 API
│   │   ├── albums.py           # 社区相册 API
│   │   └── members.py          # 成员数据 API
│   ├── uploads/                # 上传图片存储
│   └── data/
│       └── data.db             # SQLite 数据库
├── frontend/
│   ├── Dockerfile              # 多阶段：Node build → Nginx 托管 + 反代
│   ├── nginx.conf              # Nginx 配置（静态文件 + /api 反代）
│   ├── index.html
│   ├── package.json
│   ├── vite.config.js
│   ├── public/
│   │   └── avatars/
│   └── src/
│       ├── App.jsx
│       ├── main.jsx
│       ├── index.css
│       ├── data/
│       │   └── members.json
│       ├── context/
│       │   └── ThemeContext.jsx
│       └── components/
│           ├── Header.jsx          # 修改：加导航 Tab
│           ├── TopicCircle.jsx     # 新增：话题圈主页
│           ├── TopicDetail.jsx     # 新增：话题详情+评论
│           ├── AlbumGallery.jsx    # 新增：相册列表+时间线
│           ├── PhotoGrid.jsx       # 新增：照片网格
│           ├── PhotoViewer.jsx     # 新增：灯箱浏览器
│           ├── MemberSelector.jsx  # 新增：身份选择下拉
│           └── ...existing...
```

## 数据库设计

### topics 话题表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增 ID |
| title | TEXT NOT NULL | 话题标题 |
| content | TEXT NOT NULL | 话题内容 |
| author_id | TEXT NOT NULL | 发帖人 member id |
| created_at | DATETIME | 创建时间 |
| updated_at | DATETIME | 更新时间 |

### comments 评论表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增 ID |
| topic_id | INTEGER FK | 所属话题 |
| content | TEXT NOT NULL | 评论内容 |
| author_id | TEXT NOT NULL | 评论人 member id |
| created_at | DATETIME | 创建时间 |

### albums 相册表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增 ID |
| name | TEXT NOT NULL | 相册名称 |
| description | TEXT | 相册描述 |
| cover_photo | TEXT | 封面图片路径 |
| created_by | TEXT NOT NULL | 创建者 member id |
| created_at | DATETIME | 创建时间 |

### photos 照片表

| 字段 | 类型 | 说明 |
|------|------|------|
| id | INTEGER PK | 自增 ID |
| album_id | INTEGER FK | 所属相册 |
| filename | TEXT NOT NULL | 存储文件名（UUID） |
| original_name | TEXT | 原始文件名 |
| description | TEXT | 照片描述 |
| uploaded_by | TEXT NOT NULL | 上传者 member id |
| created_at | DATETIME | 创建时间 |

## API 设计

### 成员

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/members | 获取所有成员列表 |

### 话题圈

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/topics | 话题列表（分页，含评论数） |
| POST | /api/topics | 创建话题 |
| GET | /api/topics/{id} | 话题详情（含评论列表） |
| DELETE | /api/topics/{id} | 删除话题（仅作者） |
| POST | /api/topics/{id}/comments | 添加评论 |
| DELETE | /api/comments/{id} | 删除评论（仅作者） |

### 社区相册

| 方法 | 路径 | 说明 |
|------|------|------|
| GET | /api/albums | 相册列表（含照片数） |
| POST | /api/albums | 创建相册 |
| GET | /api/albums/{id} | 相册详情（含照片列表） |
| DELETE | /api/albums/{id} | 删除相册（仅创建者） |
| GET | /api/photos | 全部照片时间线（分页） |
| POST | /api/albums/{id}/photos | 上传照片到相册（支持多张） |
| GET | /api/photos/{id}/download | 下载原图 |
| DELETE | /api/photos/{id} | 删除照片（仅上传者） |

## 前端交互设计

### 导航

Header 新增 3 个 Tab：`成员展示` | `话题圈` | `社区相册`。点击切换内容区域，当前 Tab 高亮带下划线动画。

### 话题圈

- **列表页**: 卡片式布局，每张卡片显示标题、内容预览（截断）、作者头像+名字、发布时间、评论数气泡
- **发帖**: 右下角浮动按钮，点击弹出 Modal 表单（MemberSelector 选身份 + 标题 + 内容）
- **详情**: 点击卡片展开为 Modal，完整内容 + 评论列表 + 底部评论输入框
- **删除**: 作者本人在自己的帖子/评论上看到删除按钮

### 社区相册

- **相册列表**: 网格卡片布局，封面图 + 名称 + 照片数。右上角"创建相册"按钮
- **全部照片 Tab**: 切换到时间线视图，按日期分组，瀑布流/网格展示
- **创建相册**: Modal 表单（MemberSelector + 名称 + 描述）
- **相册详情**: 照片网格，顶部"上传照片"按钮，拖拽或点击上传，支持多张
- **照片浏览**: 点击照片打开 Lightbox 灯箱，左右键切换，下载按钮
- **身份选择**: MemberSelector 公用组件，下拉选择"我是谁"，选择后 localStorage 记住

### 用户身份

不做登录系统。使用 MemberSelector 下拉选择身份，localStorage 记住上次选择。发帖/评论/上传时携带 author_id。

## Docker 部署

### frontend/Dockerfile（多阶段构建）

- Stage 1: `node` 镜像，`npm install` + `npm run build`
- Stage 2: `nginx:alpine` 镜像，复制 dist/ 到 nginx html 目录，复制 nginx.conf

### backend/Dockerfile

- 基于 `python:3.12-slim`
- 安装 requirements.txt
- uvicorn 启动 FastAPI

### docker-compose.yml

- `backend` 服务：构建 backend/，挂载 volumes 持久化 uploads/ 和 data/
- `frontend` 服务：构建 frontend/，暴露 80 端口，nginx.conf 反代 /api → backend:8000

### nginx.conf

- `location /api/` → `proxy_pass http://backend:8000/api/`
- `location /uploads/` → `proxy_pass http://backend:8000/uploads/`
- `location /` → 静态文件 + `try_files $uri /index.html`（SPA 支持）
