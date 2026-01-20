# Task Dependency Tracker

## Overview

Full-stack task dependency tracker with Django REST Framework + MySQL backend and React + Tailwind frontend. Includes circular dependency detection, automatic status updates, and an SVG-based dependency graph.

---

## Prerequisites

- Python 3.10+
- Node.js 18+
- MySQL 8+

---

## Backend Setup (Django)

1. Create and activate a virtual environment.
2. Install dependencies:
   - `pip install django==4.2 djangorestframework mysqlclient`
3. Configure MySQL connection via environment variables:
   - `MYSQL_DATABASE=task_dependency_tracker`
   - `MYSQL_USER=root`
   - `MYSQL_PASSWORD=your_password`
   - `MYSQL_HOST=127.0.0.1`
   - `MYSQL_PORT=3306`
4. Run migrations:
   - `python manage.py makemigrations`
   - `python manage.py migrate`
5. Start server:
   - `python manage.py runserver`

Backend runs at: http://localhost:8000

---

## Frontend Setup (React + Tailwind)

1. Install dependencies:
   - `npm install`
2. Start dev server:
   - `npm run dev`

Frontend runs at: http://localhost:5173

---

## API Summary

- POST /api/tasks/
- GET /api/tasks/
- PATCH /api/tasks/{task_id}/
- POST /api/tasks/{task_id}/dependencies/
- DELETE /api/tasks/{task_id}/

---

## Notes

- Circular dependencies are blocked with clear error messages and cycle path.
- Task status automatically recalculates based on dependency status.
- Deleting a task removes its dependencies and updates dependents.
- PATCH supports basic concurrency checks with `updated_at`.
