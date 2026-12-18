FROM node:22-slim

WORKDIR /app

COPY package.json package-lock.json ./
COPY BackEnd/package.json ./BackEnd/package.json
COPY FrontEnd/package.json ./FrontEnd/package.json

ENV CI=true
RUN npm ci --workspace=BackEnd --omit=dev

COPY BackEnd ./BackEnd

WORKDIR /app/BackEnd
RUN chown -R node:node /app
USER node

ENV NODE_ENV=production
EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=10s --retries=3 \
  CMD node -e "require('http').get('http://localhost:8080/healthz', (res) => process.exit(res.statusCode === 200 ? 0 : 1)).on('error', () => process.exit(1))"

CMD ["npm", "run", "start:prod"]
