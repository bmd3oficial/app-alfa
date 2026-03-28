/**
 * Health check endpoint for production monitoring and container orchestration.
 *
 * This endpoint is used by:
 * - Docker HEALTHCHECK directive
 * - Kubernetes liveness/readiness probes
 * - Load balancers
 * - Monitoring systems (Prometheus, Grafana, etc.)
 */

import { NextRequest, NextResponse } from 'next/server';

export async function GET(request: NextRequest) {
  try {
    // Check if the application is responding
    const healthStatus = {
      status: 'healthy',
      message: 'Next.js application is running',
      timestamp: new Date().toISOString(),
      uptime: process.uptime(),
      environment: process.env.NODE_ENV || 'development',
    };

    return NextResponse.json(healthStatus, { status: 200 });
  } catch (error) {
    // Return unhealthy status if something goes wrong
    const unhealthyStatus = {
      status: 'unhealthy',
      message: 'Application error',
      timestamp: new Date().toISOString(),
      error: error instanceof Error ? error.message : 'Unknown error',
    };

    return NextResponse.json(unhealthyStatus, { status: 503 });
  }
}

// Also support HEAD requests (some load balancers prefer this)
export async function HEAD(request: NextRequest) {
  return new NextResponse(null, { status: 200 });
}
