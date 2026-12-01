FROM node:22-alpine AS client
WORKDIR /app/client
COPY client/package*.json ./
RUN npm ci
COPY client ./
RUN npm run build

FROM node:22-alpine
WORKDIR /app
COPY server/package*.json ./server/
RUN npm --prefix server ci --omit=dev
COPY server/src ./server/src
COPY --from=client /app/client/dist ./client/dist
ENV PORT=5050
EXPOSE 5050
CMD ["node", "server/src/index.js"]
