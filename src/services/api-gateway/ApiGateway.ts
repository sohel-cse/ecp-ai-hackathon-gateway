import express, { Express, Request, Response, NextFunction } from 'express';
import cors from 'cors';
import helmet from 'helmet';
import morgan from 'morgan';
import { createProxyMiddleware } from 'http-proxy-middleware';
import { Server } from 'http';

export class ApiGateway {
  private app: Express;
  private server: Server | null = null;

  constructor(private readonly port: number) {
    this.app = express();
  }

  async initialize(): Promise<void> {
    console.log('[API Gateway] Initializing...');

    // Configure middleware (no body parsing - let services handle it)
    this.app.use(helmet());
    this.app.use(cors());
    this.app.use(morgan('dev'));

    // Service URLs
    const IDENTITY_SERVICE = process.env.IDENTITY_SERVICE_URL || 'http://localhost:3001';

    // Route to Identity Service
    this.app.use('/api/auth', createProxyMiddleware({
      target: IDENTITY_SERVICE,
      changeOrigin: true,
    }));

    // Gateway-specific routes (add body parsing AFTER proxy routes)
    this.app.use(express.json());

    // Gateway health check
    this.app.get('/health', (_req: Request, res: Response) => {
      res.status(200).json({
        service: 'api-gateway',
        status: 'healthy',
        timestamp: new Date()
      });
    });

    // Service discovery endpoint
    this.app.get('/api/services', (_req: Request, res: Response) => {
      res.status(200).json({
        services: {
          identity: IDENTITY_SERVICE,
        }
      });
    });

    console.log('[API Gateway] Initialized successfully');
  }

  async start(): Promise<void> {
    await this.initialize();

    this.server = this.app.listen(this.port, () => {
      console.log(`[API Gateway] Running on port ${this.port}`);
      console.log('[API Gateway] Routes configured:');
      console.log('  - /api/auth      -> Identity Service');
    });
  }

  async shutdown(): Promise<void> {
    console.log('[API Gateway] Shutting down...');
    if (this.server) {
      await new Promise<void>((resolve) => {
        this.server!.close(() => resolve());
      });
    }
    console.log('[API Gateway] Shut down successfully');
  }
}
