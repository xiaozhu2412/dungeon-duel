FROM node:20-alpine
WORKDIR /app
ENV NODE_ENV=production PORT=80 HOST=0.0.0.0
COPY package.json package-lock.json ./
RUN npm ci --omit=dev --registry=https://registry.npmmirror.com
COPY . .
EXPOSE 80
CMD ["node", "server.cjs"]
