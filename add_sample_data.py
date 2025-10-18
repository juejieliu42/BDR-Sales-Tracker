import sqlite3
from datetime import date, timedelta
import random

conn = sqlite3.connect('bdr_tracker.db')
cursor = conn.cursor()

# Add 30 days of sample metrics data
today = date.today()
user_id = 'demo-user'

print("Adding sample metrics data for the past 30 days...")

for i in range(30):
    metric_date = (today - timedelta(days=i)).isoformat()
    dials = random.randint(80, 120)
    emails = random.randint(15, 25)
    meetings = random.randint(0, 5)
    conversations = random.randint(2, 8)
    qdcs = random.randint(0, 3)
    sqos = random.randint(0, 2)

    cursor.execute('''
        INSERT INTO metrics (date, user_id, dials, emails, meetings, conversations, qdcs, sqos)
        VALUES (?, ?, ?, ?, ?, ?, ?, ?)
    ''', (metric_date, user_id, dials, emails, meetings, conversations, qdcs, sqos))

    print(f"Added: {metric_date} - Dials: {dials}, Emails: {emails}, Meetings: {meetings}, Convos: {conversations}, QDCs: {qdcs}, SQOs: {sqos}")

conn.commit()
print(f"\nSuccessfully added 30 days of sample data!")

cursor.execute('SELECT COUNT(*) FROM metrics WHERE user_id = ?', (user_id,))
total = cursor.fetchone()[0]
print(f"Total metrics in database: {total}")

conn.close()
