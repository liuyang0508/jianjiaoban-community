# 话题圈 & 社区相册 实现计划

> **For Claude:** REQUIRED SUB-SKILL: Use superpowers:executing-plans to implement this plan task-by-task.

**Goal:** 为尖角班社区网络平台新增话题圈（发帖/评论）和社区相册（图片上传/浏览/下载）功能，使用 Python FastAPI 后端 + SQLite 存储，Docker Compose 一键部署。

**Architecture:** 前后端分离。后端 FastAPI 提供 RESTful API，SQLite 存储话题/评论/相册/照片数据，图片存储在服务器文件系统。前端复用现有 React + Tailwind 技术栈，Header 新增 Tab 导航切换三个功能区。Docker Compose 编排 frontend（Nginx）+ backend（uvicorn）两个容器。

**Tech Stack:** Python 3.12, FastAPI, SQLite (aiosqlite), Pydantic, uvicorn, python-multipart | React 18, Vite, Tailwind CSS, Framer Motion, Lucide React | Docker, Nginx

---

## Task 1: 项目结构重组 — 前端移入 frontend/

**Files:**
- Move: 所有前端文件（`index.html`, `package.json`, `vite.config.js`, `src/`, `public/`）→ `frontend/`

**Step 1: 移动前端文件到 frontend/ 子目录**

```bash
cd jianjiaoban
mkdir frontend
# 移动前端相关文件
mv index.html package.json package-lock.json vite.config.js src public frontend/
# 移动 node_modules 如果存在
mv node_modules frontend/ 2>/dev/null || true
```

**Step 2: 验证前端仍可构建**

```bash
cd frontend
npm install
npx vite build
```

Expected: 构建成功，`frontend/dist/` 生成

**Step 3: 提交**

```bash
git add -A
git commit -m "refactor: move frontend files into frontend/ directory"
```

---

## Task 2: 后端项目初始化

**Files:**
- Create: `backend/requirements.txt`
- Create: `backend/main.py`
- Create: `backend/database.py`
- Create: `backend/models.py`
- Create: `backend/routers/__init__.py`

**Step 1: 创建后端目录结构**

```bash
cd jianjiaoban
mkdir -p backend/routers backend/uploads backend/data
touch backend/routers/__init__.py
```

**Step 2: 创建 requirements.txt**

```
# backend/requirements.txt
fastapi>=0.115.0
uvicorn[standard]>=0.34.0
aiosqlite>=0.21.0
python-multipart>=0.0.20
pydantic>=2.10.0
```

**Step 3: 创建 database.py — SQLite 连接和建表**

```python
# backend/database.py
import aiosqlite
import os

DB_PATH = os.path.join(os.path.dirname(__file__), "data", "data.db")

async def get_db():
    db = await aiosqlite.connect(DB_PATH)
    db.row_factory = aiosqlite.Row
    await db.execute("PRAGMA journal_mode=WAL")
    await db.execute("PRAGMA foreign_keys=ON")
    try:
        yield db
    finally:
        await db.close()

async def init_db():
    os.makedirs(os.path.dirname(DB_PATH), exist_ok=True)
    async with aiosqlite.connect(DB_PATH) as db:
        await db.execute("PRAGMA journal_mode=WAL")
        await db.execute("PRAGMA foreign_keys=ON")
        await db.executescript("""
            CREATE TABLE IF NOT EXISTS topics (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                title TEXT NOT NULL,
                content TEXT NOT NULL,
                author_id TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP,
                updated_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS comments (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                topic_id INTEGER NOT NULL REFERENCES topics(id) ON DELETE CASCADE,
                content TEXT NOT NULL,
                author_id TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS albums (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                name TEXT NOT NULL,
                description TEXT DEFAULT '',
                cover_photo TEXT,
                created_by TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );
            CREATE TABLE IF NOT EXISTS photos (
                id INTEGER PRIMARY KEY AUTOINCREMENT,
                album_id INTEGER NOT NULL REFERENCES albums(id) ON DELETE CASCADE,
                filename TEXT NOT NULL,
                original_name TEXT,
                description TEXT DEFAULT '',
                uploaded_by TEXT NOT NULL,
                created_at DATETIME DEFAULT CURRENT_TIMESTAMP
            );
        """)
        await db.commit()
```

