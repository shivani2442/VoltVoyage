FROM node:22-bookworm-slim
WORKDIR /app
COPY backend2/package*.json ./
RUN npm ci --omit=dev && npm cache clean --force
COPY --chown=node:node backend2/ ./
USER node
EXPOSE 5000
CMD ["node", "index.js"]
