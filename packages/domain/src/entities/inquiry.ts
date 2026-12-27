export type InquiryTopic =
  | 'assessment'
  | 'architecture'
  | 'migration'
  | 'governance'
  | 'general';

export interface Inquiry {
  id: string;
  reference: string; // e.g. "INQ-A1B2C3D4"
  name: string;
  email: string;
  organization: string;
  topic: InquiryTopic;
  role?: string;
  message?: string;
  marketingConsent: boolean;
  ipHash: string;
  createdAt: string;
}
