FROM node:22-alpine

WORKDIR /app

# Install dependencies first (this layer is cached when only code changes)
COPY package*.json ./
RUN npm install --omit=dev

COPY src ./src
COPY public ./public

ENV PORT=3000
EXPOSE 3000

CMD ["node", "src/server.js"]
