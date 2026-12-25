FROM node:22-slim
RUN apt-get update && apt-get install -y git python3 python-is-python3 ca-certificates && rm -rf /var/lib/apt/lists/*
WORKDIR /app
COPY package.json ./
RUN npm install --omit=dev
COPY . .
CMD ["node","index.js"]
