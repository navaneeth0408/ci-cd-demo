import sqlite3

from fastapi import APIRouter, HTTPException, Path, Query, status
from fastapi import Depends
from app.dependencies import get_current_user
from app import models
from app.schemas import DeleteRecordResponse, RecordCreate, RecordResponse, RecordUpdate

router = APIRouter(prefix="/api/records", tags=["records"])


@router.get("", response_model=list[RecordResponse])
def get_records(
    current_user: dict = Depends(get_current_user),
) -> list[dict]:
    try:
        return models.list_records(current_user["id"])
    except sqlite3.Error as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while retrieving records.",
        ) from exc


@router.get("/search", response_model=list[RecordResponse])
def search_records(
    query: str = Query(..., description="Search term for record title"),
    current_user: dict = Depends(get_current_user),
) -> list[dict]:
    try:
        return models.search_records(query, current_user["id"])
    except sqlite3.Error as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while searching records.",
        ) from exc


@router.get("/{record_id}", response_model=RecordResponse)
def get_record(
    record_id: int = Path(..., ge=1, description="Record ID"),
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        record = models.get_record_by_id(record_id, current_user["id"])

        if record is None:
            raise HTTPException(
                status_code=status.HTTP_404_NOT_FOUND,
                detail="Record not found.",
            )

        return record

    except sqlite3.Error as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while retrieving record.",
        ) from exc


@router.post("", response_model=RecordResponse, status_code=status.HTTP_201_CREATED)
def create_record(
    payload: RecordCreate,
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        return models.create_record(payload, current_user["id"])
    except sqlite3.Error as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while creating the record.",
        ) from exc


@router.put("/{record_id}", response_model=RecordResponse)
def update_record(
    payload: RecordUpdate,
    record_id: int = Path(..., ge=1, description="Record ID"),
    current_user: dict = Depends(get_current_user),
) -> dict:
    try:
        updated = models.update_record(record_id, payload, current_user["id"])
    except sqlite3.Error as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while updating the record.",
        ) from exc

    if updated is None:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Record not found.",
        )
    return updated


@router.delete("/{record_id}", response_model=DeleteRecordResponse)
def delete_record(
    record_id: int = Path(..., ge=1, description="Record ID"),
    current_user: dict = Depends(get_current_user),
) -> DeleteRecordResponse:
    try:
        deleted = models.delete_record(record_id, current_user["id"])
    except sqlite3.Error as exc:
        raise HTTPException(
            status_code=status.HTTP_500_INTERNAL_SERVER_ERROR,
            detail="Database error while deleting the record.",
        ) from exc

    if not deleted:
        raise HTTPException(
            status_code=status.HTTP_404_NOT_FOUND,
            detail="Record not found.",
        )
    return DeleteRecordResponse(message="Record deleted successfully", id=record_id)
