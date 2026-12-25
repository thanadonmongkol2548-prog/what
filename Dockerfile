FROM nginx:1.28-alpine
COPY nginx.conf /etc/nginx/conf.d/default.conf
COPY index.html app.js calc.js extra.js agri.js books.js booksui.js refs.js tools.js cloud.js config.js icon.svg icon-180.png icon-192.png icon-512.png manifest.json /usr/share/nginx/html/
COPY vendor /usr/share/nginx/html/vendor
EXPOSE 8080
