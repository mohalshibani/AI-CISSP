export interface LogContext {
  tenantId?: string;
  projectId?: string;
  principalId?: string;
  correlationId?: string;
  [key: string]: unknown;
}

const REDACTED_KEYS = new Set([
  'password',
  'token',
  'secret',
  'authorization',
  'cookie',
  'clientsecret',
  'accesstoken',
  'refreshtoken',
  'idtoken',
  'privatekey'
]);

function redact(obj: unknown): unknown {
  if (!obj || typeof obj !== 'object') {
    return obj;
  }
  if (Array.isArray(obj)) {
    return obj.map(redact);
  }
  const result: Record<string, unknown> = {};
  for (const [key, value] of Object.entries(obj as Record<string, unknown>)) {
    if (REDACTED_KEYS.has(key.toLowerCase())) {
      result[key] = '[REDACTED]';
    } else if (typeof value === 'object' && value !== null) {
      result[key] = redact(value);
    } else {
      result[key] = value;
    }
  }
  return result;
}

export class StructuredLogger {
  constructor(private serviceName: string) {}

  info(message: string, context?: LogContext): void {
    this.log('INFO', message, context);
  }

  warn(message: string, context?: LogContext): void {
    this.log('WARN', message, context);
  }

  error(message: string, context?: LogContext, error?: Error): void {
    this.log('ERROR', message, {
      ...context,
      errorMessage: error?.message,
      errorStack: error?.stack
    });
  }

  private log(level: string, message: string, context?: LogContext): void {
    const entry = {
      timestamp: new Date().toISOString(),
      service: this.serviceName,
      level,
      message,
      context: redact(context)
    };
    process.stdout.write(JSON.stringify(entry) + '\n');
  }
}
