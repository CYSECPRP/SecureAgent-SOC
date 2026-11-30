# Builds the website and serves it with Caddy. deploy/Caddyfile sends /api, /ws and /docs to the backend.
FROM node:22-alpine AS build

WORKDIR /app
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build

FROM caddy:2
COPY --from=build /app/dist /srv
