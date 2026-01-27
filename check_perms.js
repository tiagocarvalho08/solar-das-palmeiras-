
const sqlite3 = require('sqlite3').verbose();
const path = require('path');

const dbPath = path.resolve(__dirname, 'backend', 'database.sqlite');
const db = new sqlite3.Database(dbPath);

console.log('Querying permissions...');
db.all("SELECT id FROM permission WHERE id LIKE 'users%' OR id LIKE 'audit%'", [], (err, rows) => {
    if (err) {
        throw err;
    }
    rows.forEach((row) => {
        console.log(row.id);
    });
    db.close();
});
