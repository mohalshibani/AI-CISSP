import fastify from 'fastify';
import cors from '@fastify/cors';
import { createHash, randomBytes } from 'node:crypto';
import { CreateInquirySchema } from '@identity/contracts';
import { getIntakePool, InquiryRepository } from '@identity/db';
import { CapturedMailAdapter, StructuredLogger } from '@identity/platform';

export function buildIntakeServer() {
  const server = fastify({
    logger: false,
    bodyLimit: 64 * 1024 // 64 KB limit
  });

  const logger = new StructuredLogger('intake-service');
  const mailAdapter = new CapturedMailAdapter();

  // In-memory rate limiting map: ipHash -> timestamp array
  const rateLimitMap = new Map<string, number[]>();
  const RATE_LIMIT_WINDOW_MS = 60 * 1000; // 1 minute
  const MAX_REQUESTS_PER_WINDOW = 5;

  server.register(cors, {
    origin: true
  });

  // Health check endpoint
  server.get('/health', async () => {
    return { status: 'healthy', service: 'intake', timestamp: new Date().toISOString() };
  });

  // Durable Inquiry Intake Endpoint
  server.post('/inquiries', async (req, reply) => {
    // 1. Compute pseudonymous IP hash (minimizing IP retention)
    const clientIp = req.ip || req.headers['x-forwarded-for'] || '127.0.0.1';
    const ipHash = createHash('sha256').update(String(clientIp)).digest('hex').substring(0, 16);

    // 2. Rate limiting check
    const now = Date.now();
    const timestamps = (rateLimitMap.get(ipHash) || []).filter((t) => now - t < RATE_LIMIT_WINDOW_MS);
    if (timestamps.length >= MAX_REQUESTS_PER_WINDOW) {
      reply.header('Retry-After', '60');
      return reply.status(429).send({
        error: 'Too Many Requests',
        message: 'Rate limit exceeded. Please wait a minute before submitting again.',
        status: 429
      });
    }
    timestamps.push(now);
    rateLimitMap.set(ipHash, timestamps);

    // 3. Schema validation
    const parseResult = CreateInquirySchema.safeParse(req.body);
    if (!parseResult.success) {
      return reply.status(400).send({
        error: 'Validation Error',
        message: 'The submitted inquiry contains invalid fields.',
        details: parseResult.error.format()
      });
    }

    const data = parseResult.data;

    // 4. Honeypot check
    if (data.honeypot && data.honeypot.length > 0) {
      logger.warn('Spam submission caught by honeypot field', { ipHash });
      return reply.status(400).send({ error: 'Invalid submission' });
    }

    // 5. Generate high-entropy inquiry reference e.g. "INQ-7A4B1C9D"
    const reference = `INQ-${randomBytes(4).toString('hex').toUpperCase()}`;
    const createdAt = new Date().toISOString();

    const inquiry = {
      id: crypto.randomUUID(),
      reference,
      name: data.name,
      email: data.email,
      organization: data.organization,
      topic: data.topic,
      role: data.role,
      message: data.message,
      marketingConsent: data.marketingConsent,
      ipHash,
      createdAt
    };

    try {
      // 6. Transactional persistence into isolated lead store
      const pool = getIntakePool();
      const client = await pool.connect();
      try {
        const repo = new InquiryRepository(client);
        await repo.createInquiryWithOutbox(inquiry);
      } finally {
        client.release();
      }

      // 7. Dispatch notification outbox item to captured mail
      await mailAdapter.send({
        to: 'inquiries@identity-platform.example',
        subject: `New Inquiry Received: [${reference}] - ${data.topic}`,
        body: `A new inquiry was accepted:\n\nReference: ${reference}\nTopic: ${data.topic}\nName: ${data.name}\nOrganization: ${data.organization}\nEmail: ${data.email}\nReceived At: ${createdAt}`
      });

      logger.info('Inquiry durably accepted', { reference, topic: data.topic, ipHash });

      // Return HTTP 202 Accepted
      return reply.status(202).send({
        reference,
        status: 'accepted',
        receivedAt: createdAt
      });
    } catch (err) {
      logger.error('Failed to persist inquiry', { reference, ipHash }, err as Error);
      return reply.status(503).send({
        error: 'Service Unavailable',
        message: 'Unable to durably record your inquiry. Please try again shortly.',
        status: 503
      });
    }
  });

  return server;
}

if (process.argv[1] && process.argv[1].endsWith('server.js')) {
  const port = Number(process.env.INTAKE_PORT) || 4001;
  const app = buildIntakeServer();
  app.listen({ port, host: '0.0.0.0' }, (err, address) => {
    if (err) {
      console.error(err);
      process.exit(1);
    }
    console.log(`Intake service listening on ${address}`);
  });
}
