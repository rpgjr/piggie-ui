# Build the site, then serve it with nginx. nginx also forwards /api to the backend,
# so the browser sees one address and the refresh cookie works without CORS or SameSite=None.
FROM node:24-alpine AS build
WORKDIR /app
COPY package.json package-lock.json ./
# npm install, not npm ci: the lock file is made on macOS and lacks Linux-only optional packages.
RUN npm install --no-audit --no-fund
COPY . .
RUN npm run build

FROM nginx:1.29-alpine
# Files in /etc/nginx/templates get ${VARIABLES} filled from the container environment at start.
COPY nginx.conf /etc/nginx/templates/default.conf.template
COPY --from=build /app/dist /usr/share/nginx/html
ENV API_UPSTREAM=http://api:8080
EXPOSE 80
