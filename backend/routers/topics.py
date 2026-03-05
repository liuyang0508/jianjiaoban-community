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