**Step 4: 创建 models.py — Pydantic 模型**

```python
# backend/models.py
from pydantic import BaseModel
from datetime import datetime

# --- Topics ---
class TopicCreate(BaseModel):
    title: str
    content: str
    author_id: str

class TopicResponse(BaseModel):
    id: int
    title: str
    content: str
    author_id: str
    created_at: datetime
    updated_at: datetime
    comment_count: int = 0

class TopicDetail(TopicResponse):
    comments: list["CommentResponse"] = []

# --- Comments ---
class CommentCreate(BaseModel):
    content: str
    author_id: str

class CommentResponse(BaseModel):
    id: int
    topic_id: int
    content: str
    author_id: str
    created_at: datetime

# --- Albums ---
class AlbumCreate(BaseModel):
    name: str
    description: str = ""
    created_by: str

class AlbumResponse(BaseModel):
    id: int
    name: str
    description: str
    cover_photo: str | None
    created_by: str
    created_at: datetime
    photo_count: int = 0

class AlbumDetail(AlbumResponse):
    photos: list["PhotoResponse"] = []

# --- Photos ---
class PhotoResponse(BaseModel):
    id: int
    album_id: int
    filename: str
    original_name: str | None
    description: str
    uploaded_by: str
    created_at: datetime
```

**Step 5: 创建 main.py — FastAPI 入口**

```python
# backend/main.py
from contextlib import asynccontextmanager
from fastapi import FastAPI
from fastapi.middleware.cors import CORSMiddleware
from fastapi.staticfiles import StaticFiles
import os

from database import init_db
from routers import topics, albums, members

UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "uploads")

@asynccontextmanager
async def lifespan(app: FastAPI):
    await init_db()
    os.makedirs(UPLOAD_DIR, exist_ok=True)
    yield

app = FastAPI(title="尖角班社区网络 API", lifespan=lifespan)

app.add_middleware(
    CORSMiddleware,
    allow_origins=["*"],
    allow_methods=["*"],
    allow_headers=["*"],
)

app.mount("/uploads", StaticFiles(directory=UPLOAD_DIR), name="uploads")

app.include_router(members.router, prefix="/api")
app.include_router(topics.router, prefix="/api")
app.include_router(albums.router, prefix="/api")
```

**Step 6: 验证后端可启动**

```bash
cd backend
pip install -r requirements.txt
python -c "from main import app; print('OK')"
```

Expected: 输出 OK

**Step 7: 提交**

```bash
git add backend/
git commit -m "feat: initialize FastAPI backend with database schema"
```

---

## Task 3: 后端 API — 成员路由

**Files:**
- Create: `backend/routers/members.py`

**Step 1: 实现成员 API**

从 `frontend/src/data/members.json` 读取成员数据返回。

```python
# backend/routers/members.py
from fastapi import APIRouter
import json
import os

router = APIRouter(tags=["members"])

MEMBERS_JSON = os.path.join(
    os.path.dirname(__file__), "..", "..", "frontend", "src", "data", "members.json"
)

@router.get("/members")
async def get_members():
    with open(MEMBERS_JSON, "r", encoding="utf-8") as f:
        return json.load(f)
```

**Step 2: 测试**

```bash
cd backend
uvicorn main:app --reload &
curl http://localhost:8000/api/members | python -m json.tool | head -20
kill %1
```

Expected: 返回成员 JSON 数组

**Step 3: 提交**

```bash
git add backend/routers/members.py
git commit -m "feat: add members API endpoint"
```

---

## Task 4: 后端 API — 话题圈路由

