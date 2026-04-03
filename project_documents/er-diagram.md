# ER 図（現行スキーマ・将来計画）

`src/db/schema/schema.ts`（Drizzle）およびプロダクト予定（`implementation-status.md`）に基づく図です。  
GitHub や VS Code の Mermaid プレビュー、または [Mermaid Live Editor](https://mermaid.live/) で表示できます。

---

## 1. 現行 ER 図（`schema.ts` 準拠）

### 1.1 概要

| エンティティ | 役割 |
|-------------|------|
| **users** | 利用者。`hourly_rate` は現行値（`work_logs` ではスナップショット保存） |
| **projects** | プロジェクト（期限・予算） |
| **project_members** | プロジェクトとユーザーの多対多＋ロール（`manager` / `leader` / `member`）。プロジェクトあたりマネージャーは 1 人（部分ユニーク） |
| **wbs_nodes** | WBS ツリー。`parent_id` で自己参照（※テーブル定義上は FK 未付与。relations で親子表現） |
| **tickets** | チケット（タスク）。プロジェクト必須、WBS ノード・担当者は任意 |
| **work_logs** | チケットへの作業時間記録（日付・時間・その時点の単価スナップショット） |

**ENUM**

- `project_role`: `manager` | `leader` | `member`
- `ticket_status`: `todo` | `doing` | `done` | `blocked`

**未接続カラム（現行）**

- `users.rate_id` … UUID だが参照先テーブルは未定義（将来の単価マスタ等を想定しうる）

### 1.2 Mermaid（現行）

```mermaid
erDiagram
  users {
    uuid id PK
    uuid rate_id
    varchar name
    varchar email UK
    numeric hourly_rate
    timestamp created_at
  }

  projects {
    uuid id PK
    varchar name
    date deadline
    numeric budget
    timestamp created_at
  }

  project_members {
    uuid id PK
    uuid project_id FK
    uuid user_id FK
    varchar role
  }

  wbs_nodes {
    uuid id PK
    uuid project_id FK
    uuid parent_id
    varchar name
    date start_date
    date end_date
    int sort_order
  }

  tickets {
    uuid id PK
    uuid project_id FK
    uuid wbs_node_id FK
    varchar title
    text description
    uuid assignee_id FK
    varchar status
    numeric estimate_hours
    timestamp created_at
  }

  work_logs {
    uuid id PK
    uuid ticket_id FK
    uuid user_id FK
    numeric hours
    date work_date
    numeric hourly_rate_snapshot
  }

  users ||--o{ project_members : joins
  projects ||--o{ project_members : has
  projects ||--o{ wbs_nodes : has
  wbs_nodes ||--o{ wbs_nodes : parent_child
  projects ||--o{ tickets : has
  wbs_nodes ||--o{ tickets : links
  users ||--o{ tickets : assignee
  tickets ||--o{ work_logs : has
  users ||--o{ work_logs : logs
```

---

## 2. 将来計画 ER 図（拡張案）

以下は **実装予定・よくある拡張** を足した **目標像** です。マイグレーションは段階的に行う想定です。

### 2.1 追加・変更の意図

| 追加 | 理由 |
|------|------|
| **rate_grades**（仮称） | `users.rate_id` の参照先。等級・デフォルト単価のマスタ化 |
| **sessions** | 本番認証（セッション / Cookie ベース） |
| **oauth_accounts**（任意） | OAuth 連携時の外部 ID と users の紐付け |
| **ticket_comments** | チケットへのコメント・履歴表示 |
| **wbs_nodes.parent_id に DB 上の FK** | 整合性担保（自己参照制約。PostgreSQL で再帰制約の設計要検討） |
| **projects に `archived_at` 等** | アーカイブ・一覧フィルタ（列追加のみの例） |

※ ラベル・添付ファイル・通知・監査ログなどは必要になった段階で別表として増やす想定。

### 2.2 Mermaid（将来案）

```mermaid
erDiagram
  rate_grades {
    uuid id PK
    varchar code UK
    varchar label
    numeric default_hourly_rate
  }

  users {
    uuid id PK
    uuid rate_id FK
    varchar name
    varchar email UK
    numeric hourly_rate
    timestamp created_at
  }

  sessions {
    uuid id PK
    uuid user_id FK
    varchar token_hash
    timestamp expires_at
    timestamp created_at
  }

  oauth_accounts {
    uuid id PK
    uuid user_id FK
    varchar provider
    varchar provider_account_id
  }

  projects {
    uuid id PK
    varchar name
    date deadline
    numeric budget
    timestamp created_at
    timestamp archived_at
  }

  project_members {
    uuid id PK
    uuid project_id FK
    uuid user_id FK
    varchar role
  }

  wbs_nodes {
    uuid id PK
    uuid project_id FK
    uuid parent_id FK
    varchar name
    date start_date
    date end_date
    int sort_order
  }

  tickets {
    uuid id PK
    uuid project_id FK
    uuid wbs_node_id FK
    varchar title
    text description
    uuid assignee_id FK
    varchar status
    numeric estimate_hours
    timestamp created_at
    timestamp updated_at
  }

  ticket_comments {
    uuid id PK
    uuid ticket_id FK
    uuid author_id FK
    text body
    timestamp created_at
  }

  work_logs {
    uuid id PK
    uuid ticket_id FK
    uuid user_id FK
    numeric hours
    date work_date
    numeric hourly_rate_snapshot
  }

  rate_grades ||--o{ users : rate
  users ||--o{ sessions : has
  users ||--o{ oauth_accounts : has
  users ||--o{ project_members : joins
  projects ||--o{ project_members : has
  projects ||--o{ wbs_nodes : has
  wbs_nodes ||--o{ wbs_nodes : parent_child
  projects ||--o{ tickets : has
  wbs_nodes ||--o{ tickets : links
  users ||--o{ tickets : assignee
  tickets ||--o{ ticket_comments : has
  users ||--o{ ticket_comments : author
  tickets ||--o{ work_logs : has
  users ||--o{ work_logs : logs
```

---

## 3. アプリ層との対応メモ

- アプリコードでは歴史的に **`tasks` テーブル名**を想定した repository があった一方、スキーマ上の実体は **`tickets`** です。ER は **DB の真実（tickets）** に合わせています。
- 図を更新するときは **`schema.ts` と Drizzle マイグレーション**を正とし、本ファイルの Mermaid を同期させてください。
