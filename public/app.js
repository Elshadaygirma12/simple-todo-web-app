// TaskMaster Pro - Advanced Todo App
// Enhanced with modern features and beautiful UI

const API_BASE_URL = 'http://127.0.0.1:5001/todos';

// DOM Elements
const todoList = document.getElementById('todo-list');
const todoForm = document.getElementById('todo-form');
const todoInput = document.getElementById('todo-input');
const prioritySelect = document.getElementById('priority-select');
const dueDateInput = document.getElementById('due-date-input');
const categorySelect = document.getElementById('category-select');
const searchInput = document.getElementById('search-input');
const filterButtons = document.querySelectorAll('.filter-btn');
const emptyState = document.getElementById('empty-state');
const themeToggle = document.getElementById('theme-toggle');

// Statistics elements
const totalTasksEl = document.getElementById('total-tasks');
const completedTasksEl = document.getElementById('completed-tasks');
const pendingTasksEl = document.getElementById('pending-tasks');
const progressPercentageEl = document.getElementById('progress-percentage');

// State management
let todos = [];
let filteredTodos = [];
let currentFilter = 'all';
let searchQuery = '';
let editingTodoId = null;

// Initialize app
document.addEventListener('DOMContentLoaded', () => {
    initializeApp();
    setupEventListeners();
    loadTheme();
});

function initializeApp() {
    fetchTodos();
    updateStats();
}

function setupEventListeners() {
    // Form submission
    todoForm.addEventListener('submit', handleAddTodo);
    
    // Search functionality
    searchInput.addEventListener('input', handleSearch);
    
    // Filter buttons
    filterButtons.forEach(btn => {
        btn.addEventListener('click', () => handleFilter(btn.dataset.filter));
    });
    
    // Theme toggle
    themeToggle.addEventListener('click', toggleTheme);
    
    // Keyboard shortcuts
    document.addEventListener('keydown', handleKeyboardShortcuts);
    
    // Auto-save to localStorage
    setInterval(saveToLocalStorage, 30000); // Save every 30 seconds
}

// --- RENDERING FUNCTIONS ---

function renderTodo(todo) {
    const li = document.createElement('li');
    li.dataset.id = todo.id;
    li.className = `todo-item ${todo.completed ? 'completed' : ''}`;
    li.draggable = true;
    
    // Checkbox
    const checkbox = document.createElement('input');
    checkbox.type = 'checkbox';
    checkbox.className = 'todo-checkbox';
    checkbox.checked = todo.completed;
    checkbox.addEventListener('change', () => toggleTodoComplete(todo.id));
    
    // Content wrapper
    const content = document.createElement('div');
    content.className = 'todo-content';
    
    // Priority badge
    const priorityBadge = document.createElement('span');
    priorityBadge.className = `priority-badge priority-${todo.priority || 'low'}`;
    priorityBadge.textContent = (todo.priority || 'low').toUpperCase();
    
    // Category badge (if exists)
    if (todo.category) {
        const categoryBadge = document.createElement('span');
        categoryBadge.className = `category-badge category-${todo.category}`;
        categoryBadge.textContent = todo.category;
        content.appendChild(categoryBadge);
    }
    
    // Task text (editable)
    const textSpan = document.createElement('span');
    textSpan.className = 'todo-text';
    textSpan.textContent = todo.task;
    textSpan.addEventListener('click', () => startEdit(todo.id, textSpan));
    
    // Due date (if exists)
    if (todo.dueDate) {
        const dueDate = document.createElement('span');
        dueDate.className = 'due-date';
        const dateInfo = getDateInfo(todo.dueDate);
        dueDate.textContent = dateInfo.text;
        if (dateInfo.isOverdue) dueDate.classList.add('overdue');
        if (dateInfo.isToday) dueDate.classList.add('today');
        content.appendChild(dueDate);
    }
    
    // Actions wrapper
    const actions = document.createElement('div');
    actions.className = 'todo-actions';
    
    // Edit button
    const editBtn = document.createElement('button');
    editBtn.className = 'action-btn edit-btn';
    editBtn.innerHTML = '<i class="fas fa-edit"></i>';
    editBtn.addEventListener('click', () => startEdit(todo.id, textSpan));
    
    // Delete button
    const deleteBtn = document.createElement('button');
    deleteBtn.className = 'action-btn delete-btn';
    deleteBtn.innerHTML = '<i class="fas fa-trash"></i>';
    deleteBtn.addEventListener('click', () => deleteTodo(todo.id, li));
    
    // Drag handle
    const dragHandle = document.createElement('div');
    dragHandle.className = 'drag-handle';
    dragHandle.innerHTML = '<i class="fas fa-grip-vertical"></i>';
    dragHandle.style.cursor = 'grab';
    
    // Assemble the todo item
    content.appendChild(priorityBadge);
    content.appendChild(textSpan);
    actions.appendChild(editBtn);
    actions.appendChild(deleteBtn);
    
    li.appendChild(checkbox);
    li.appendChild(content);
    li.appendChild(actions);
    li.appendChild(dragHandle);
    
    // Drag and drop functionality
    li.addEventListener('dragstart', (e) => handleDragStart(e, todo.id));
    li.addEventListener('dragover', handleDragOver);
    li.addEventListener('drop', (e) => handleDrop(e, todo.id));
    
    return li;
}