**Files:**
- Create: `backend/routers/topics.py`

**Step 1: 实现话题 CRUD + 评论**

```python
# backend/routers/topics.py
from fastapi import APIRouter, Depends, HTTPException, Query
import aiosqlite
from database import get_db
from models import TopicCreate, TopicResponse, TopicDetail, CommentCreate, CommentResponse

router = APIRouter(tags=["topics"])

@router.get("/topics", response_model=list[TopicResponse])
async def list_topics(
    page: int = Query(1, ge=1),
    size: int = Query(20, ge=1, le=100),
    db: aiosqlite.Connection = Depends(get_db),
):
    offset = (page - 1) * size
    cursor = await db.execute(
        """SELECT t.*, COUNT(c.id) as comment_count
           FROM topics t LEFT JOIN comments c ON c.topic_id = t.id
           GROUP BY t.id ORDER BY t.created_at DESC LIMIT ? OFFSET ?""",
        (size, offset),
    )
    rows = await cursor.fetchall()
    return [dict(row) for row in rows]

@router.post("/topics", response_model=TopicResponse, status_code=201)
async def create_topic(topic: TopicCreate, db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute(
        "INSERT INTO topics (title, content, author_id) VALUES (?, ?, ?)",
        (topic.title, topic.content, topic.author_id),
    )
    await db.commit()
    row = await (await db.execute(
        "SELECT t.*, 0 as comment_count FROM topics t WHERE t.id = ?", (cursor.lastrowid,)
    )).fetchone()
    return dict(row)

@router.get("/topics/{topic_id}", response_model=TopicDetail)
async def get_topic(topic_id: int, db: aiosqlite.Connection = Depends(get_db)):
    row = await (await db.execute(
        """SELECT t.*, COUNT(c.id) as comment_count
           FROM topics t LEFT JOIN comments c ON c.topic_id = t.id
           WHERE t.id = ? GROUP BY t.id""",
        (topic_id,),
    )).fetchone()
    if not row:
        raise HTTPException(404, "话题不存在")
    topic = dict(row)
    comments = await (await db.execute(
        "SELECT * FROM comments WHERE topic_id = ? ORDER BY created_at ASC", (topic_id,)
    )).fetchall()
    topic["comments"] = [dict(c) for c in comments]
    return topic

@router.delete("/topics/{topic_id}")
async def delete_topic(topic_id: int, author_id: str = Query(...), db: aiosqlite.Connection = Depends(get_db)):
    row = await (await db.execute("SELECT author_id FROM topics WHERE id = ?", (topic_id,))).fetchone()
    if not row:
        raise HTTPException(404, "话题不存在")
    if row["author_id"] != author_id:
        raise HTTPException(403, "只能删除自己的话题")
    await db.execute("DELETE FROM topics WHERE id = ?", (topic_id,))
    await db.commit()
    return {"ok": True}

@router.post("/topics/{topic_id}/comments", response_model=CommentResponse, status_code=201)
async def create_comment(topic_id: int, comment: CommentCreate, db: aiosqlite.Connection = Depends(get_db)):
    exists = await (await db.execute("SELECT id FROM topics WHERE id = ?", (topic_id,))).fetchone()
    if not exists:
        raise HTTPException(404, "话题不存在")
    cursor = await db.execute(
        "INSERT INTO comments (topic_id, content, author_id) VALUES (?, ?, ?)",
        (topic_id, comment.content, comment.author_id),
    )
    await db.commit()
    row = await (await db.execute("SELECT * FROM comments WHERE id = ?", (cursor.lastrowid,))).fetchone()
    return dict(row)

@router.delete("/comments/{comment_id}")
async def delete_comment(comment_id: int, author_id: str = Query(...), db: aiosqlite.Connection = Depends(get_db)):
    row = await (await db.execute("SELECT author_id FROM comments WHERE id = ?", (comment_id,))).fetchone()
    if not row:
        raise HTTPException(404, "评论不存在")
    if row["author_id"] != author_id:
        raise HTTPException(403, "只能删除自己的评论")
    await db.execute("DELETE FROM comments WHERE id = ?", (comment_id,))
    await db.commit()
    return {"ok": True}
```

