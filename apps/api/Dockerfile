# Stage 1: Build
FROM node:26-trixie-slim AS builder
WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/

RUN npm ci

COPY . .

RUN npm run build -w apps/api

# Stage 2: Runtime
FROM node:26-trixie-slim AS runtime

WORKDIR /app

COPY package.json package-lock.json ./
COPY apps/api/package.json ./apps/api/
COPY apps/web/package.json ./apps/web/

RUN npm ci --omit=dev -w apps/api

COPY --from=builder /app/apps/api/dist ./apps/api/dist

ENV NODE_ENV=production

EXPOSE 3000

CMD ["npm", "run", "start:prod", "-w", "apps/api"]
