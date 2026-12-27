import fs from 'node:fs';
import path from 'node:path';

export interface MailMessage {
  to: string;
  subject: string;
  body: string;
  metadata?: Record<string, string>;
}

export interface MailAdapter {
  send(message: MailMessage): Promise<void>;
  listCaptured(): Promise<MailMessage[]>;
}

export class CapturedMailAdapter implements MailAdapter {
  private mailDir: string;

  constructor(mailDir = './.data/mail') {
    this.mailDir = path.resolve(process.cwd(), mailDir);
    fs.mkdirSync(this.mailDir, { recursive: true });
  }

  async send(message: MailMessage): Promise<void> {
    // Sanitize subject to prevent header injection (newline stripping)
    const sanitizedSubject = message.subject.replace(/[\r\n]/g, ' ');
    const mailRecord = {
      ...message,
      subject: sanitizedSubject,
      capturedAt: new Date().toISOString()
    };

    const fileName = `mail_${Date.now()}_${Math.random().toString(36).substring(7)}.json`;
    fs.writeFileSync(path.join(this.mailDir, fileName), JSON.stringify(mailRecord, null, 2));
  }

  async listCaptured(): Promise<MailMessage[]> {
    if (!fs.existsSync(this.mailDir)) return [];
    const files = fs.readdirSync(this.mailDir).filter((f) => f.endsWith('.json'));
    return files.map((file) => {
      const content = fs.readFileSync(path.join(this.mailDir, file), 'utf-8');
      return JSON.parse(content);
    });
  }
}
