# Modular Web Platform

A scalable, modular web platform built with **React (Vite)** and **NestJS**.

## 🚀 Getting Started

### Prerequisites
- Node.js (v18+ recommended)
- npm

### Installation

1.  **Install Backend Dependencies**
    ```bash
    cd backend
    npm install
    ```

2.  **Install Frontend Dependencies**
    ```bash
    cd frontend
    npm install
    ```

## 🏃‍♂️ Running the Project

You need to run both the backend and frontend terminals simultaneously.

### 1. Start Backend (API)
In a terminal:
```bash
cd backend
npm run start:dev
```
*Server will start at `http://localhost:3000`*

### 2. Start Frontend (UI)
In a **new** terminal:
```bash
cd frontend
npm run dev
```
*App will start at `http://localhost:5173` (check terminal for exact port)*

## 🧪 How to Test

1.  Open your browser at the Frontend URL (e.g., `http://localhost:5173`).
2.  **Dashboard**: Verify the layout and summary cards.
3.  **Tasks Module**:
    - Go to "Tasks" in the sidebar.
    - Click "New Task" to create a record.
    - Verify it appears in the list.
    - Try editing and deleting.

## 📂 Architecture

- **`/core`**: Shared layout, authentication, and global styles. Business logic should NOT be here.
- **`/modules`**: Feature-specific code (e.g., Tasks, Customers). Each module is self-contained.

For details on adding new modules, see [Module Creation Guide](file:///C:/Users/uliss/.gemini/antigravity/brain/dac18d73-e114-492f-b6a8-db8cb4efb942/module_creation_guide.md).
