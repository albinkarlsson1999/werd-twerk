# Bygger klienten och ordlistan
FROM node:24-slim AS build
WORKDIR /app
COPY client/package*.json client/
RUN npm ci --prefix client
COPY server/package*.json server/
RUN npm ci --omit=dev --prefix server
COPY . .
RUN npm run build --prefix client && npm run build:words --prefix server

# Kör spelet, utan root
FROM node:24-slim
ENV NODE_ENV=production
WORKDIR /app/server
COPY --from=build /app/server ./
COPY --from=build /app/client/dist ../client/dist
USER node
CMD ["sh", "-c", "node scripts/migrate.js && exec node index.js"]
