export interface ReadOnlyRequestOptions {
  url: string;
  method?: 'GET' | 'POST'; // Only GET (or token exchange POST) permitted
  headers?: Record<string, string>;
  isTokenExchange?: boolean;
}

export class ReadOnlyHttpClient {
  private allowedHostnames = new Set([
    'graph.microsoft.com',
    'login.microsoftonline.com'
  ]);

  private blockedIpPatterns = [
    /^127\./,
    /^10\./,
    /^172\.(1[6-9]|2[0-9]|3[0-1])\./,
    /^192\.168\./,
    /^169\.254\./, // AWS / Azure metadata service
    /^::1$/,
    /^fc00:/,
    /^fe80:/
  ];

  /**
   * CONN-02: Pre-transmission validation ensuring mutating operations and SSRF vectors are rejected.
   */
  async request<T>(options: ReadOnlyRequestOptions): Promise<{ data: T; status: number; headers: Headers }> {
    const url = new URL(options.url);

    // 1. Validate allowlisted vendor host
    if (!this.allowedHostnames.has(url.hostname)) {
      throw new Error(`SSRF Prevention: Outbound destination host '${url.hostname}' is not in approved connector allowlist.`);
    }

    // 2. Reject internal / metadata IP ranges
    if (this.blockedIpPatterns.some((p) => p.test(url.hostname))) {
      throw new Error(`SSRF Prevention: Blocked loopback or cloud metadata address '${url.hostname}'.`);
    }

    // 3. Enforce Read-Only semantic: Reject any mutating HTTP verbs
    const method = options.method || 'GET';
    if (method !== 'GET' && !options.isTokenExchange) {
      throw new Error(`CONN-02 Violation: Connector attempted mutating HTTP method '${method}'. Only read-only operations are permitted.`);
    }

    // Perform outbound HTTPS call
    const res = await fetch(options.url, {
      method,
      headers: {
        Accept: 'application/json',
        ...options.headers
      }
    });

    if (res.status === 429) {
      const retryAfter = res.headers.get('Retry-After');
      throw new Error(`Rate limit exceeded (HTTP 429). Retry after: ${retryAfter || 'unknown'}`);
    }

    if (!res.ok && res.status !== 404) {
      throw new Error(`Outbound request failed with status ${res.status}: ${await res.text()}`);
    }

    const data = (await res.json()) as T;
    return { data, status: res.status, headers: res.headers };
  }
}
