# syntax=docker/dockerfile:1
FROM node:22-alpine
WORKDIR /app

COPY package*.json ./
RUN npm ci

COPY . .

# Prisma client (ton schema est à ./src/models/schema.prisma)
RUN npx prisma generate --schema=./src/models/schema.prisma

EXPOSE 4005
CMD ["npm", "run", "dev"]