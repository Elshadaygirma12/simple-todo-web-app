const sqlite3 = require('sqlite3').verbose();
const path = require('path');

class Database {
    constructor() {
        this.db = null;
        this.dbPath = path.join(__dirname, 'data', 'todos.db');
    }

    // Initialize database connection and create tables
    async init() {
        return new Promise((resolve, reject) => {
            this.db = new sqlite3.Database(this.dbPath, (err) => {
                if (err) {
                    console.error('Error opening database:', err.message);
                    reject(err);
                } else {
                    console.log('Connected to SQLite database');
                    this.createTables().then(resolve).catch(reject);
                }
            });
        });
    }

    // Create todos table if it doesn't exist
    async createTables() {
        return new Promise((resolve, reject) => {
            const createTableSQL = `
                CREATE TABLE IF NOT EXISTS todos (
                    id INTEGER PRIMARY KEY AUTOINCREMENT,
                    task TEXT NOT NULL,
                    completed BOOLEAN DEFAULT 0,
                    priority TEXT DEFAULT 'low',
                    dueDate TEXT,
                    category TEXT,
                    createdAt DATETIME DEFAULT CURRENT_TIMESTAMP,
                    updatedAt DATETIME DEFAULT CURRENT_TIMESTAMP
                )
            `;

            this.db.run(createTableSQL, (err) => {
                if (err) {
                    console.error('Error creating table:', err.message);
                    reject(err);
                } else {
                    console.log('Todos table ready');
                    this.migrateFromJSON().then(resolve).catch(resolve); // Don't fail if migration fails
                }
            });
        });
    }

    // Migrate existing JSON data to database
    async migrateFromJSON() {
        const fs = require('fs');
        const jsonPath = path.join(__dirname, 'data', 'todos.json');
        
        try {
            if (fs.existsSync(jsonPath)) {
                const jsonData = fs.readFileSync(jsonPath, 'utf8');
                const todos = JSON.parse(jsonData);
                
                // Check if database is empty
                const count = await this.getTodoCount();
                if (count === 0 && todos.length > 0) {
                    console.log('Migrating JSON data to database...');
                    for (const todo of todos) {
                        await this.createTodo({
                            task: todo.task,
                            completed: todo.completed || false,
                            priority: todo.priority || 'low',
                            dueDate: todo.dueDate || null,
                            category: todo.category || null
                        });
                    }
                    console.log(`Migrated ${todos.length} todos to database`);
                }
            }
        } catch (error) {
            console.log('No existing JSON data to migrate or migration failed:', error.message);
        }
    }

    // Get total count of todos
    async getTodoCount() {
        return new Promise((resolve, reject) => {
            this.db.get('SELECT COUNT(*) as count FROM todos', (err, row) => {
                if (err) {
                    reject(err);
                } else {
                    resolve(row.count);
                }
            });
        });
    }

    // Get all todos
    async getAllTodos() {
        return new Promise((resolve, reject) => {
            this.db.all('SELECT * FROM todos ORDER BY priority DESC, createdAt DESC', (err, rows) => {
                if (err) {
                    reject(err);
                } else {
                    // Convert SQLite boolean to JavaScript boolean
                    const todos = rows.map(row => ({
                        id: row.id,
                        task: row.task,
                        completed: Boolean(row.completed),
                        priority: row.priority,
                        dueDate: row.dueDate,
                        category: row.category,
                        createdAt: row.createdAt
                    }));
                    resolve(todos);
                }
            });
        });
    }

    // Get single todo by ID
    async getTodoById(id) {
        return new Promise((resolve, reject) => {
            this.db.get('SELECT * FROM todos WHERE id = ?', [id], (err, row) => {
                if (err) {
                    reject(err);
                } else if (!row) {
                    resolve(null);
                } else {
                    resolve({
                        id: row.id,
                        task: row.task,
                        completed: Boolean(row.completed),
                        priority: row.priority,
                        dueDate: row.dueDate,
                        category: row.category,
                        createdAt: row.createdAt
                    });
                }
            });
        });
    }

    // Create new todo
    async createTodo(todoData) {
        return new Promise((resolve, reject) => {
            const { task, completed = false, priority = 'low', dueDate = null, category = null } = todoData;
            
            const sql = `
                INSERT INTO todos (task, completed, priority, dueDate, category, createdAt, updatedAt)
                VALUES (?, ?, ?, ?, ?, CURRENT_TIMESTAMP, CURRENT_TIMESTAMP)
            `;
            
            this.db.run(sql, [task, completed, priority, dueDate, category], function(err) {
                if (err) {
                    reject(err);
                } else {
                    // Return the created todo with the new ID
                    resolve({
                        id: this.lastID,
                        task,
                        completed,
                        priority,
                        dueDate,
                        category,
                        createdAt: new Date().toISOString()
                    });
                }
            });
        });
    }

    // Update existing todo
    async updateTodo(id, updates) {
        return new Promise((resolve, reject) => {
            const fields = [];
            const values = [];
            
            // Build dynamic update query
            Object.keys(updates).forEach(key => {
                if (updates[key] !== undefined) {
                    fields.push(`${key} = ?`);
                    values.push(updates[key]);
                }
            });
            
            if (fields.length === 0) {
                return resolve(null);
            }
            
            fields.push('updatedAt = CURRENT_TIMESTAMP');
            values.push(id);
            
            const sql = `UPDATE todos SET ${fields.join(', ')} WHERE id = ?`;
            
            this.db.run(sql, values, function(err) {
                if (err) {
                    reject(err);
                } else if (this.changes === 0) {
                    resolve(null); // No todo found with this ID
                } else {
                    // Return updated todo
                    resolve({ id, ...updates });
                }
            });
        });
    }

    // Delete todo
    async deleteTodo(id) {
        return new Promise((resolve, reject) => {
            this.db.run('DELETE FROM todos WHERE id = ?', [id], function(err) {
                if (err) {
                    reject(err);
                } else {
                    resolve(this.changes > 0);
                }
            });
        });
    }

    // Close database connection
    close() {
        if (this.db) {
            this.db.close((err) => {
                if (err) {
                    console.error('Error closing database:', err.message);
                } else {
                    console.log('Database connection closed');
                }
            });
        }
    }
}

module.exports = Database;

