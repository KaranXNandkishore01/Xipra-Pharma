FROM node:22-alpine AS client-builder
WORKDIR /app/client
COPY client/package.json client/pnpm-lock.yaml ./
RUN corepack enable && pnpm install --frozen-lockfile
COPY client/ ./
RUN pnpm run build

FROM node:22-alpine AS production
WORKDIR /app/server
ENV NODE_ENV=production
COPY server/package.json server/pnpm-lock.yaml ./
RUN corepack enable && pnpm install --prod --frozen-lockfile
COPY server/ ./
COPY --from=client-builder /app/client/dist /app/client/dist

EXPOSE 5100
CMD ["node", "src/server.js"]