function renderTodos() {
    todoList.innerHTML = '';
    
    if (filteredTodos.length === 0) {
        emptyState.style.display = 'block';
        return;
    }
    
    emptyState.style.display = 'none';
    
    filteredTodos.forEach(todo => {
        todoList.appendChild(renderTodo(todo));
    });
}

// --- API FUNCTIONS ---

async function fetchTodos() {
    try {
        const response = await fetch(API_BASE_URL);
        todos = await response.json();
        applyFilters();
        renderTodos();
        updateStats();
        saveToLocalStorage();
    } catch (error) {
        console.error('Error fetching todos:', error);
        // Fallback to localStorage
        loadFromLocalStorage();
    }
}

async function createTodo(taskData) {
    try {
        const response = await fetch(API_BASE_URL, {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(taskData)
        });
        
        if (response.status === 201) {
            const newTodo = await response.json();
            todos.push(newTodo);
            applyFilters();
            renderTodos();
            updateStats();
            saveToLocalStorage();
        } else {
            console.error('Failed to create todo');
        }
    } catch (error) {
        console.error('Error creating todo:', error);
        // Fallback: add to local state
        const newTodo = {
            id: Date.now(),
            ...taskData,
            createdAt: new Date().toISOString()
        };
        todos.push(newTodo);
        applyFilters();
        renderTodos();
        updateStats();
        saveToLocalStorage();
    }
}

async function updateTodo(id, updates) {
    try {
        const response = await fetch(`${API_BASE_URL}/${id}`, {
            method: 'PUT',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify(updates)
        });
        
        if (response.status === 200) {
            const updatedTodo = await response.json();
            const index = todos.findIndex(t => t.id === id);
            if (index !== -1) {
                todos[index] = updatedTodo;
                applyFilters();
                renderTodos();
                updateStats();
                saveToLocalStorage();
            }
        } else {
            console.error('Failed to update todo');
        }
    } catch (error) {
        console.error('Error updating todo:', error);
        // Fallback: update local state
        const index = todos.findIndex(t => t.id === id);
        if (index !== -1) {
            todos[index] = { ...todos[index], ...updates };
            applyFilters();
            renderTodos();
            updateStats();
            saveToLocalStorage();
        }
    }
}

async function deleteTodo(id, element) {
    if (!confirm('Are you sure you want to delete this task?')) return;
    
    try {
        const response = await fetch(`${API_BASE_URL}?id=${id}`, {
            method: 'DELETE'
        });

        if (response.status === 204) {
            todos = todos.filter(t => t.id !== id);
            applyFilters();
            renderTodos();
            updateStats();
            saveToLocalStorage();
        } else {
            console.error('Failed to delete todo');
        }
    } catch (error) {
        console.error('Error deleting todo:', error);
        // Fallback: remove from local state
        todos = todos.filter(t => t.id !== id);
        applyFilters();
        renderTodos();
        updateStats();
        saveToLocalStorage();
    }
}

// --- EVENT HANDLERS ---

