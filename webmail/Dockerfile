FROM node:20-alpine AS base
WORKDIR /app
RUN apk upgrade --no-cache && \
    addgroup -S appgroup && adduser -S appuser -G appgroup

# Dependencies
FROM base AS deps
COPY package*.json ./
RUN npm ci --only=production

# Final runtime — node binary only, npm removed to eliminate npm-internal CVEs
FROM base AS runner
ENV NODE_ENV=production
COPY --from=deps /app/node_modules ./node_modules
COPY src/ ./src/
COPY package.json ./

RUN npm uninstall -g npm corepack && \
    chown -R appuser:appgroup /app
USER appuser

EXPOSE 3000
HEALTHCHECK --interval=30s --timeout=5s --start-period=10s CMD node -e "require('http').get('http://localhost:3000/health', r => process.exit(r.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

CMD ["node", "src/index.js"]