**Step 2: 测试 API**

```bash
cd backend && uvicorn main:app --reload &
# 创建话题
curl -X POST http://localhost:8000/api/topics -H "Content-Type: application/json" \
  -d '{"title":"测试话题","content":"这是内容","author_id":"1"}'
# 获取列表
curl http://localhost:8000/api/topics
# 添加评论
curl -X POST http://localhost:8000/api/topics/1/comments -H "Content-Type: application/json" \
  -d '{"content":"测试评论","author_id":"2"}'
# 获取详情
curl http://localhost:8000/api/topics/1
kill %1
```

**Step 3: 提交**

```bash
git add backend/routers/topics.py
git commit -m "feat: add topics and comments API"
```

---

## Task 5: 后端 API — 社区相册路由

**Files:**
- Create: `backend/routers/albums.py`

**Step 1: 实现相册 CRUD + 照片上传/下载**

```python
# backend/routers/albums.py
from fastapi import APIRouter, Depends, HTTPException, Query, UploadFile, File, Form
from fastapi.responses import FileResponse
import aiosqlite
import uuid
import os
from database import get_db
from models import AlbumCreate, AlbumResponse, AlbumDetail, PhotoResponse

router = APIRouter(tags=["albums"])
UPLOAD_DIR = os.path.join(os.path.dirname(__file__), "..", "uploads")

@router.get("/albums", response_model=list[AlbumResponse])
async def list_albums(db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute(
        """SELECT a.*, COUNT(p.id) as photo_count
           FROM albums a LEFT JOIN photos p ON p.album_id = a.id
           GROUP BY a.id ORDER BY a.created_at DESC"""
    )
    return [dict(row) for row in await cursor.fetchall()]

@router.post("/albums", response_model=AlbumResponse, status_code=201)
async def create_album(album: AlbumCreate, db: aiosqlite.Connection = Depends(get_db)):
    cursor = await db.execute(
        "INSERT INTO albums (name, description, created_by) VALUES (?, ?, ?)",
        (album.name, album.description, album.created_by),
    )
    await db.commit()
    row = await (await db.execute(
        "SELECT a.*, 0 as photo_count FROM albums a WHERE a.id = ?", (cursor.lastrowid,)
    )).fetchone()
    return dict(row)

@router.get("/albums/{album_id}", response_model=AlbumDetail)
async def get_album(album_id: int, db: aiosqlite.Connection = Depends(get_db)):
    row = await (await db.execute(
        """SELECT a.*, COUNT(p.id) as photo_count
           FROM albums a LEFT JOIN photos p ON p.album_id = a.id
           WHERE a.id = ? GROUP BY a.id""",
        (album_id,),
    )).fetchone()
    if not row:
        raise HTTPException(404, "相册不存在")
    album = dict(row)
    photos = await (await db.execute(
        "SELECT * FROM photos WHERE album_id = ? ORDER BY created_at DESC", (album_id,)
    )).fetchall()
    album["photos"] = [dict(p) for p in photos]
    return album

@router.delete("/albums/{album_id}")
async def delete_album(album_id: int, author_id: str = Query(...), db: aiosqlite.Connection = Depends(get_db)):
    row = await (await db.execute("SELECT created_by FROM albums WHERE id = ?", (album_id,))).fetchone()
    if not row:
        raise HTTPException(404, "相册不存在")
    if row["created_by"] != author_id:
        raise HTTPException(403, "只能删除自己创建的相册")
    photos = await (await db.execute("SELECT filename FROM photos WHERE album_id = ?", (album_id,))).fetchall()
    for photo in photos:
        path = os.path.join(UPLOAD_DIR, photo["filename"])
        if os.path.exists(path):
            os.remove(path)
    await db.execute("DELETE FROM albums WHERE id = ?", (album_id,))
    await db.commit()
    return {"ok": True}

@router.get("/photos", response_model=list[PhotoResponse])
async def list_all_photos(
    page: int = Query(1, ge=1),
    size: int = Query(30, ge=1, le=100),
    db: aiosqlite.Connection = Depends(get_db),
):
    offset = (page - 1) * size
    cursor = await db.execute(
        "SELECT * FROM photos ORDER BY created_at DESC LIMIT ? OFFSET ?", (size, offset)
    )
    return [dict(row) for row in await cursor.fetchall()]

@router.post("/albums/{album_id}/photos", response_model=list[PhotoResponse], status_code=201)
async def upload_photos(
    album_id: int,
    uploaded_by: str = Form(...),
    description: str = Form(""),
    files: list[UploadFile] = File(...),
    db: aiosqlite.Connection = Depends(get_db),
):
    exists = await (await db.execute("SELECT id FROM albums WHERE id = ?", (album_id,))).fetchone()
    if not exists:
        raise HTTPException(404, "相册不存在")
    results = []
    for file in files:
        ext = os.path.splitext(file.filename or "")[1] or ".jpg"
        filename = f"{uuid.uuid4().hex}{ext}"
        filepath = os.path.join(UPLOAD_DIR, filename)
        content = await file.read()
        with open(filepath, "wb") as f:
            f.write(content)
        cursor = await db.execute(
            "INSERT INTO photos (album_id, filename, original_name, description, uploaded_by) VALUES (?, ?, ?, ?, ?)",
            (album_id, filename, file.filename, description, uploaded_by),
        )
        row = await (await db.execute("SELECT * FROM photos WHERE id = ?", (cursor.lastrowid,))).fetchone()
        results.append(dict(row))
    # 设第一张为封面（如果相册还没封面）
    album = await (await db.execute("SELECT cover_photo FROM albums WHERE id = ?", (album_id,))).fetchone()
    if not album["cover_photo"] and results:
        await db.execute("UPDATE albums SET cover_photo = ? WHERE id = ?", (results[0]["filename"], album_id))
    await db.commit()
    return results

@router.get("/photos/{photo_id}/download")
async def download_photo(photo_id: int, db: aiosqlite.Connection = Depends(get_db)):
    row = await (await db.execute("SELECT * FROM photos WHERE id = ?", (photo_id,))).fetchone()
    if not row:
        raise HTTPException(404, "照片不存在")
    filepath = os.path.join(UPLOAD_DIR, row["filename"])
    if not os.path.exists(filepath):
        raise HTTPException(404, "文件不存在")
    return FileResponse(filepath, filename=row["original_name"] or row["filename"])

@router.delete("/photos/{photo_id}")
async def delete_photo(photo_id: int, author_id: str = Query(...), db: aiosqlite.Connection = Depends(get_db)):
    row = await (await db.execute("SELECT * FROM photos WHERE id = ?", (photo_id,))).fetchone()
    if not row:
        raise HTTPException(404, "照片不存在")
    if row["uploaded_by"] != author_id:
        raise HTTPException(403, "只能删除自己上传的照片")
    filepath = os.path.join(UPLOAD_DIR, row["filename"])
    if os.path.exists(filepath):
        os.remove(filepath)
    await db.execute("DELETE FROM photos WHERE id = ?", (photo_id,))
    await db.commit()
    return {"ok": True}
```

