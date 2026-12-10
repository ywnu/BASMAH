"""BASMAH API (local prototype). Run with:  uvicorn app.main:app --reload"""
import mysql.connector
from fastapi import FastAPI, HTTPException, Request
from fastapi.middleware.cors import CORSMiddleware
from fastapi.responses import JSONResponse

from app import db, writes
from app.routers import read, write

app = FastAPI(
    title="BASMAH API (local prototype)",
    description="Backend prototype for the BASMAH database. Runs locally only.",
    version="0.4.0",
)

# Local development only: allow a frontend running on localhost (any port) to call this API.
app.add_middleware(
    CORSMiddleware,
    allow_origin_regex=r"http://(localhost|127\.0\.0\.1)(:\d+)?",
    allow_methods=["GET", "POST", "PUT"],
    allow_headers=["*"],
)

app.include_router(read.router)
app.include_router(write.router)


@app.exception_handler(writes.NotFoundError)
async def not_found_handler(request: Request, exc: writes.NotFoundError):
    return JSONResponse(status_code=404, content={"detail": str(exc)})


@app.exception_handler(writes.PermissionDeniedError)
async def permission_handler(request: Request, exc: writes.PermissionDeniedError):
    return JSONResponse(status_code=403, content={"detail": str(exc)})


@app.exception_handler(writes.InvalidInputError)
async def invalid_input_handler(request: Request, exc: writes.InvalidInputError):
    return JSONResponse(status_code=422, content={"detail": str(exc)})


@app.exception_handler(mysql.connector.IntegrityError)
async def integrity_handler(request: Request, exc: mysql.connector.IntegrityError):
    """The database itself refused the values (CHECK or foreign key)."""
    return JSONResponse(status_code=422, content={"detail": "The database rejected these values."})


@app.exception_handler(mysql.connector.Error)
async def mysql_error_handler(request: Request, exc: mysql.connector.Error):
    """Any unexpected database error becomes a clean 503 (details are not leaked)."""
    return JSONResponse(status_code=503, content={"detail": "Database error. Please try again later."})


@app.get("/health", tags=["health"])
def health():
    """Is the API running?"""
    return {"status": "ok"}


@app.get("/health/db", tags=["health"])
def health_db():
    """Can the API reach MySQL? Returns row counts of the main tables."""
    try:
        return {
            "database": "connected",
            "claims": db.fetch_one("SELECT COUNT(*) AS n FROM Claims")["n"],
            "projects": db.fetch_one("SELECT COUNT(*) AS n FROM Projects")["n"],
            "users": db.fetch_one("SELECT COUNT(*) AS n FROM Users")["n"],
        }
    except mysql.connector.Error as err:
        raise HTTPException(status_code=503, detail=f"Database error: {err}")
