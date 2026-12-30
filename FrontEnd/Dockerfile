FROM node:22-alpine AS builder

WORKDIR /app

COPY package.json package-lock.json ./
COPY BackEnd/package.json ./BackEnd/package.json
COPY FrontEnd/package.json ./FrontEnd/package.json

ENV CI=true
RUN npm ci --workspace=FrontEnd

COPY FrontEnd ./FrontEnd
RUN npm run build --workspace=FrontEnd

FROM nginxinc/nginx-unprivileged:1.27-alpine

ENV VITE_API_URL=http://localhost:8080/api/v1
ENV VITE_SOCKET_URL=http://localhost:8080
ENV VITE_PAYPAL_CLIENT_ID=
ENV VITE_PAYPAL_CURRENCY=USD

COPY --chown=nginx:nginx FrontEnd/nginx.conf /etc/nginx/conf.d/default.conf
COPY --chown=nginx:nginx FrontEnd/docker-entrypoint.d/40-env-config.sh /docker-entrypoint.d/40-env-config.sh
USER root
RUN sed -i 's/\r$//' /docker-entrypoint.d/40-env-config.sh && chmod +x /docker-entrypoint.d/40-env-config.sh
USER nginx
COPY --chown=nginx:nginx FrontEnd/public/env-config.template.js /usr/share/nginx/html/env-config.template.js
COPY --chown=nginx:nginx --from=builder /app/FrontEnd/dist /usr/share/nginx/html

EXPOSE 8080

HEALTHCHECK --interval=30s --timeout=5s --start-period=5s --retries=3 \
  CMD wget --no-verbose --tries=1 --spider http://localhost:8080/healthz || exit 1
