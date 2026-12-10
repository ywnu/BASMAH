"""MySQL connection pool + small helpers.

All SQL values are passed as parameters (%s), never pasted into the SQL text,
so user input cannot change the query (protects against SQL injection).
"""
from contextlib import contextmanager

import mysql.connector
from mysql.connector import pooling

from app import config

_pool = None


def get_pool():
    """Create the pool the first time it is needed."""
    global _pool
    if _pool is None:
        _pool = pooling.MySQLConnectionPool(
            pool_name="basmah_pool",
            pool_size=config.DB_POOL_SIZE,
            host=config.DB_HOST,
            port=config.DB_PORT,
            user=config.DB_USER,
            password=config.DB_PASSWORD,
            database=config.DB_NAME,
        )
    return _pool


def fetch_all(sql, params=()):
    """Run a SELECT and return a list of dicts."""
    conn = get_pool().get_connection()
    try:
        cur = conn.cursor(dictionary=True)
        cur.execute(sql, params)
        rows = cur.fetchall()
        cur.close()
        return rows
    finally:
        conn.close()  # returns the connection to the pool


def fetch_one(sql, params=()):
    """Run a SELECT and return one dict (or None)."""
    rows = fetch_all(sql, params)
    return rows[0] if rows else None


def execute(sql, params=()):
    """Run INSERT/UPDATE/DELETE in its own transaction. Returns (rowcount, last_insert_id)."""
    conn = get_pool().get_connection()
    try:
        cur = conn.cursor()
        cur.execute(sql, params)
        conn.commit()
        result = (cur.rowcount, cur.lastrowid)
        cur.close()
        return result
    except mysql.connector.Error:
        conn.rollback()
        raise
    finally:
        conn.close()


@contextmanager
def transaction():
    """One connection for several statements: commits at the end, rolls everything back on any error.

    Usage:
        with db.transaction() as cur:
            cur.execute("INSERT ...", params)
    """
    conn = get_pool().get_connection()
    try:
        cur = conn.cursor(dictionary=True)
        yield cur
        conn.commit()
        cur.close()
    except Exception:
        conn.rollback()
        raise
    finally:
        conn.close()  # returns the connection to the pool
