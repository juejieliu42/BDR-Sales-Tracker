import sqlite3
from datetime import date

conn = sqlite3.connect('bdr_tracker.db')
cursor = conn.cursor()

cursor.execute('SELECT id, date, dials, emails, conversations, qdcs, sqos FROM metrics ORDER BY date DESC LIMIT 5')
print('Recent Metrics:')
for row in cursor.fetchall():
    print(row)

print(f'\nToday according to Python: {date.today()}')

conn.close()
