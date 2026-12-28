FROM node:24-slim AS build
WORKDIR /app

# Ordlistan byggs först, med bara de filer den behöver. Då sparas den mellan uppdateringar av spelet.
COPY server/scripts/build-words.js server/scripts/
COPY server/dictionary server/dictionary
COPY server/game/board.js server/game/tileBag.js server/game/
RUN node server/scripts/build-words.js

COPY client/package*.json client/
RUN npm ci --prefix client
COPY server/package*.json server/
RUN npm ci --omit=dev --prefix server
COPY . .
RUN npm run build --prefix client

# Kör spelet, utan root
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app/server
COPY --from=build /app/server ./
COPY --from=build /app/client/dist ../client/dist
USER node
CMD ["sh", "-c", "node scripts/migrate.js && exec node index.js"]
