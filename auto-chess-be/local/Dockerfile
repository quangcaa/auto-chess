FROM node:24-bookworm-slim AS frontend
WORKDIR /web
COPY auto-chess-fe-2/package*.json ./
RUN npm ci --no-audit --no-fund
COPY auto-chess-fe-2/ ./
RUN VITE_API_URL=/api npm run build

FROM node:24-bookworm-slim
WORKDIR /app
COPY auto-chess-be/package*.json ./
# The startup migrations need sequelize-cli.
RUN npm ci --include=dev --no-audit --no-fund
COPY auto-chess-be/ ./
COPY --from=frontend /web/dist ./dist
USER node
EXPOSE 3333
CMD ["sh", "-ec", "node_modules/.bin/sequelize db:migrate && node_modules/.bin/sequelize db:seed:all && exec node index.js"]
