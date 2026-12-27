export interface ScanResult {
  isSafe: boolean;
  notes: string;
  detectedMime: string;
}

export interface ScanAdapter {
  scan(data: Buffer, declaredMime: string, originalFileName: string): Promise<ScanResult>;
}

export class DefaultScanAdapter implements ScanAdapter {
  private readonly MAX_BYTES = 25 * 1024 * 1024; // 25 MB

  async scan(data: Buffer, declaredMime: string, originalFileName: string): Promise<ScanResult> {
    if (data.length > this.MAX_BYTES) {
      return {
        isSafe: false,
        notes: `File size ${data.length} bytes exceeds 25 MB limit`,
        detectedMime: declaredMime
      };
    }

    const lowerName = originalFileName.toLowerCase();

    // Reject executable and script file extensions
    const bannedExtensions = ['.exe', '.dll', '.bat', '.cmd', '.ps1', '.sh', '.vbs', '.js', '.jar', '.scr'];
    if (bannedExtensions.some((ext) => lowerName.endsWith(ext))) {
      return {
        isSafe: false,
        notes: 'Rejected executable or script extension',
        detectedMime: 'application/octet-stream'
      };
    }

    // Check Windows / PE binary magic bytes (MZ = 0x4D, 0x5A)
    if (data.length >= 2 && data[0] === 0x4d && data[1] === 0x5a) {
      return {
        isSafe: false,
        notes: 'Executable DOS/PE header detected (MZ)',
        detectedMime: 'application/x-dosexec'
      };
    }

    // Check ELF binary magic bytes (0x7F, 'E', 'L', 'F')
    if (data.length >= 4 && data[0] === 0x7f && data[1] === 0x45 && data[2] === 0x4c && data[3] === 0x46) {
      return {
        isSafe: false,
        notes: 'Linux/ELF binary header detected',
        detectedMime: 'application/x-executable'
      };
    }

    // Detect PDF magic header (%PDF-)
    if (declaredMime === 'application/pdf') {
      const header = data.subarray(0, 5).toString('ascii');
      if (!header.startsWith('%PDF-')) {
        return {
          isSafe: false,
          notes: 'MIME declared as PDF but %PDF- header is missing',
          detectedMime: 'application/octet-stream'
        };
      }
    }

    // Detect malicious script injection in SVG / XML / HTML
    const sample = data.subarray(0, 4096).toString('utf-8').toLowerCase();
    if (sample.includes('<script') || sample.includes('javascript:') || sample.includes('onload=')) {
      return {
        isSafe: false,
        notes: 'Potential script injection payload detected in file header',
        detectedMime: 'text/html'
      };
    }

    return {
      isSafe: true,
      notes: 'Clean scan: signature, header, and size validation passed',
      detectedMime: declaredMime
    };
  }
}