**Step 2: 测试**

```bash
cd backend && uvicorn main:app --reload &
# 创建相册
curl -X POST http://localhost:8000/api/albums -H "Content-Type: application/json" \
  -d '{"name":"团建活动","description":"第一次团建","created_by":"1"}'
# 上传照片
curl -X POST http://localhost:8000/api/albums/1/photos \
  -F "uploaded_by=1" -F "description=合照" -F "files=@../frontend/public/avatars/wuyanqiu.png"
# 查看相册
curl http://localhost:8000/api/albums/1
# 全部照片
curl http://localhost:8000/api/photos
kill %1
```

**Step 3: 提交**

```bash
git add backend/routers/albums.py
git commit -m "feat: add albums and photos API with file upload"
```

---

## Task 6: 前端 — Vite 开发代理 + API 工具函数

**Files:**
- Modify: `frontend/vite.config.js`
- Create: `frontend/src/utils/api.js`

**Step 1: 配置 Vite 代理**

在 `frontend/vite.config.js` 中加 server.proxy，开发时 `/api` 和 `/uploads` 请求转发到后端 8000 端口：

```javascript
// frontend/vite.config.js
import { defineConfig } from 'vite'
import react from '@vitejs/plugin-react'
import tailwindcss from '@tailwindcss/vite'

export default defineConfig({
  plugins: [react(), tailwindcss()],
  server: {
    proxy: {
      '/api': 'http://localhost:8000',
      '/uploads': 'http://localhost:8000',
    },
  },
})
```

