import sqlite3

conn = sqlite3.connect('bdr_tracker.db')
cursor = conn.cursor()

cursor.execute('SELECT name FROM sqlite_master WHERE type="table"')
print('Tables in root bdr_tracker.db:')
for row in cursor.fetchall():
    print(row)

cursor.execute('SELECT id, date, user_id, dials, emails, conversations, qdcs, sqos FROM metrics ORDER BY date DESC LIMIT 5')
print('\nRecent Metrics:')
for row in cursor.fetchall():
    print(row)

cursor.execute('SELECT DISTINCT user_id FROM metrics')
print('\nDistinct user_ids in metrics:')
for row in cursor.fetchall():
    print(row)

conn.close()
