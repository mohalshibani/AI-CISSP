import { z } from 'zod';

export const InquiryTopicSchema = z.enum([
  'assessment',
  'architecture',
  'migration',
  'governance',
  'general'
]);

export const CreateInquirySchema = z.object({
  name: z.string().trim().min(2, 'Name must be at least 2 characters').max(100, 'Name cannot exceed 100 characters'),
  email: z.string().trim().email('Please enter a valid email address').max(255),
  organization: z.string().trim().min(2, 'Organization must be at least 2 characters').max(100, 'Organization cannot exceed 100 characters'),
  topic: InquiryTopicSchema,
  role: z.string().trim().max(100).optional(),
  message: z.string().trim().max(2000, 'Message cannot exceed 2,000 characters').optional(),
  marketingConsent: z.boolean().default(false),
  honeypot: z.string().max(0, 'Spam detected').optional()
});

export type CreateInquiryInput = z.infer<typeof CreateInquirySchema>;

export const InquiryReceiptSchema = z.object({
  reference: z.string(),
  status: z.literal('accepted'),
  receivedAt: z.string()
});

export type InquiryReceipt = z.infer<typeof InquiryReceiptSchema>;