**Step 2: 创建 API 工具函数**

```javascript
// frontend/src/utils/api.js
const API_BASE = '/api'

async function request(path, options = {}) {
  const res = await fetch(`${API_BASE}${path}`, {
    headers: { 'Content-Type': 'application/json', ...options.headers },
    ...options,
  })
  if (!res.ok) {
    const err = await res.json().catch(() => ({}))
    throw new Error(err.detail || `请求失败 (${res.status})`)
  }
  return res.json()
}

// Members
export const getMembers = () => request('/members')

// Topics
export const getTopics = (page = 1) => request(`/topics?page=${page}`)
export const getTopic = (id) => request(`/topics/${id}`)
export const createTopic = (data) => request('/topics', { method: 'POST', body: JSON.stringify(data) })
export const deleteTopic = (id, authorId) => request(`/topics/${id}?author_id=${authorId}`, { method: 'DELETE' })
export const createComment = (topicId, data) => request(`/topics/${topicId}/comments`, { method: 'POST', body: JSON.stringify(data) })
export const deleteComment = (id, authorId) => request(`/comments/${id}?author_id=${authorId}`, { method: 'DELETE' })

// Albums
export const getAlbums = () => request('/albums')
export const getAlbum = (id) => request(`/albums/${id}`)
export const createAlbum = (data) => request('/albums', { method: 'POST', body: JSON.stringify(data) })
export const deleteAlbum = (id, authorId) => request(`/albums/${id}?author_id=${authorId}`, { method: 'DELETE' })

// Photos
export const getAllPhotos = (page = 1) => request(`/photos?page=${page}`)
export const uploadPhotos = async (albumId, files, uploadedBy, description = '') => {
  const formData = new FormData()
  formData.append('uploaded_by', uploadedBy)
  formData.append('description', description)
  files.forEach(f => formData.append('files', f))
  const res = await fetch(`${API_BASE}/albums/${albumId}/photos`, { method: 'POST', body: formData })
  if (!res.ok) throw new Error('上传失败')
  return res.json()
}
export const deletePhoto = (id, authorId) => request(`/photos/${id}?author_id=${authorId}`, { method: 'DELETE' })
```

**Step 3: 提交**

```bash
git add frontend/vite.config.js frontend/src/utils/api.js
git commit -m "feat: add Vite dev proxy and API utility functions"
```

---

## Task 7: 前端 — 导航 Tab 切换 + 身份选择器

**Files:**
- Modify: `frontend/src/App.jsx` — 加 `activeTab` 状态和条件渲染
- Modify: `frontend/src/components/Header.jsx` — 加 Tab 导航栏
- Create: `frontend/src/components/MemberSelector.jsx` — 身份选择下拉
- Create: `frontend/src/context/UserContext.jsx` — 当前用户身份上下文

**Step 1: 创建 UserContext**

