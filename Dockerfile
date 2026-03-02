# Dockerfile per sviluppo (Root)
FROM node:20-bookworm-slim

RUN apt-get update && apt-get install -y openssl libssl-dev ca-certificates && rm -rf /var/lib/apt/lists/*

WORKDIR /app

# Copia i file di configurazione root
COPY package.json package-lock.json ./
COPY packages/backend/package.json ./packages/backend/
COPY packages/frontend/package.json ./packages/frontend/

# Installa le dipendenze
RUN npm install

# Copia il resto del codice
COPY . .

# Genera Prisma Client
RUN cd packages/backend && npx prisma generate

EXPOSE 3001 5173

CMD ["npm", "run", "dev"]
