from fastapi import APIRouter
import json
import os

router = APIRouter(tags=["members"])

_candidates = [
    os.path.join(os.path.dirname(__file__), "..", "data", "members.json"),
    os.path.join(os.path.dirname(__file__), "..", "..", "frontend", "src", "data", "members.json"),
]
MEMBERS_JSON = next((p for p in _candidates if os.path.exists(p)), _candidates[-1])

@router.get("/members")
async def get_members():
    with open(MEMBERS_JSON, "r", encoding="utf-8") as f:
        return json.load(f)
