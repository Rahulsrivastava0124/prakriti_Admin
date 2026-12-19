# Use an official Node.js runtime as a parent image
FROM node:22-alpine AS build

# Set the working directory
WORKDIR /app

# Copy package.json and package-lock.json
COPY package*.json ./

# Install build dependencies
RUN apk add --no-cache build-base autoconf automake libtool nasm libpng-dev

# Install exactly what package-lock.json pins (npm install on old npm ignored it)
RUN npm ci

# Copy the rest of the application code
COPY . .

# Build the React application
RUN npm run build

# Use a smaller Nginx image for the final stage
FROM nginx:alpine AS final

# Ensure the default Nginx configuration is removed to avoid conflicts
RUN rm /etc/nginx/conf.d/default.conf

# Copy the built React application to Nginx's web directory
COPY --from=build /app/build /usr/share/nginx/html

# Copy the Nginx configuration file
COPY nginx.conf /etc/nginx/conf.d/default.conf

# Expose port 80
EXPOSE 80

# Start Nginx
CMD ["nginx", "-g", "daemon off;"]

# Tag the built image
LABEL version="dev"
LABEL name="my-react-app"
