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
    os.makedirs(UPLOAD_DIR, exist_ok=True)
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