function handleAddTodo(e) {
    e.preventDefault();
    const task = todoInput.value.trim();
    const priority = prioritySelect.value;
    const dueDate = dueDateInput.value;
    const category = categorySelect.value;
    
    if (task) {
        const taskData = {
            task: task,
            completed: false,
            priority: priority,
            createdAt: new Date().toISOString()
        };
        
        if (dueDate) {
            taskData.dueDate = dueDate;
        }
        
        if (category) {
            taskData.category = category;
        }
        
        createTodo(taskData);
        todoInput.value = '';
        prioritySelect.value = 'low';
        dueDateInput.value = '';
        categorySelect.value = '';
    }
}

function handleSearch(e) {
    searchQuery = e.target.value.toLowerCase();
    applyFilters();
    renderTodos();
}

function handleFilter(filter) {
    currentFilter = filter;
    
    // Update active filter button
    filterButtons.forEach(btn => {
        btn.classList.toggle('active', btn.dataset.filter === filter);
    });
    
    applyFilters();
    renderTodos();
}

function toggleTodoComplete(id) {
    const todo = todos.find(t => t.id === id);
    if (todo) {
        updateTodo(id, { completed: !todo.completed });
    }
}

function startEdit(id, textElement) {
    if (editingTodoId === id) return;
    
    editingTodoId = id;
    const currentText = textElement.textContent;
    
    // Create input field
    const input = document.createElement('input');
    input.type = 'text';
    input.value = currentText;
    input.className = 'edit-input';
    input.style.cssText = `
        border: 2px solid var(--primary-color);
        border-radius: var(--radius-sm);
        padding: 0.25rem 0.5rem;
        font-size: 1rem;
        width: 100%;
        background: white;
    `;
    
    // Replace text with input
    textElement.style.display = 'none';
    textElement.parentNode.insertBefore(input, textElement);
    input.focus();
    input.select();
    
    // Handle save
    const saveEdit = () => {
        const newText = input.value.trim();
        if (newText && newText !== currentText) {
            updateTodo(id, { task: newText });
        }
        textElement.style.display = 'block';
        input.remove();
        editingTodoId = null;
    };
    
    // Handle cancel
    const cancelEdit = () => {
        textElement.style.display = 'block';
        input.remove();
        editingTodoId = null;
    };
    
    input.addEventListener('blur', saveEdit);
    input.addEventListener('keydown', (e) => {
        if (e.key === 'Enter') {
            e.preventDefault();
            saveEdit();
        } else if (e.key === 'Escape') {
            e.preventDefault();
            cancelEdit();
        }
    });
}

// --- FILTERING AND SEARCH ---

function applyFilters() {
    let filtered = [...todos];
    
    // Apply search filter
    if (searchQuery) {
        filtered = filtered.filter(todo => 
            todo.task.toLowerCase().includes(searchQuery)
        );
    }
    
    // Apply status filter
    switch (currentFilter) {
        case 'active':
            filtered = filtered.filter(todo => !todo.completed);
            break;
        case 'completed':
            filtered = filtered.filter(todo => todo.completed);
            break;
        case 'high':
            filtered = filtered.filter(todo => todo.priority === 'high');
            break;
        case 'work':
            filtered = filtered.filter(todo => todo.category === 'work');
            break;
        case 'personal':
            filtered = filtered.filter(todo => todo.category === 'personal');
            break;
        case 'overdue':
            filtered = filtered.filter(todo => {
                if (!todo.dueDate || todo.completed) return false;
                const dateInfo = getDateInfo(todo.dueDate);
                return dateInfo.isOverdue;
            });
            break;
        default:
            // 'all' - no additional filtering
            break;
    }
    
    // Sort by priority and creation date
    filtered.sort((a, b) => {
        const priorityOrder = { high: 3, medium: 2, low: 1 };
        const aPriority = priorityOrder[a.priority] || 1;
        const bPriority = priorityOrder[b.priority] || 1;
        
        if (aPriority !== bPriority) {
            return bPriority - aPriority; // High priority first
        }
        
        return new Date(b.createdAt) - new Date(a.createdAt); // Newest first
    });
    
    filteredTodos = filtered;
}

// --- STATISTICS ---

function updateStats() {
    const total = todos.length;
    const completed = todos.filter(t => t.completed).length;
    const pending = total - completed;
    const progress = total > 0 ? Math.round((completed / total) * 100) : 0;
    
    totalTasksEl.textContent = total;
    completedTasksEl.textContent = completed;
    pendingTasksEl.textContent = pending;
    progressPercentageEl.textContent = `${progress}%`;
}

// --- DRAG AND DROP ---

