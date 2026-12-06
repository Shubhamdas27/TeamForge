FROM node:22-alpine AS base
RUN apk add --no-cache openssl
RUN corepack enable && corepack prepare pnpm@12.16.1 --activate
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile --config.node-linker=hoisted

FROM base AS prod-deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
ENV PRISMA_SKIP_POSTINSTALL_GENERATE=1
RUN pnpm install --prod --frozen-lockfile --config.node-linker=hoisted

FROM deps AS builder
COPY prisma ./prisma
COPY src ./src
COPY tsconfig.json tsconfig.build.json ./
RUN pnpm db:generate && pnpm build

FROM node:22-alpine AS runner
RUN apk add --no-cache openssl
ENV NODE_ENV=production
WORKDIR /app
COPY --from=prod-deps /app/node_modules ./node_modules
RUN rm -rf /app/node_modules/.pnpm/@prisma+client*/node_modules/.prisma
COPY --from=builder /app/node_modules/.prisma ./node_modules/.prisma
COPY --from=builder /app/dist ./dist
COPY --from=builder /app/prisma ./prisma
COPY --from=builder /app/package.json ./package.json

RUN chown -R node:node /app
USER node

EXPOSE 4000
CMD ["node", "dist/server.js"]
