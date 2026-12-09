# ---------- Étape 1 : compiler l'application ----------
FROM node:20-alpine AS build

WORKDIR /app

COPY package.json .
RUN npm install

COPY . .
RUN npm run build


# ---------- Étape 2 : servir l'application ----------
# L'image finale ne contient ni Node, ni node_modules, ni le code source :
# seulement nginx et les fichiers compilés.
FROM nginx:1.27-alpine

COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY --from=build /app/dist /usr/share/nginx/html

EXPOSE 80
