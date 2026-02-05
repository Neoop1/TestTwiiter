# Stage: Build
FROM node:18.20.4-alpine AS builder

WORKDIR /app

# Copy dependency files
COPY package*.json ./

# 1. Install standard dependencies
RUN npm install --legacy-peer-deps

# 2. FORCE FIX: Install AJV 8 to satisfy ajv-keywords/Webpack 5
# This resolves the 'Cannot find module ajv/dist/compile/codegen' error
RUN npm install ajv@^8.0.0 ajv-keywords@^5.0.0 --legacy-peer-deps

COPY . .


RUN npm run build

#Production (Nginx)
FROM nginx:1.25-alpine
COPY --from=builder /app/build /usr/share/nginx/html
COPY ./nginx.conf /etc/nginx/conf.d/default.conf

EXPOSE 80
CMD ["nginx", "-g", "daemon off;"]