记住用户选择的身份，存 localStorage。

```javascript
// frontend/src/context/UserContext.jsx
import { createContext, useContext, useState } from 'react'
import members from '../data/members.json'

const UserContext = createContext()

export function UserProvider({ children }) {
  const [currentUser, setCurrentUser] = useState(() => {
    const saved = localStorage.getItem('currentUserId')
    return members.find(m => m.id === saved) || null
  })

  const selectUser = (memberId) => {
    const member = members.find(m => m.id === memberId)
    setCurrentUser(member || null)
    if (member) localStorage.setItem('currentUserId', member.id)
    else localStorage.removeItem('currentUserId')
  }

  return (
    <UserContext.Provider value={{ currentUser, selectUser, members }}>
      {children}
    </UserContext.Provider>
  )
}

export const useUser = () => useContext(UserContext)
```

**Step 2: 创建 MemberSelector**

下拉选择"我是谁"，显示头像和名字。

```jsx
// frontend/src/components/MemberSelector.jsx — 下拉身份选择器
// 显示成员列表下拉，选中后 avatar + name 显示
// 使用 useUser() 读写当前身份
```

**Step 3: 修改 Header.jsx — 加 Tab 导航**

Header 中新增 3 个 Tab 按钮：成员展示 | 话题圈 | 社区相册。
props 新增 `activeTab` 和 `onTabChange`。
当前 Tab 高亮 + 底部指示线动画（Framer Motion layoutId）。

**Step 4: 修改 App.jsx — Tab 状态 + 条件渲染**

```jsx
// App.jsx 关键变化
const [activeTab, setActiveTab] = useState('members')

// Header 传入 activeTab 和 onTabChange
// main 区域根据 activeTab 条件渲染：
// 'members' → 现有的 HeroSpotlight + MarqueeRibbon + TeamStats
// 'topics'  → <TopicCircle />
// 'albums'  → <AlbumGallery />
```

包裹 UserProvider：

```jsx
<ThemeProvider>
  <UserProvider>
    <AppContent />
  </UserProvider>
</ThemeProvider>
```

**Step 5: 提交**

```bash
git add frontend/src/
git commit -m "feat: add tab navigation, user identity context, and member selector"
```

---

## Task 8: 前端 — 话题圈组件

**Files:**
- Create: `frontend/src/components/TopicCircle.jsx` — 话题列表 + 发帖
- Create: `frontend/src/components/TopicDetail.jsx` — 话题详情 + 评论

**Step 1: 实现 TopicCircle**

- 话题卡片列表（标题、预览、作者头像名字、时间、评论数）
- 右下角浮动"发帖"按钮
- 点击发帖弹出 Modal（需先选身份）：标题 + 内容
- 点击卡片打开 TopicDetail Modal
- 空状态："还没有话题，来发第一个吧"

**Step 2: 实现 TopicDetail**

- Modal 展示完整话题内容
- 作者信息（头像、名字、时间）
- 评论列表（头像、名字、内容、时间）
- 底部评论输入框 + 发送按钮
- 删除按钮（仅作者本人可见）

**Step 3: 验证**

启动后端 + 前端 dev server，切换到话题圈 Tab，测试发帖、评论、删除。

**Step 4: 提交**

```bash
git add frontend/src/components/TopicCircle.jsx frontend/src/components/TopicDetail.jsx
git commit -m "feat: implement topic circle with posts and comments"
```

---

## Task 9: 前端 — 社区相册组件

**Files:**
- Create: `frontend/src/components/AlbumGallery.jsx` — 相册列表 + 全部照片
- Create: `frontend/src/components/PhotoGrid.jsx` — 照片网格
- Create: `frontend/src/components/PhotoViewer.jsx` — 灯箱浏览器

**Step 1: 实现 AlbumGallery**

