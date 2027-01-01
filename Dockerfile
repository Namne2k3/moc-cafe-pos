# syntax=docker/dockerfile:1
FROM node:24.24.0-bookworm-slim AS build
WORKDIR /srv/moc
COPY package*.json ./
RUN npm ci --no-audit --no-fund
COPY . .
RUN npm run build && npm prune --omit=dev --no-audit --no-fund

FROM node:24.24.0-bookworm-slim AS runtime
WORKDIR /srv/moc
ENV NODE_ENV=production PORT=4290 HOST=0.0.0.0 AUTO_BACKUP=false
COPY --from=build /srv/moc/node_modules ./node_modules
COPY --from=build /srv/moc/dist ./dist
COPY db/migrations ./db/migrations
COPY apps/api/fonts ./apps/api/fonts
COPY --chmod=0644 package.json ./
COPY docs/Tabler-LICENSE docs/HINH-ANH.md ./docs/
# Keep root ownership. Explicit modes also cover private checkouts and builders
# that interpret symbolic COPY --chmod differently for nested directories.
RUN chmod 0755 /srv /srv/moc apps apps/api db \
 && find dist db/migrations apps/api/fonts docs -type d -exec chmod 0755 {} + \
 && find dist db/migrations apps/api/fonts docs -type f -exec chmod 0644 {} +
USER node
RUN test -r dist/web/index.html && test -r dist/api/main.js && test ! -w dist/web/index.html
EXPOSE 4290
CMD ["node", "dist/api/main.js"]
