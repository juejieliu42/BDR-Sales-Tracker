"""
Add composite index on metrics table for better query performance
"""
from sqlalchemy import create_engine, text

SQLALCHEMY_DATABASE_URL = 'sqlite:///./bdr_tracker.db'
engine = create_engine(SQLALCHEMY_DATABASE_URL, connect_args={"check_same_thread": False})

with engine.connect() as conn:
    # Check if index already exists
    result = conn.execute(text("SELECT name FROM sqlite_master WHERE type='index' AND name='idx_metrics_user_date'"))
    if result.fetchone():
        print("Index 'idx_metrics_user_date' already exists")
    else:
        # Create composite index
        conn.execute(text("CREATE INDEX idx_metrics_user_date ON metrics (user_id, date)"))
        conn.commit()
        print("Created index 'idx_metrics_user_date' on metrics (user_id, date)")

    # Also add single index on date if it doesn't exist
    result = conn.execute(text("SELECT name FROM sqlite_master WHERE type='index' AND tbl_name='metrics' AND sql LIKE '%date%'"))
    indexes = result.fetchall()
    has_date_index = any('ix_metrics_date' in str(idx) for idx in indexes)

    if not has_date_index:
        conn.execute(text("CREATE INDEX ix_metrics_date ON metrics (date)"))
        conn.commit()
        print("Created index 'ix_metrics_date' on metrics (date)")
    else:
        print("Date index already exists")

print("Database indexes updated successfully!")
