from pydantic import BaseModel
from typing import Any


class QueryRequest(BaseModel):
    query: str


class QueryResponse(BaseModel):
    columns: list[str]
    rows: list[list[Any]]
    row_count: int


class QueryErrorResponse(BaseModel):
    error: str


class TablesResponse(BaseModel):
    tables: list[str]


class ColumnInfo(BaseModel):
    cid: int
    name: str
    type: str
    notnull: int
    default_value: Any
    pk: int


class TableSchemaResponse(BaseModel):
    columns: list[ColumnInfo]
