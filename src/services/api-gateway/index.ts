import dotenv from 'dotenv';
import { ApiGateway } from './ApiGateway';

dotenv.config();

const port = Number(process.env.API_GATEWAY_PORT) || 3000;
const gateway = new ApiGateway(port);

gateway.start().catch((error) => {
  console.error('[API Gateway] Failed to start:', error);
  process.exit(1);
});

// Graceful shutdown
const shutdown = async () => {
  await gateway.shutdown();
  process.exit(0);
};

process.on('SIGTERM', shutdown);
process.on('SIGINT', shutdown);
