FROM node:22-bookworm-slim
WORKDIR /app
ENV NODE_ENV=production
ENV PORT=10000
COPY --chown=node:node package.json server.js index.html ./
COPY --chown=node:node server/ ./server/
COPY --chown=node:node dist/ ./dist/
COPY --chown=node:node assets/ ./assets/
COPY --chown=node:node characters/ ./characters/
USER node
EXPOSE 10000
CMD ["node", "server.js"]
