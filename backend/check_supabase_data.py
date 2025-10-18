"""
Check what data exists in Supabase
"""
import os
from dotenv import load_dotenv
import requests
import urllib3

# Disable SSL warnings
urllib3.disable_warnings(urllib3.exceptions.InsecureRequestWarning)

load_dotenv()

SUPABASE_URL = os.getenv('SUPABASE_URL')
SUPABASE_SERVICE_ROLE_KEY = os.getenv('SUPABASE_SERVICE_ROLE_KEY')
TARGET_USER_ID = "349531b2-0d53-43cf-acc2-1189b22492aa"

def query_supabase(table: str):
    """Query all rows from a Supabase table"""
    url = f"{SUPABASE_URL}/rest/v1/{table}?user_id=eq.{TARGET_USER_ID}"
    headers = {
        "apikey": SUPABASE_SERVICE_ROLE_KEY,
        "Authorization": f"Bearer {SUPABASE_SERVICE_ROLE_KEY}",
    }
    response = requests.get(url, headers=headers, verify=False)
    response.raise_for_status()
    return response.json()

print("=" * 60)
print("Checking Supabase Data")
print("=" * 60)
print(f"User ID: {TARGET_USER_ID}\n")

print("=== METRICS ===")
metrics = query_supabase("metrics")
print(f"Found {len(metrics)} metrics:")
for m in metrics:
    print(f"  - Date: {m['date']}, Dials: {m['dials']}, Conversations: {m['conversations']}")

print("\n=== COMMISSIONS ===")
commissions = query_supabase("commissions")
print(f"Found {len(commissions)} commissions:")
for c in commissions:
    print(f"  - Month: {c['month']}, Deals: {c['deals_closed']}, Commission: ${c['monthly_commission']}")

print("\n=== ACCOUNTS ===")
accounts = query_supabase("accounts")
print(f"Found {len(accounts)} accounts:")
for a in accounts:
    print(f"  - Name: {a['name']}, Domain: {a.get('domain', 'N/A')}")

print("\n" + "=" * 60)
