const fs = require('fs');
const http = require('http');
const url = require('url');
const Database = require('./database');

// --- Configuration ---
const DATA_FILE = './data/todos.json';
const db = new Database();

// --- Database Initialization ---
async function initializeDatabase() {
    try {
        await db.init();
        console.log('Database initialized successfully');
    } catch (error) {
        console.error('Failed to initialize database:', error);
        process.exit(1);
    }
}

// --- Utility Functions (Legacy - kept for fallback) ---

// Function to read todos from the file (synchronous for simplicity)
const readTodos = () => {
    try {
        const data = fs.readFileSync(DATA_FILE, 'utf-8');
        return JSON.parse(data);
    } catch (error) {
        console.error("Error reading todos file:", error.message);
        return [];
    }
};

// Function to write todos to the file (synchronous for simplicity)
const writeTodos = (todos) => {
    try {
        // Use JSON.stringify(..., null, 2) for pretty printing the JSON file
        fs.writeFileSync(DATA_FILE, JSON.stringify(todos, null, 2), 'utf-8');
    } catch (error) {
        console.error("Error writing todos file:", error.message);
    }
};

// --- HTTP Server Logic ---

const server = http.createServer((req, res) => {
    // Enable CORS for frontend to communicate with API
    res.setHeader('Access-Control-Allow-Origin', '*'); 
    res.setHeader('Access-Control-Allow-Methods', 'GET, POST, PUT, DELETE, OPTIONS');
    res.setHeader('Access-Control-Allow-Headers', 'Content-Type');

    const { pathname, query } = url.parse(req.url, true);
    const path = pathname.toLocaleLowerCase();

    // Handle CORS preflight requests (required for POST/DELETE from browser)
    if (req.method === 'OPTIONS') {
        res.writeHead(200);
        return res.end();
    }

    // ------------------------------------------
    // 1. STATIC FILE ROUTING
    // ------------------------------------------
    if (path === '/' || path === '/index.html') {
        res.writeHead(200, { 'Content-Type': 'text/html' });
        const htmlContent = fs.readFileSync('./public/index.html');
        return res.end(htmlContent);
    } 
    else if (path === '/app.js') {
        res.writeHead(200, { 'Content-Type': 'application/javascript' });
        const jsContent = fs.readFileSync('./public/app.js');
        return res.end(jsContent);
    } 

    // ------------------------------------------
    // 2. API ROUTING: /todos
    // ------------------------------------------
    else if (path === '/todos') {
        // Set API content type
        res.setHeader('Content-Type', 'application/json');

        // ----------------------------------
        // GET (READ)
        // ----------------------------------
        if (req.method === 'GET') {
            if (query.id) {
                // READ ONE: /todos?id=X
                const id = parseInt(query.id);
                db.getTodoById(id)
                    .then(todo => {
                        if (todo) {
                            res.writeHead(200);
                            return res.end(JSON.stringify(todo));
                        } else {
                            res.writeHead(404);
                            return res.end(JSON.stringify({ message: `Todo ID ${id} not found.` }));
                        }
                    })
                    .catch(error => {
                        console.error('Database error:', error);
                        res.writeHead(500);
                        return res.end(JSON.stringify({ message: 'Internal server error' }));
                    });
            } else {
                // READ ALL: /todos
                db.getAllTodos()
                    .then(todos => {
                        res.writeHead(200);
                        return res.end(JSON.stringify(todos));
                    })
                    .catch(error => {
                        console.error('Database error:', error);
                        res.writeHead(500);
                        return res.end(JSON.stringify({ message: 'Internal server error' }));
                    });
            }
        }

        // ----------------------------------
        // POST (CREATE)
        // ----------------------------------
        else if (req.method === 'POST') {
            let body = '';
            req.on('data', (chunk) => { body += chunk.toString(); });

            req.on('end', () => {
                try {
                    const newTodo = JSON.parse(body);
                    
                    db.createTodo(newTodo)
                        .then(createdTodo => {
                            res.writeHead(201); // 201 Created
                            return res.end(JSON.stringify(createdTodo));
                        })
                        .catch(error => {
                            console.error('Database error:', error);
                            res.writeHead(500);
                            return res.end(JSON.stringify({ message: 'Internal server error' }));
                        });
                } catch (error) {
                    res.writeHead(400); // 400 Bad Request
                    return res.end(JSON.stringify({ message: "Invalid JSON body." }));
                }
            });
            return; 
        }

        // ----------------------------------
        // PUT (UPDATE)
        // ----------------------------------
        else if (req.method === 'PUT' && query.id) {
            const id = parseInt(query.id);
            
            let body = '';
            req.on('data', (chunk) => { body += chunk.toString(); });
            
            req.on('end', () => {
                try {
                    const updates = JSON.parse(body);
                    
                    db.updateTodo(id, updates)
                        .then(updatedTodo => {
                            if (updatedTodo) {
                                res.writeHead(200);
                                return res.end(JSON.stringify(updatedTodo));
                            } else {
                                res.writeHead(404);
                                return res.end(JSON.stringify({ message: `Todo ID ${id} not found.` }));
                            }
                        })
                        .catch(error => {
                            console.error('Database error:', error);
                            res.writeHead(500);
                            return res.end(JSON.stringify({ message: 'Internal server error' }));
                        });
                } catch (error) {
                    res.writeHead(400);
                    return res.end(JSON.stringify({ message: "Invalid JSON body." }));
                }
            });
            return;
        }

        // ----------------------------------
        // DELETE
        // ----------------------------------
        else if (req.method === 'DELETE' && query.id) {
            const id = parseInt(query.id);
            
            db.deleteTodo(id)
                .then(deleted => {
                    if (deleted) {
                        res.writeHead(204); // 204 No Content
                        return res.end();
                    } else {
                        res.writeHead(404);
                        return res.end(JSON.stringify({ message: `Todo ID ${id} not found for deletion.` }));
                    }
                })
                .catch(error => {
                    console.error('Database error:', error);
                    res.writeHead(500);
                    return res.end(JSON.stringify({ message: 'Internal server error' }));
                });
        }
    } 
    
    // ------------------------------------------
    // 3. FALLBACK (404)
    // ------------------------------------------
    else {
        res.writeHead(404, { 'Content-Type': 'text/plain' });
        return res.end('404 - Not Found');
    }
});


server.listen(5001, '127.0.0.1', async () => {
    console.log("Server running at http://127.0.0.1:5001/");
    console.log("View the frontend at: http://127.0.0.1:5001/");
    
    // Initialize database
    await initializeDatabase();
});

// Graceful shutdown
process.on('SIGINT', () => {
    console.log('\nShutting down server...');
    db.close();
    process.exit(0);
});

process.on('SIGTERM', () => {
    console.log('\nShutting down server...');
    db.close();
    process.exit(0);
});