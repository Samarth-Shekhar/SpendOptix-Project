FROM node:20-alpine

WORKDIR /app

# Copy workspace manifests first for layer caching
COPY package.json package-lock.json ./
COPY server/package.json ./server/
COPY client/package.json ./client/

RUN npm ci

# Copy application source, shared types, and data
COPY shared ./shared
COPY data ./data
COPY server ./server
COPY client ./client

# Build data pipeline, TypeScript server, and Vite frontend
RUN npm run build

ENV NODE_ENV=production
ENV PORT=3010
ENV DATA_STORE_DRIVER=json

EXPOSE 3010

CMD ["npm", "start"]
