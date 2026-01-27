
const sqlite3 = require('sqlite3').verbose();
const db = new sqlite3.Database('/app/database.sqlite');

db.serialize(() => {
    console.log('--- PERMISSIONS TABLE ---');
    db.each("SELECT id, module, name, end_date FROM permission WHERE id IN ('manage', 'login', 'viewNotifications', 'permissions_manage', 'auth_login', 'notifications_viewNotifications')", (err, row) => {
        if (err) console.error(err);
        console.log(row);
    });

    console.log('\n--- MODULE_API TABLE (Required Permissions) ---');
    db.each("SELECT context_path, method, required_permission FROM module_api WHERE context_path LIKE '/api/v1/%'", (err, row) => {
        if (err) console.error(err);
        console.log(row);
    });
});

db.close();
