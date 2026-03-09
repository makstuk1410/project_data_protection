FROM node:20
WORKDIR /app
COPY package*.json ./
RUN npm install
COPY . .
RUN npm rebuild sqlite3 --build-from-source || true
CMD ["node", "src/index.js"]
