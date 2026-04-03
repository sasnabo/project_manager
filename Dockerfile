# 開発向け（Vite要件クリア＆最短で動く）
FROM node:22

# 1) 作業ディレクトリ
WORKDIR /app

# 2) 依存を先に解決してキャッシュ有効化
#   - lockfile があるなら CI（再現性担保）、ないなら npm i へフォールバック
COPY package*.json ./
RUN npm ci || npm i

# 3) 残りのソース
COPY . .

# 4) Vite をコンテナ外に公開
#    - Vite v7 は Node 20.19+ / 22.12+ が必須（node:22 で満たす）
#    - dev サーバが 0.0.0.0 で待ち受けるよう、環境変数で明示しておくのが無難
ENV HOST=0.0.0.0 \
    PORT=3000

EXPOSE 3000
CMD ["npm","run","dev"]
