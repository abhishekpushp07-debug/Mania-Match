FROM node:24-bookworm-slim
WORKDIR /game
COPY --chown=node:node public ./public
COPY --chown=node:node server ./server
COPY --chown=node:node legacy/ ./legacy/
COPY --chown=node:node server.mjs ./
RUN mkdir -p /game/data && chown node:node /game/data
USER node
EXPOSE 3000
CMD ["node", "server.mjs"]
