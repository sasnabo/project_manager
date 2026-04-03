# ZenTask — 実装状況と今後の予定

最終更新: 2026-03-31（コードベースに基づくスナップショット）

---

## 1. 技術スタック（概要）

| 領域 | 採用 |
|------|------|
| フレームワーク | TanStack Start（React 19） |
| ルーティング | TanStack Router（ファイルベース、`routeTree.gen.ts`） |
| データ取得 | TanStack Query（プロバイダ・Devtools あり） |
| DB | PostgreSQL + Drizzle ORM |
| スタイル | Tailwind CSS v4、`styles.css` の CSS 変数（テーマ・サイドバー等） |

---

## 2. 実装済み機能

### 2.1 アプリシェル・レイアウト

- **ルートレイアウト**（`src/routes/__root.tsx`）
  - `loader` で **現在ユーザー**（`getCurrentUser`）と **全プロジェクト一覧**（`getAllProjects`）を並列取得
  - **ヘッダー**（`Header`）、**左サイドバー**（`LeftNavigator`）、**メイン**（`Outlet`）、**フッター**（`Footer`）の構成
- **ビューポート固定レイアウト**
  - `body` を `h-dvh` + `overflow-hidden` とし、**縦スクロールはメイン列（`.page-content`）のみ**
  - サイドバーはヘッダー下から画面下端まで常に表示される想定のレイアウト

### 2.2 左ナビゲーション（`LeftNavigator`）

- **汎用 API**: `title` + `LeftNavItem[]`（`id` / `label` / `to` / `params`）
- **オプション**: 検索（`showSearch`、`getSearchText`、空・不一致メッセージ）
- **折りたたみ**: トグルボタンで幅切り替え（展開 `w-64` / 折りたたみ `w-[52px]`）
  - 折りたたみ時はラベル先頭 2 文字 + `title` / `aria-label` で識別
  - 状態は `localStorage` キー `zen-left-nav-collapsed` に保存
- **プロジェクト連携**: `src/features/project/navigation.ts` の `projectsToSidebarItems` で一覧を `LeftNavItem` に変換し、ルートから `items` として渡す

### 2.3 ヘッダー・テーマ

- ロゴ・**Home**・外部 **Docs** リンク
- **ThemeToggle**: ライト / ダーク / システム連動（`localStorage` + 初期スクリプト）
- ログイン表示として **先頭ユーザーの名前**を表示（`getCurrentUser` の結果）。`/settings` へのリンクあり（※ルート未定義、下記「予定」参照）

### 2.4 ルーティング・画面

| パス | 内容 |
|------|------|
| `/` | `DashboardPage`（`features/dashboard/dashboard-page.tsx`）。現状は「ユーザーダッシュボード予定地」のプレースホルダ文言 |
| `/projects/$projectId/dashboard` | `ProjectDashboard`。プロジェクト名付きのプレースホルダ |
| `/projects/$projectId` | 子ルートのためのレイアウト（`Outlet` のみ） |

### 2.5 プロジェクト機能（データ・UI部品）

- **Repository**（`features/project/repository.ts`）  
  - `getAllProjects` / `getProjectById`（`createServerFn`）
- **型**（`features/project/types.ts`）  
  - Drizzle の `projects` テーブル由来の `Project` 型
- **ProjectTable**（`project-table.tsx`）  
  - `@tanstack/react-table` + 共有 `DataTable`。プロジェクト名列のみ
  - 行クリックでダッシュボードへ遷移する処理は **コメントアウト**（未接続）
- **ディレクトリ**: `features/project` はフラット構成（`pages/` 等の深い階層は整理済み）

### 2.6 認証・ユーザー

- **getCurrentUser**（`shared/auth/index.ts`）  
  - DB の `users` から **先頭 1 件**を返す簡易実装（本番向けセッション認証ではない）

### 2.7 共有 UI

- `DataTable`（汎用テーブル）
- `Footer`（コピーライト等）
- `utils.cn`（`clsx` + `tailwind-merge`）

### 2.8 インフラ

- `src/db`、Drizzle 設定、`src/env.ts`
- Docker / `docker-compose`（リポジトリに存在）
- シードスクリプト（`scripts/seed/`）

---

## 3. 部分的・未完成・既知の課題

- **ホーム `/`**: 現状はダッシュボードプレースホルダのみ。**プロジェクト一覧テーブル**（`ProjectTable`）はルートからは未使用（以前は root の `projects` と組み合わせる案あり）
- **タスク機能**（`features/task/`）: `task.repository` 等はあるが、**スキーマの `tasks` エクスポート**と整合していない箇所があり、型チェックでエラーになる可能性あり
- **`/settings`**: ヘッダーにリンクがあるが **対応する `routes` ファイルなし**（404 になりうる）
- **ダッシュボード / テンプレート feature**: `dashboard`・`template` 配下にプレースホルダファイル（`export {}` 等）が多く、**業務ロジック未実装**

---

## 4. これから実装する機能の予定（推奨の優先度付き）

以下はコード上のプレースホルダ・コメント・リンクから読み取れる「次の一手」と、一般的なプロダクト拡張を併記した **予定リスト**です。優先度はプロジェクト方針に合わせて調整してください。

### 4.1 短期（画面・ナビの完成度）

1. **ホーム画面の中身**  
   - ユーザーダッシュボードとしてウィジェット化するか、`ProjectTable` + root の `projects` で一覧を出すかを決め、実装を一本化する  
2. **プロジェクトダッシュボード**（`/projects/$projectId/dashboard`）  
   - KPI、直近タスク、メンバーなどの配置（現状は文言のみ）  
3. **ProjectTable の行クリック**  
   - コメントアウト済みの `navigate` を有効化し、該当プロジェクトのダッシュボードへ遷移  
4. **`/settings` ルート**  
   - 実装するか、リンクを外すかを決める  

### 4.2 中期（タスク・WBS・認証）

5. **タスク一覧 / ツリー**  
   - `task.service` / `task.tree` / `findTasksByProject` をスキーマと接続し、プロジェクト配下の UI を追加  
6. **DB スキーマと feature の整合**  
   - `tasks` 等のテーブル定義の export と repository を揃え、ビルド・型チェックを通す  
7. **認証**  
   - セッション / OAuth 等に差し替え、`getCurrentUser` を実ユーザーに紐づける  
8. **プロジェクト作成**  
   - `repository.ts` 内コメントアウトの `createProject` を要件に合わせて実装  

### 4.3 長期（品質・体験）

9. **LeftNavigator**  
   - `LeftNavItem` に任意アイコンを付けられるようにし、折りたたみ時の識別性を上げる  
10. **モバイル**  
    - サイドバーをドロワー化するなど、狭い幅での UX  
11. **テスト・E2E**  
    - クリティカルなルートと loader のテスト追加  
12. **ドキュメント**  
    - `architecture.md` のディレクトリ例を、現在のフラットな `features` 構成に合わせて更新  

---

## 5. 関連ドキュメント

- ディレクトリ方針の詳細: `project_documents/architecture.md`（※一部、リネーム前の階層例が残っている可能性あり）
- 開発の入り口: リポジトリ直下 `README.md`

---

## 6. 更新方法

機能追加・完了した項目は、本ファイルの **§2 / §3 / §4** を都度更新し、日付（§1 付近）を変えると、チーム内で状態が共有しやすくなります。
