## ディレクトリ運用マニュアル（TanStack Start + Features 構成）

このプロジェクトでは、**「画面（routes）」と「機能（features）」を分ける**方針を基本としつつ、
将来チーム開発になっても第三者が迷わないように、各ディレクトリの役割を固定します。

ざっくりした方針:

- `src/routes` : URL ごとの画面・ルーティング
- `src/features/<feature>` : project / task など機能ごとのロジックと UI
- `src/shared` : 複数機能から共通利用される汎用部品
- `src/db` / `src/app` / `src/env` : インフラ・環境まわり

以下、ディレクトリごとのルールです。

---

## 1. `src/routes/`（画面・ルーティング層）

**目的**: 「URL ごとの画面」を定義する。TanStack Start の `createFileRoute` を書く場所。

- 置くもの
  - ルート定義: `createFileRoute(...)`
  - `loader` / `action`（必要なら）
  - ページコンポーネント（できるだけ薄く保つ）
- 置かないもの
  - 生の DB / API 呼び出しロジック（基本は `features` 経由）
  - 大きな UI 部品（テーブル・フォームなど）

### 1.1 具体例

- `src/routes/index.tsx`
  - `loader: () => getAllProjects()` で **features 層の関数**を呼ぶ
  - `Home` コンポーネントは `Route.useLoaderData()` でデータを受け取り、
    `ProjectTable projects={projects}` を表示するだけの薄いラッパにする

---

## 2. `src/features/<feature>/`（機能ごとのロジック＋UI）

`project` / `task` など、業務上のまとまり（ドメイン）ごとにディレクトリを分ける。

基本形:

```txt
src/features/project/
  api/
  services/
  compornents/
  pages/
  types/
```

`task` など他の機能も、原則この形にそろえる。

### 2.1 `types/` — 型・ドメイン定義

**目的**: 機能ごとの TypeScript 型を集約する。

- 置くもの
  - `Project`, `Task` などの型
  - ID 型や enum など、ドメインに関する型
- 利用側
  - `api` / `services` / `compornents` / `routes` から import して共通利用する

### 2.2 `api/` — 外部 IO（DB / HTTP）層

**目的**: DB・API など「外部とのやりとり」を 1 箇所に集約する。

- 置くもの
  - Drizzle / fetch / axios などの呼び出し
  - 例: `getAllProjects`, `createProject`, `getTasks`, `createTask`
- 役割
  - 「DB テーブル ⇔ 型」の変換と永続化処理を担当
  - 将来 API 経由や別ストレージに変えたときも、基本この層だけ直せばよいのが理想
- 置かないもの
  - バリデーションや業務ルール（必要になれば `services` へ）

### 2.3 `services/` — ビジネスロジック層（必要になったら利用）

**目的**: 業務ロジックやユースケースをまとめる場所。

- 置くもの（ロジックが増えてきたら）
  - 複数の `api` 関数を組み合わせる処理
  - バリデーション・権限チェック
  - ソートやフィルタなど、画面ごとに重複しやすい処理
- 例
  - `fetchAllProjects`（`getAllProjects` + 並び替え）
  - `createProjectWithValidation`
- ポイント
  - 最初は空でも OK
  - ロジックが複雑になってきたら、`routes` や `api` に直書きしている処理を少しずつ移す

### 2.4 `compornents/` — 機能専用 UI 部品

**目的**: 特定機能に強く依存する UI 部品をまとめる。

- 置くもの
  - `ProjectTable`, `TaskTable`, `ProjectForm`, `TaskForm` など
  - 列定義（`ColumnDef<Project>[]` など）とラッパコンポーネント
- 例（Project のテーブル）
  - `columns: ColumnDef<Project>[]` で項目とヘッダ名を定義
  - `ProjectTable` は `DataTable`（shared 側）に `projects` と `columns` を渡すだけ
- ポイント
  - ここには **「この機能で、何をどう見せるか」という UI 都合の情報だけ**を置く
  - TanStack Table のコア処理（`useReactTable` など）は shared の `DataTable` に寄せる

### 2.5 `pages/` — 機能単位の画面コンポーネント（必要になったら）

**目的**: 機能内の「画面単位」のコンポーネントをまとめる。

- 置くもの
  - `ProjectListPage`, `ProjectDetailPage` など
  - フィルタ・ページネーション・タブ切り替えなど、「画面全体の振る舞い」
- 利用側
  - `routes` から `ProjectListPage` などを呼び出して使う

---

## 3. `src/shared/components/`（共通 UI）

**目的**: 複数の機能から共通で使える汎用 UI を置く。

- 置くもの
  - レイアウト系: `Header`, `Footer`
  - テーマトグル: `ThemeToggle`
  - 汎用的な UI 部品: ボタン、モーダル、共通テーブルなど
- 置かないもの
  - Project / Task など、特定ドメインに依存する UI

### 3.1 `DataTable.tsx` — 共通テーブルレイアウト

**目的**: TanStack Table + Tailwind によるテーブルのレイアウト部分を共通化する。

- 受け取る props
  - `data: TData[]`
  - `columns: ColumnDef<TData, any>[]`
- やること
  - `useReactTable` でヘッダ・行を組み立てる
  - `<table>`, `<thead>`, `<tbody>`, `<tr>`, `<td>` の JSX と Tailwind でレイアウトする
- 利用パターン
  - Project 側で `columns: ColumnDef<Project>[]` を定義し、`ProjectTable` から `DataTable` を呼ぶ
  - Task 側でも同様に `TaskTable` を作れば、レイアウトは共通・データだけ差し替えられる

---

## 4. `src/db/`（DB スキーマ・インフラ層）

**目的**: DB 接続やテーブル定義など、インフラ寄りの関心事をまとめる。

- 置くもの
  - `schema/` … Drizzle のテーブル定義（`projects.ts`, `tasks.ts` など）
  - `index.ts` … DB クライアントの初期化
- 利用側
  - 基本的には `features/*/api` からのみ直接参照する
  - それ以外の層は、`api` を経由して DB に触る

---

## 5. 運用ルールまとめ

1. **画面を追加したいとき**
   - `src/routes/` にファイルを追加し、`createFileRoute` を定義する
   - データ取得は `features/<feature>/api` or `services` から行う
   - UI 部品は `features/<feature>/compornents` のコンポーネントを使う or 追加する

2. **新しい機能（feature）を追加したいとき**
   - `src/features/<newFeature>/` を作成する
   - 最低限:
     - `types/types.ts` に型定義
     - `api/repository.ts` にデータ取得・永続化処理
   - UI が増えてきたら:
     - `compornents/` にテーブルやフォーム
     - `pages/` に一覧や詳細の画面コンポーネント

3. **テーブルを増やしたいとき**
   - レイアウトは必ず `shared/components/DataTable.tsx` を使用する
   - 各機能側では:
     - `types` から型を import する
     - `columns: ColumnDef<型>[]` を定義する
     - `XXXTable`（例: `ProjectTable`, `TaskTable`）というラッパーを `compornents/` に作り、
       `DataTable` に `data` と `columns` を渡すだけにする

4. **ビジネスロジックが複雑になってきたとき**
   - まず `features/<feature>/services/service.ts` にロジックを切り出す
   - `routes` や `api` に書いていた処理を、少しずつ `services` 経由に寄せていく

このルールに従うことで、

- 「何をしたいときにどのディレクトリを見ればいいか」が常に一定になり、
- 将来、別の人が画面追加や機能拡張を行う場合でも迷いにくくなります。

