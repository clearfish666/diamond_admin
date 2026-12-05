FROM node:14-bullseye AS build
WORKDIR /app
COPY package.json ./
COPY .build-tools/git/config /root/.config/git/config
RUN npm install --no-audit --no-fund

COPY . .
ENV VUE_APP_BASE_API=/admin/
RUN npm run build:prod

FROM nginx:alpine
COPY docker/nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html
