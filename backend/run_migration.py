"""
Run migration with hardcoded user ID
"""
import os
import sqlite3
from dotenv import load_dotenv
import requests
import urllib3

# Disable SSL warnings
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

load_dotenv()

SUPABASE_URL = os.getenv('SUPABASE_URL')
SUPABASE_SERVICE_ROLE_KEY = os.getenv('SUPABASE_SERVICE_ROLE_KEY')
TARGET_USER_ID = "349531b2-0d53-43cf-acc2-1189b22492aa"

def insert_supabase_row(table: str, data: dict) -> bool:
    """Insert a row into Supabase table using REST API"""
    url = f"{SUPABASE_URL}/rest/v1/{table}"
    headers = {
        "apikey": SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
        "Content-Type": "application/json",
        "Prefer": "return=representation"
    }
    try:
        response = requests.post(url, json=data, headers=headers, verify=False)
        response.raise_for_status()
        return True
    except Exception as e:
        raise e

def migrate_data():
    """Migrate all data from SQLite to Supabase"""

    # Connect to local SQLite database
    sqlite_conn = sqlite3.connect('bdr_tracker.db')
    sqlite_cursor = sqlite_conn.cursor()

    print(f"Migrating data to Supabase user: {TARGET_USER_ID}")

    # Migrate metrics
    print("\n=== Migrating Metrics ===")
    sqlite_cursor.execute("SELECT date, dials, emails, conversations, qdcs, sqos, meetings FROM metrics WHERE user_id='demo-user'")
    metrics = sqlite_cursor.fetchall()

    for metric in metrics:
        data = {
            "user_id": TARGET_USER_ID,
            "date": metric[0],
            "dials": metric[1],
            "emails": metric[2],
            "conversations": metric[3],
            "qdcs": metric[4],
            "sqos": metric[5],
            "meetings": metric[6] if len(metric) > 6 else 0,
        }
        try:
            insert_supabase_row("metrics", data)
            print(f"[OK] Migrated metric: {metric[0]}")
        except Exception as e:
            print(f"[ERROR] Failed migrating metric {metric[0]}: {e}")

    # Migrate commissions
    print("\n=== Migrating Commissions ===")
    sqlite_cursor.execute("""
        SELECT month, base_salary, quota, per_deal_up_to_quota, per_deal_above_quota,
               annual_target, deals_closed, monthly_commission, ytd_commission, total_comp
        FROM commissions WHERE user_id='demo-user'
    """)
    commissions = sqlite_cursor.fetchall()

    for comm in commissions:
        data = {
            "user_id": TARGET_USER_ID,
            "month": comm[0],
            "base_salary": comm[1],
            "quota": comm[2],
            "per_deal_up_to_quota": comm[3],
            "per_deal_above_quota": comm[4],
            "annual_target": comm[5],
            "deals_closed": comm[6],
            "monthly_commission": comm[7],
            "ytd_commission": comm[8],
            "total_comp": comm[9],
        }
        try:
            insert_supabase_row("commissions", data)
            print(f"[OK] Migrated commission: {comm[0]}")
        except Exception as e:
            print(f"[ERROR] Failed migrating commission {comm[0]}: {e}")

    # Migrate accounts
    print("\n=== Migrating Accounts ===")
    sqlite_cursor.execute("""
        SELECT name, domain, erp_system, contacts, last_touch, next_step, bucket, notes,
               natb_need, natb_authority, natb_timeline, natb_budget
        FROM accounts WHERE user_id='demo-user'
    """)
    accounts = sqlite_cursor.fetchall()

    for account in accounts:
        data = {
            "user_id": TARGET_USER_ID,
            "name": account[0],
            "domain": account[1],
            "erp_system": account[2],
            "contacts": account[3],
            "last_touch": account[4],
            "next_step": account[5],
            "bucket": account[6],
            "notes": account[7],
            "natb_need": account[8],
            "natb_authority": account[9],
            "natb_timeline": account[10],
            "natb_budget": account[11],
        }
        try:
            insert_supabase_row("accounts", data)
            print(f"[OK] Migrated account: {account[0]}")
        except Exception as e:
            print(f"[ERROR] Failed migrating account {account[0]}: {e}")

    sqlite_conn.close()
    print("\n=== Migration completed! ===")

if __name__ == "__main__":
    print("=" * 60)
    print("BDR Sales Tracker - SQLite to Supabase Migration")
    print("=" * 60)
    migrate_data()
