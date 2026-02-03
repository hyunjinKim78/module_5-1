import re
from fastapi import APIRouter, Depends, HTTPException
from sqlalchemy.orm import Session
from sqlalchemy import text

from app.database import get_db
from app.schemas.query import (
    QueryRequest,
    QueryResponse,
    TablesResponse,
    TableSchemaResponse,
    ColumnInfo,
)

router = APIRouter(prefix="/api/query", tags=["query"])

# 허용되지 않는 SQL 키워드 목록 (보안)
FORBIDDEN_KEYWORDS = [
    r"\bDROP\b",
    r"\bDELETE\b",
    r"\bUPDATE\b",
    r"\bINSERT\b",
    r"\bALTER\b",
    r"\bCREATE\b",
    r"\bTRUNCATE\b",
    r"\bREPLACE\b",
    r"\bGRANT\b",
    r"\bREVOKE\b",
]


def is_safe_query(query: str) -> bool:
    """SELECT 쿼리만 허용하는지 검사"""
    query_upper = query.upper().strip()

    # SELECT로 시작하는지 확인
    if not query_upper.startswith("SELECT"):
        return False

    # 금지된 키워드가 포함되어 있는지 확인
    for keyword in FORBIDDEN_KEYWORDS:
        if re.search(keyword, query_upper):
            return False

    return True


@router.get("/tables", response_model=TablesResponse)
def get_tables(db: Session = Depends(get_db)):
    """모든 테이블 목록 조회"""
    result = db.execute(
        text("SELECT name FROM sqlite_master WHERE type='table' AND name NOT LIKE 'sqlite_%' ORDER BY name")
    )
    tables = [row[0] for row in result.fetchall()]
    return TablesResponse(tables=tables)


@router.get("/tables/{table_name}/schema", response_model=TableSchemaResponse)
def get_table_schema(table_name: str, db: Session = Depends(get_db)):
    """특정 테이블의 스키마 조회"""
    # 테이블 존재 여부 확인
    result = db.execute(
        text("SELECT name FROM sqlite_master WHERE type='table' AND name = :table_name"),
        {"table_name": table_name}
    )
    if not result.fetchone():
        raise HTTPException(status_code=404, detail=f"Table '{table_name}' not found")

    # 테이블 스키마 조회
    result = db.execute(text(f"PRAGMA table_info({table_name})"))
    columns = []
    for row in result.fetchall():
        columns.append(ColumnInfo(
            cid=row[0],
            name=row[1],
            type=row[2],
            notnull=row[3],
            default_value=row[4],
            pk=row[5]
        ))

    return TableSchemaResponse(columns=columns)


@router.post("/execute", response_model=QueryResponse)
def execute_query(request: QueryRequest, db: Session = Depends(get_db)):
    """SQL 쿼리 실행 (SELECT만 허용)"""
    query = request.query.strip()

    # 빈 쿼리 검사
    if not query:
        raise HTTPException(status_code=400, detail="Query cannot be empty")

    # 보안 검사: SELECT 쿼리만 허용
    if not is_safe_query(query):
        raise HTTPException(
            status_code=400,
            detail="Only SELECT queries are allowed. DROP, DELETE, UPDATE, INSERT and other modifying statements are not permitted."
        )

    try:
        result = db.execute(text(query))
        rows_raw = result.fetchall()

        # 컬럼명 추출
        columns = list(result.keys()) if result.keys() else []

        # 행 데이터를 리스트로 변환
        rows = [list(row) for row in rows_raw]

        return QueryResponse(
            columns=columns,
            rows=rows,
            row_count=len(rows)
        )
    except Exception as e:
        raise HTTPException(status_code=400, detail=str(e))
