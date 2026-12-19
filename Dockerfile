FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=8793 HOST=0.0.0.0
COPY package.json package-lock.json ./
RUN npm ci --omit=dev
COPY . .
EXPOSE 8793
CMD ["node", "server.cjs"]
