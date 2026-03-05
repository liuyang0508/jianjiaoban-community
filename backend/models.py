from pydantic import BaseModel
from datetime import datetime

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

class CommentCreate(BaseModel):
    content: str
    author_id: str

class CommentResponse(BaseModel):
    id: int
    topic_id: int
    content: str
    author_id: str
    created_at: datetime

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

class PhotoResponse(BaseModel):
    id: int
    album_id: int
    filename: str
    original_name: str | None
    description: str
    uploaded_by: str
    created_at: datetime
