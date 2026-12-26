# Version 0.2.0 of the framework needs Node for a build, also when Bun starts it.
FROM node:24-alpine AS build
COPY --from=oven/bun:1.3.12-alpine /usr/local/bin/bun /usr/local/bin/
WORKDIR /app
COPY package.json bun.lock ./
RUN bun install --frozen-lockfile
COPY . .
RUN bun run build

FROM nginxinc/nginx-unprivileged:1-alpine-slim
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
EXPOSE 8080
