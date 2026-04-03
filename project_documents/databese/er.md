# ER

## 概要
```
users
  │
  └─ project_members ───── projects
                                │
                                │
                                └──── tasks
                                         │
                   ┌─────────────────────┼──────────────────┐
                   │                     │                  │
           task_dependencies      task_comments       task_history
```

## 詳細
```
+-------------+
| users       |
+-------------+
| id (PK)     |
| name        |
| email       |
| password    |
| created_at  |
+-------------+

        │
        │
        │
        ▼

+------------------+
| project_members  |
+------------------+
| id (PK)          |
| project_id (FK)  |
| user_id (FK)     |
| role             |
| joined_at        |
+------------------+

        │
        │
        ▼

+-------------+
| projects    |
+-------------+
| id (PK)     |
| name        |
| description |
| created_by  |
| archived    |
| created_at  |
+-------------+

        │
        │
        ▼

+-------------+
| tasks       |
+-------------+
| id (PK)     |
| project_id  |
| parent_task |
| title       |
| description |
| status      |
| assignee_id |
| start_date  |
| due_date    |
| progress    |
| sort_order  |
| created_at  |
| updated_at  |
+-------------+
```

## 実装MVP
users
projects
project_members
tasks