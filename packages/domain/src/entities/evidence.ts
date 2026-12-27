export type ScanStatus = 'quarantined' | 'scanned' | 'accepted' | 'rejected' | 'superseded';

export interface EvidenceArtifact {
  id: string;
  tenantId: string;
  projectId: string;
  fileName: string;
  storageKey: string;
  mimeType: string;
  sizeBytes: number;
  sha256Digest: string;
  scanStatus: ScanStatus;
  scanResultNotes?: string;
  uploadedByPrincipalId: string;
  retentionExpiresAt: string;
  createdAt: string;
  updatedAt: string;
}
