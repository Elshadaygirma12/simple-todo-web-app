# TaskMaster Pro - Advanced Todo App

A modern, feature-rich todo application built with vanilla JavaScript, Node.js, and beautiful CSS.

## 🚀 Features

### Core Functionality
- ✅ **Add Tasks** - Create new tasks with descriptions
- ✅ **Complete Tasks** - Mark tasks as completed with checkboxes
- ✅ **Edit Tasks** - Click on any task to edit it inline
- ✅ **Delete Tasks** - Remove tasks with confirmation
- ✅ **Drag & Drop** - Reorder tasks by dragging them

### Advanced Features
- 🎯 **Priority Levels** - High, Medium, Low priority with color coding
- 📅 **Due Dates** - Set and track due dates with visual indicators
- 🏷️ **Categories** - Organize tasks by Work, Personal, Shopping, Health, Finance, Education
- 🔍 **Search** - Find tasks quickly with real-time search
- 🎛️ **Filtering** - Filter by All, Active, Completed, Priority, Category, or Overdue
- 📊 **Statistics** - Track total, completed, pending tasks and progress percentage
- 🌙 **Dark/Light Theme** - Toggle between themes with persistent preference
- ⌨️ **Keyboard Shortcuts** - Power user shortcuts for efficiency
- 💾 **Local Storage** - Automatic backup and offline support

### User Experience
- 📱 **Responsive Design** - Works perfectly on desktop, tablet, and mobile
- 🎨 **Modern UI** - Beautiful gradients, animations, and smooth transitions
- ♿ **Accessible** - Semantic HTML and ARIA labels for screen readers
- ⚡ **Fast Performance** - Optimized rendering and efficient state management

## 🛠️ Technology Stack

- **Frontend**: HTML5, CSS3, Vanilla JavaScript (ES6+)
- **Backend**: Node.js with built-in HTTP server
- **Database**: SQLite3 with automatic JSON migration
- **Data Storage**: SQLite database + Local Storage backup
- **Icons**: Font Awesome 6
- **Fonts**: Inter (Google Fonts)

## 🚀 Getting Started

1. **Clone or download** the project files
2. **Install Node.js** (if not already installed)
3. **Install dependencies**:
   ```bash
   npm install
   ```
4. **Start the server**:
   ```bash
   npm start
   # or
   node server.js
   ```
5. **Open your browser** and navigate to `http://127.0.0.1:5001`
6. **Start organizing** your tasks!

## 🗄️ Database Features

- **SQLite Database**: Lightweight, file-based SQL database
- **Automatic Migration**: Existing JSON data is automatically migrated to the database
- **ACID Compliance**: Reliable data transactions
- **Backup Support**: Local Storage backup for offline functionality
- **Performance**: Fast queries and efficient data storage
- **Portable**: Single database file that's easy to backup and move

## ⌨️ Keyboard Shortcuts

- `Ctrl/Cmd + Enter` - Focus on task input
- `Ctrl/Cmd + K` - Focus on search
- `Escape` - Clear search (when search is focused)
- `Enter` - Save task edit
- `Escape` - Cancel task edit

## 🎨 Customization

The app uses CSS custom properties (variables) for easy theming. You can customize colors by modifying the `:root` variables in the CSS.

## 📱 Mobile Support

The app is fully responsive and works great on:
- Desktop computers
- Tablets
- Mobile phones
- Touch devices

## 🔧 API Endpoints

- `GET /todos` - Fetch all tasks
- `POST /todos` - Create new task
- `PUT /todos?id={id}` - Update task
- `DELETE /todos?id={id}` - Delete task

## 💡 Tips for Best Experience

1. **Use categories** to organize your tasks by context
2. **Set priorities** to focus on what matters most
3. **Add due dates** for time-sensitive tasks
4. **Use filters** to focus on specific task types
5. **Enable dark mode** for comfortable night-time use
6. **Try keyboard shortcuts** for faster task management

## 🎯 Future Enhancements

Potential features for future versions:
- Task templates
- Recurring tasks
- Task sharing/collaboration
- Export/import functionality
- Advanced analytics
- Integration with calendar apps

---

**TaskMaster Pro** - Organize your life, one task at a time! ✨
