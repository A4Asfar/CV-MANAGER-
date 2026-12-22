FROM node:22-alpine AS ui
WORKDIR /app/frontend
COPY frontend/package*.json ./
RUN npm ci
COPY frontend/ ./
RUN npm run build

FROM node:22-alpine
ENV NODE_ENV=production DATA_DIR=/data PORT=3001
WORKDIR /app/backend
COPY backend/package*.json ./
RUN npm ci --omit=dev
COPY backend/ ./
COPY frontend/src/lib ../frontend/src/lib
COPY frontend/src/data ../frontend/src/data
COPY --from=ui /app/frontend/dist ../frontend/dist
VOLUME /data
EXPOSE 3001
USER node
CMD ["node", "src/server.js"]
