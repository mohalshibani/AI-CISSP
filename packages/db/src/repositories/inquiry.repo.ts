import type { PoolClient } from 'pg';
import type { Inquiry } from '@identity/domain';

export class InquiryRepository {
  constructor(private client: PoolClient) {}

  async createInquiryWithOutbox(inquiry: Inquiry): Promise<Inquiry> {
    await this.client.query('BEGIN');
    try {
      await this.client.query(
        `INSERT INTO inquiries (id, reference, name, email, organization, topic, role, message, marketing_consent, ip_hash, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7, $8, $9, $10, $11)`,
        [
          inquiry.id,
          inquiry.reference,
          inquiry.name,
          inquiry.email,
          inquiry.organization,
          inquiry.topic,
          inquiry.role || null,
          inquiry.message || null,
          inquiry.marketingConsent,
          inquiry.ipHash,
          inquiry.createdAt
        ]
      );

      const outboxId = crypto.randomUUID();
      // Notice: Minimal notification payload; free-text excluded from email subject to prevent header injection
      await this.client.query(
        `INSERT INTO intake_outbox (id, inquiry_id, notification_type, payload, status, retry_count, created_at)
         VALUES ($1, $2, $3, $4, $5, $6, $7)`,
        [
          outboxId,
          inquiry.id,
          'internal_notification',
          JSON.stringify({
            reference: inquiry.reference,
            topic: inquiry.topic,
            organization: inquiry.organization,
            email: inquiry.email,
            receivedAt: inquiry.createdAt
          }),
          'pending',
          0,
          inquiry.createdAt
        ]
      );

      await this.client.query('COMMIT');
      return inquiry;
    } catch (err) {
      await this.client.query('ROLLBACK');
      throw err;
    }
  }

  async getInquiryByReference(reference: string): Promise<Inquiry | null> {
    const res = await this.client.query('SELECT * FROM inquiries WHERE reference = $1', [reference]);
    if (res.rowCount === 0) return null;
    const r = res.rows[0];
    return {
      id: r.id,
      reference: r.reference,
      name: r.name,
      email: r.email,
      organization: r.organization,
      topic: r.topic,
      role: r.role || undefined,
      message: r.message || undefined,
      marketingConsent: r.marketing_consent,
      ipHash: r.ip_hash,
      createdAt: r.created_at.toISOString()
    };
  }
}
