# syntax=docker/dockerfile:1
# Naseej Al Jute storefront (Next.js standalone): production image.
# NEXT_PUBLIC_* values are compiled into the bundle, so pass them as build args:
#   docker build -t aljute-web \
#     --build-arg NEXT_PUBLIC_SITE_URL=https://aljute.sa \
#     --build-arg NEXT_PUBLIC_CMS_URL=https://cms.aljute.sa \
#     --build-arg NEXT_PUBLIC_MEDIA_URL=https://media.aljute.sa ./web
FROM node:22-bookworm-slim AS base
WORKDIR /app
ENV NEXT_TELEMETRY_DISABLED=1

FROM base AS deps
COPY package.json package-lock.json ./
RUN npm ci --no-audit --no-fund && npm cache clean --force

FROM deps AS build
ARG NEXT_PUBLIC_SITE_URL=http://localhost:3000
ARG NEXT_PUBLIC_CMS_URL=http://localhost:1337
ARG NEXT_PUBLIC_MEDIA_URL=
ARG IMAGES_UNOPTIMIZED=false
# CMS address used while pre-rendering. If it is unreachable the build still succeeds; pages fill in
# on first request (ISR) or when the CMS publish webhook calls /api/revalidate.
ARG CMS_URL=http://localhost:1337
ENV NEXT_PUBLIC_SITE_URL=$NEXT_PUBLIC_SITE_URL NEXT_PUBLIC_CMS_URL=$NEXT_PUBLIC_CMS_URL \
    NEXT_PUBLIC_MEDIA_URL=$NEXT_PUBLIC_MEDIA_URL IMAGES_UNOPTIMIZED=$IMAGES_UNOPTIMIZED \
    CMS_URL=$CMS_URL NODE_ENV=production
COPY . .
RUN npm run build

FROM base AS runtime
ENV NODE_ENV=production HOSTNAME=0.0.0.0 PORT=3000
COPY --from=build --chown=node:node /app/.next/standalone ./
USER node
EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=30s --retries=3 \
  CMD node -e "fetch('http://127.0.0.1:'+(process.env.PORT||3000)+'/api/health').then(r=>process.exit(r.ok?0:1)).catch(()=>process.exit(1))"
CMD ["node", "server.js"]
