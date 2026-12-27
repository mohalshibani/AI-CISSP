import fs from 'node:fs';
import path from 'node:path';
import { PGlite } from '@electric-sql/pglite';

export interface EmbeddedDbOptions {
  dataDir?: string;
}

let embeddedInstance: PGlite | null = null;

export async function getEmbeddedPostgres(options?: EmbeddedDbOptions): Promise<PGlite> {
  if (!embeddedInstance) {
    const dataDir = options?.dataDir || path.resolve(process.cwd(), '.data/postgres');
    if (!fs.existsSync(dataDir)) {
      fs.mkdirSync(dataDir, { recursive: true });
    }
    embeddedInstance = new PGlite(dataDir);
    await embeddedInstance.waitReady;
  }
  return embeddedInstance;
}

export async function closeEmbeddedPostgres(): Promise<void> {
  if (embeddedInstance) {
    await embeddedInstance.close();
    embeddedInstance = null;
  }
}
