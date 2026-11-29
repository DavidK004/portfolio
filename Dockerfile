# syntax=docker/dockerfile:1
# Production image for Coolify (overview.md → Deployment). Coolify passes the build variables as build args.

FROM node:24-slim AS base
ENV NEXT_TELEMETRY_DISABLED=1
RUN corepack enable
WORKDIR /app

FROM base AS deps
COPY package.json pnpm-lock.yaml pnpm-workspace.yaml ./
RUN pnpm install --frozen-lockfile

FROM base AS build
COPY --from=deps /app/node_modules ./node_modules
# Declared after the dependency layer, so a new SOURCE_COMMIT doesn't invalidate the install cache.
# `pnpm build` (not `next build`) also runs the CONTENT-16 launch check, which reads ALLOW_INDEXING.
ARG SITE_URL
ARG ALLOW_INDEXING
ARG UMAMI_WEBSITE_ID
ARG SOURCE_COMMIT
COPY . .
RUN pnpm build

FROM node:24-slim AS runtime
ENV NODE_ENV=production \
    NEXT_TELEMETRY_DISABLED=1 \
    PORT=3000 \
    HOSTNAME=0.0.0.0
WORKDIR /app
COPY --from=build --chown=node:node /app/.next/standalone ./
COPY --from=build --chown=node:node /app/.next/static ./.next/static
COPY --from=build --chown=node:node /app/public ./public
# The node image's built-in non-root user (uid 1000), OPS-06.
USER node
EXPOSE 3000
# The slim image has no curl or wget, so the check uses Node's fetch.
HEALTHCHECK --interval=30s --timeout=5s --start-period=20s --retries=3 \
  CMD ["node", "-e", "fetch('http://127.0.0.1:3000/').then((response) => process.exit(response.ok ? 0 : 1), () => process.exit(1))"]
CMD ["node", "server.js"]
