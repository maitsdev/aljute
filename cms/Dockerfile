# syntax=docker/dockerfile:1
# Naseej Al Jute CMS (Strapi 5): production image for any container platform.
#   docker build -t aljute-cms ./cms
FROM node:22-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1 STRAPI_TELEMETRY_DISABLED=true

# ---- dependencies
# better-sqlite3 and sharp ship prebuilt binaries for node 22 on glibc, so no
# compiler is needed. If your platform has no prebuild, build with
#   --build-arg BUILD_TOOLS=1
FROM base AS deps
ARG BUILD_TOOLS=0
RUN if [ "$BUILD_TOOLS" = "1" ]; then \
      apt-get update && apt-get install -y --no-install-recommends python3 make g++ \
      && rm -rf /var/lib/apt/lists/*; \
    fi
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund && npm cache clean --force

# ---- admin panel build
FROM deps AS build
COPY . .
ENV NODE_ENV=production
RUN npm run build

# ---- runtime
FROM base AS runtime
ENV NODE_ENV=production HOST=0.0.0.0 PORT=1337 IS_PROXIED=true
COPY --from=deps --chown=node:node /app/node_modules ./node_modules
COPY --from=build --chown=node:node /app ./
RUN rm -rf .env .tmp && mkdir -p public/uploads .tmp && chown -R node:node public/uploads .tmp
USER node
EXPOSE 1337
# Strapi answers 204 on /_health once it has booted
HEALTHCHECK --interval=30s --timeout=5s --start-period=90s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||1337)+'/_health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "node_modules/@strapi/strapi/bin/strapi.js", "start"]
