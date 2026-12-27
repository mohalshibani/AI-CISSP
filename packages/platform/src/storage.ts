import fs from 'node:fs';
import path from 'node:path';

export interface StorageAdapter {
  putQuarantine(key: string, data: Buffer): Promise<void>;
  promoteToSafe(key: string): Promise<void>;
  getSafe(key: string): Promise<Buffer | null>;
  putExport(key: string, data: Buffer): Promise<void>;
  getExport(key: string): Promise<Buffer | null>;
  deleteSafe(key: string): Promise<void>;
}

export class LocalStorageAdapter implements StorageAdapter {
  private rootDir: string;
  private quarantineDir: string;
  private safeDir: string;
  private exportsDir: string;

  constructor(rootDir = './.data/storage') {
    this.rootDir = path.resolve(process.cwd(), rootDir);
    this.quarantineDir = path.join(this.rootDir, 'quarantine');
    this.safeDir = path.join(this.rootDir, 'safe');
    this.exportsDir = path.join(this.rootDir, 'exports');

    fs.mkdirSync(this.quarantineDir, { recursive: true });
    fs.mkdirSync(this.safeDir, { recursive: true });
    fs.mkdirSync(this.exportsDir, { recursive: true });
  }

  async putQuarantine(key: string, data: Buffer): Promise<void> {
    const dest = path.join(this.quarantineDir, key);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, data);
  }

  async promoteToSafe(key: string): Promise<void> {
    const src = path.join(this.quarantineDir, key);
    const dest = path.join(this.safeDir, key);
    if (!fs.existsSync(src)) {
      throw new Error(`Quarantined file not found: ${key}`);
    }
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.copyFileSync(src, dest);
    fs.unlinkSync(src);
  }

  async getSafe(key: string): Promise<Buffer | null> {
    const p = path.join(this.safeDir, key);
    if (!fs.existsSync(p)) return null;
    return fs.readFileSync(p);
  }

  async putExport(key: string, data: Buffer): Promise<void> {
    const dest = path.join(this.exportsDir, key);
    fs.mkdirSync(path.dirname(dest), { recursive: true });
    fs.writeFileSync(dest, data);
  }

  async getExport(key: string): Promise<Buffer | null> {
    const p = path.join(this.exportsDir, key);
    if (!fs.existsSync(p)) return null;
    return fs.readFileSync(p);
  }

  async deleteSafe(key: string): Promise<void> {
    const p = path.join(this.safeDir, key);
    if (fs.existsSync(p)) {
      fs.unlinkSync(p);
    }
  }
}