- 子 Tab 切换：相册列表 | 全部照片
- 相册卡片网格（封面图、名称、照片数、创建者）
- "创建相册" 按钮 → Modal（名称 + 描述）
- 点击相册卡片 → 展开显示 PhotoGrid
- 全部照片 Tab → 时间线视图（按日期分组）

**Step 2: 实现 PhotoGrid**

- 网格布局展示照片缩略图
- "上传照片" 按钮，支持拖拽和点击选择，多文件
- 点击照片打开 PhotoViewer
- 删除按钮（上传者可见）

**Step 3: 实现 PhotoViewer**

- 全屏灯箱 Modal
- 左右箭头/键盘切换照片
- 显示照片描述、上传者、时间
- 下载按钮
- 点击外部或 ESC 关闭

**Step 4: 验证**

创建相册、上传照片、浏览照片、下载、删除。

**Step 5: 提交**

```bash
git add frontend/src/components/AlbumGallery.jsx frontend/src/components/PhotoGrid.jsx frontend/src/components/PhotoViewer.jsx
git commit -m "feat: implement album gallery with photo upload and lightbox viewer"
```

---

## Task 10: Docker 部署配置

**Files:**
- Create: `backend/Dockerfile`
- Create: `frontend/Dockerfile`
- Create: `frontend/nginx.conf`
- Create: `docker-compose.yml`

**Step 1: backend/Dockerfile**

```dockerfile
FROM python:3.12-slim
WORKDIR /app
COPY requirements.txt .
RUN pip install --no-cache-dir -r requirements.txt
COPY . .
RUN mkdir -p uploads data
EXPOSE 8000
CMD ["uvicorn", "main:app", "--host", "0.0.0.0", "--port", "8000"]
```

**Step 2: frontend/Dockerfile（多阶段）**

```dockerfile
FROM node:20-alpine AS build
WORKDIR /app
COPY package*.json ./
RUN npm ci
COPY . .
RUN npm run build

FROM nginx:alpine
COPY --from=build /app/dist /usr/share/nginx/html
COPY nginx.conf /etc/nginx/conf.d/default.conf
EXPOSE 80
```

**Step 3: frontend/nginx.conf**

```nginx
server {
    listen 80;
    root /usr/share/nginx/html;
    index index.html;

    location /api/ {
        proxy_pass http://backend:8000/api/;
        proxy_set_header Host $host;
        proxy_set_header X-Real-IP $remote_addr;
        client_max_body_size 50M;
    }

    location /uploads/ {
        proxy_pass http://backend:8000/uploads/;
    }

    location / {
        try_files $uri $uri/ /index.html;
    }
}
```

**Step 4: docker-compose.yml**

```yaml
services:
  backend:
    build: ./backend
    volumes:
      - uploads:/app/uploads
      - dbdata:/app/data
      - ./frontend/src/data/members.json:/app/../frontend/src/data/members.json:ro
    restart: unless-stopped

  frontend:
    build: ./frontend
    ports:
      - "80:80"
    depends_on:
      - backend
    restart: unless-stopped

volumes:
  uploads:
  dbdata:
```

**Step 5: 测试 Docker 构建**

```bash
docker compose build
docker compose up -d
curl http://localhost/api/members | head
docker compose down
```

**Step 6: 提交**

```bash
git add backend/Dockerfile frontend/Dockerfile frontend/nginx.conf docker-compose.yml
git commit -m "feat: add Docker deployment configuration"
```

---

## Task 11: 最终验证

**Step 1: 本地完整测试**

```bash
# 启动后端
cd backend && uvicorn main:app --reload &
# 启动前端
cd frontend && npm run dev &
# 浏览器访问 http://localhost:5173
# 测试：Tab 切换、发帖、评论、创建相册、上传照片、灯箱浏览、下载、删除
```

**Step 2: Docker 部署测试**

```bash
docker compose up -d --build
# 访问 http://localhost
# 重复上述功能测试
docker compose down
```

**Step 3: 最终提交**

```bash
git add -A
git commit -m "feat: complete topic circle and community album features"
```
