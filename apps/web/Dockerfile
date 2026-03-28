# syntax=docker/dockerfile:1

# ==================================
# BASE STAGE
# ==================================
FROM node:20-alpine AS base

# Install dependencies only when needed
RUN apk add --no-cache libc6-compat

WORKDIR /app

# Disable Next.js telemetry
ENV NEXT_TELEMETRY_DISABLED=1

# ==================================
# DEPENDENCIES STAGE
# ==================================
FROM base AS deps

# Copy package files
COPY package.json package-lock.json* ./

# Install dependencies based on lock file
RUN npm ci --only=production && \
    npm cache clean --force

# ==================================
# BUILDER STAGE
# ==================================
FROM base AS builder

WORKDIR /app

# Copy dependencies from deps stage
COPY --from=deps /app/node_modules ./node_modules

# Copy all source files
COPY . .

# Build arguments for environment variables
ARG NEXT_PUBLIC_API_URL
ARG NEXT_PUBLIC_BACKEND_URL

# Set build-time environment variables
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    NEXT_PUBLIC_BACKEND_URL=$NEXT_PUBLIC_BACKEND_URL \
    NODE_ENV=production

# Build Next.js application (creates .next/standalone)
RUN npm run build

# ==================================
# RUNNER STAGE (Production)
# ==================================
FROM base AS runner

WORKDIR /app

ENV NODE_ENV=production

# Create non-root user
RUN addgroup --system --gid 1001 nodejs && \
    adduser --system --uid 1001 nextjs

# Copy necessary files from builder
COPY --from=builder /app/public ./public

# Copy standalone server
COPY --from=builder --chown=nextjs:nodejs /app/.next/standalone ./
COPY --from=builder --chown=nextjs:nodejs /app/.next/static ./.next/static

# Switch to non-root user
USER nextjs

EXPOSE 3000

ENV PORT=3000 \
    HOSTNAME="0.0.0.0"

# Health check
HEALTHCHECK --interval=30s --timeout=3s --start-period=40s --retries=3 \
  CMD node -e "require('http').get('http://localhost:3000/api/health', (r) => {process.exit(r.statusCode === 200 ? 0 : 1)})" || exit 1

# Start server
CMD ["node", "server.js"]

# ==================================
# DEVELOPMENT STAGE (optional)
# ==================================
FROM base AS development

WORKDIR /app

# Build arguments
ARG NEXT_PUBLIC_API_URL
ARG BACKEND_URL

# Set environment variables for development
ENV NEXT_PUBLIC_API_URL=$NEXT_PUBLIC_API_URL \
    BACKEND_URL=$BACKEND_URL \
    NODE_ENV=development

# Copy package files
COPY package.json package-lock.json* ./

# Install all dependencies (including devDependencies)
RUN npm ci

# Expose port
EXPOSE 3000

ENV PORT=3000 \
    HOSTNAME="0.0.0.0"

# Start development server with hot reload
CMD ["npm", "run", "dev"]
