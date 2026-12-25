# Build the Angular application
FROM node:24-alpine AS build
WORKDIR /app

COPY package.json package-lock.json ./
RUN npm ci

COPY angular.json tsconfig.json tsconfig.app.json tsconfig.spec.json .postcssrc.json ./
COPY public ./public
COPY src ./src

RUN npm run build

# Serve the built app with nginx, proxying /api to the backend
FROM nginx:1.29-alpine

COPY nginx.conf.template /etc/nginx/templates/default.conf.template
COPY docker/40-app-config.sh /docker-entrypoint.d/40-app-config.sh
RUN chmod +x /docker-entrypoint.d/40-app-config.sh

COPY --from=build /app/dist/family-tree-app/browser /usr/share/nginx/html

# The API location nginx proxies /api/ to (override at run time).
ENV API_UPSTREAM=host.docker.internal:8080
# The API base URL the browser uses (same origin through the nginx proxy).
ENV API_BASE_URL=/api/v1

EXPOSE 80