function handleDragStart(e, todoId) {
    e.dataTransfer.setData('text/plain', todoId.toString());
    e.dataTransfer.effectAllowed = 'move';
}

function handleDragOver(e) {
    e.preventDefault();
    e.dataTransfer.dropEffect = 'move';
}

function handleDrop(e, targetTodoId) {
    e.preventDefault();
    const draggedTodoId = parseInt(e.dataTransfer.getData('text/plain'));
    
    if (draggedTodoId !== targetTodoId) {
        // Reorder todos
        const draggedIndex = todos.findIndex(t => t.id === draggedTodoId);
        const targetIndex = todos.findIndex(t => t.id === targetTodoId);
        
        if (draggedIndex !== -1 && targetIndex !== -1) {
            const draggedTodo = todos.splice(draggedIndex, 1)[0];
            todos.splice(targetIndex, 0, draggedTodo);
            
            applyFilters();
            renderTodos();
            saveToLocalStorage();
        }
    }
}

// --- THEME MANAGEMENT ---

function toggleTheme() {
    const currentTheme = document.documentElement.getAttribute('data-theme');
    const newTheme = currentTheme === 'dark' ? 'light' : 'dark';
    
    document.documentElement.setAttribute('data-theme', newTheme);
    localStorage.setItem('theme', newTheme);
    
    // Update theme toggle icon
    const icon = themeToggle.querySelector('i');
    icon.className = newTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

function loadTheme() {
    const savedTheme = localStorage.getItem('theme') || 'light';
    document.documentElement.setAttribute('data-theme', savedTheme);
    
    const icon = themeToggle.querySelector('i');
    icon.className = savedTheme === 'dark' ? 'fas fa-sun' : 'fas fa-moon';
}

// --- KEYBOARD SHORTCUTS ---

function handleKeyboardShortcuts(e) {
    // Ctrl/Cmd + Enter to add new task
    if ((e.ctrlKey || e.metaKey) && e.key === 'Enter') {
        e.preventDefault();
        todoInput.focus();
    }
    
    // Escape to clear search
    if (e.key === 'Escape' && document.activeElement === searchInput) {
        searchInput.value = '';
        searchQuery = '';
        applyFilters();
        renderTodos();
    }
    
    // Ctrl/Cmd + K to focus search
    if ((e.ctrlKey || e.metaKey) && e.key === 'k') {
        e.preventDefault();
        searchInput.focus();
    }
}

// --- LOCAL STORAGE ---

function saveToLocalStorage() {
    try {
        localStorage.setItem('taskmaster-todos', JSON.stringify(todos));
    } catch (error) {
        console.error('Error saving to localStorage:', error);
    }
}

function loadFromLocalStorage() {
    try {
        const saved = localStorage.getItem('taskmaster-todos');
        if (saved) {
            todos = JSON.parse(saved);
            applyFilters();
            renderTodos();
            updateStats();
        }
    } catch (error) {
        console.error('Error loading from localStorage:', error);
    }
}

// --- UTILITY FUNCTIONS ---

function getDateInfo(dateString) {
    const date = new Date(dateString);
    const now = new Date();
    const today = new Date(now.getFullYear(), now.getMonth(), now.getDate());
    const targetDate = new Date(date.getFullYear(), date.getMonth(), date.getDate());
    
    const diffTime = targetDate - today;
    const diffDays = Math.round(diffTime / (1000 * 60 * 60 * 24));
    
    let text = '';
    let isOverdue = false;
    let isToday = false;
    
    if (diffDays === 0) {
        text = 'Today';
        isToday = true;
    } else if (diffDays === 1) {
        text = 'Tomorrow';
    } else if (diffDays === -1) {
        text = 'Yesterday';
        isOverdue = true;
    } else if (diffDays > 0) {
        text = `In ${diffDays} days`;
    } else if (diffDays < 0) {
        text = `${Math.abs(diffDays)} days ago`;
        isOverdue = true;
    } else {
        text = date.toLocaleDateString();
    }
    
    return { text, isOverdue, isToday };
}

function formatDate(dateString) {
    return getDateInfo(dateString).text;
}

// --- INITIALIZATION ---

// Load from localStorage on startup as fallback
window.addEventListener('load', () => {
    if (todos.length === 0) {
        loadFromLocalStorage();
    }
});