import { sanitizeCsvCell, escapeHtml, computeDigest } from '@identity/contracts';
import type { Finding, MigrationPlan, ApplicationCatalogItem, DeliverableRevision } from '@identity/domain';

export interface ExportBundleParams {
  tenantName: string;
  projectName: string;
  deliverableTitle: string;
  revision: DeliverableRevision;
  findings: Finding[];
  plan?: MigrationPlan;
  applications: ApplicationCatalogItem[];
  isSyntheticDemo: boolean;
}

export interface ExportBundleResult {
  manifestJson: string;
  inventoryCsv: string;
  findingsCsv: string;
  reportHtml: string;
  bundleDigest: string;
}

export function generateExportBundle(params: ExportBundleParams): ExportBundleResult {
  const generatedAt = new Date().toISOString();
  const classification = params.isSyntheticDemo
    ? 'SYNTHETIC DEMONSTRATION ONLY - NOT FOR PRODUCTION USE'
    : 'CONFIDENTIAL - CUSTOMER ENGAGEMENT DELIVERABLE';

  // 1. Generate Inventory CSV with formula injection defense
  const inventoryHeaders = ['Application Name', 'Owner', 'Protocol', 'Criticality', 'Auth Coverage', 'Lifecycle Coverage', 'Entitlement Coverage', 'Verification Coverage'];
  const inventoryRows = params.applications.map((app) => [
    sanitizeCsvCell(app.name),
    sanitizeCsvCell(app.owner || 'Unassigned'),
    sanitizeCsvCell(app.protocol),
    sanitizeCsvCell(app.businessCriticality),
    sanitizeCsvCell(app.authCoverage ? 'Yes' : 'No'),
    sanitizeCsvCell(app.lifecycleCoverage ? 'Yes' : 'No'),
    sanitizeCsvCell(app.entitlementCoverage ? 'Yes' : 'No'),
    sanitizeCsvCell(app.verificationCoverage ? 'Yes' : 'No')
  ]);
  const inventoryCsv = [
    inventoryHeaders.join(','),
    ...inventoryRows.map((r) => r.join(','))
  ].join('\r\n');

  // 2. Generate Findings CSV with formula injection defense
  const findingsHeaders = ['Finding ID', 'Title', 'Severity', 'Status', 'Category', 'Recommendation'];
  const findingsRows = params.findings.map((f) => [
    sanitizeCsvCell(f.id),
    sanitizeCsvCell(f.title),
    sanitizeCsvCell(f.severity),
    sanitizeCsvCell(f.status),
    sanitizeCsvCell(f.category),
    sanitizeCsvCell(f.recommendation)
  ]);
  const findingsCsv = [
    findingsHeaders.join(','),
    ...findingsRows.map((r) => r.join(','))
  ].join('\r\n');

  // 3. Generate JSON Manifest
  const manifestData = {
    deliverableId: params.revision.deliverableId,
    revisionNumber: params.revision.revisionNumber,
    revisionDigest: params.revision.revisionDigest,
    tenantName: params.tenantName,
    projectName: params.projectName,
    deliverableTitle: params.deliverableTitle,
    summary: params.revision.summary,
    classification,
    isSyntheticDemo: params.isSyntheticDemo,
    generatedAt,
    expiresAt: new Date(Date.now() + 7 * 24 * 60 * 60 * 1000).toISOString(), // 7 days expiration
    includedCounts: {
      findings: params.findings.length,
      applications: params.applications.length
    }
  };
  const manifestJson = JSON.stringify(manifestData, null, 2);

  // 4. Generate Accessible HTML Report with strict security headers & contextual escaping
  const reportHtml = `<!DOCTYPE html>
<html lang="en">
<head>
  <meta charset="UTF-8">
  <meta http-equiv="Content-Security-Policy" content="default-src 'none'; style-src 'unsafe-inline'; font-src 'self';">
  <meta name="viewport" content="width=device-width, initial-scale=1.0">
  <title>${escapeHtml(params.deliverableTitle)} - Deliverable Report</title>
  <style>
    :root {
      --bg: #FAF8F5;
      --text: #1A1816;
      --copper: #C25E34;
      --border: #E5DFD7;
      --card-bg: #FFFFFF;
    }
    body {
      font-family: -apple-system, BlinkMacSystemFont, "Segoe UI", Roboto, sans-serif;
      background-color: var(--bg);
      color: var(--text);
      line-height: 1.6;
      margin: 0;
      padding: 2rem;
    }
    .container { max-width: 900px; margin: 0 auto; }
    .banner {
      background-color: #FEE2E2;
      color: #991B1B;
      padding: 0.75rem 1rem;
      border-radius: 4px;
      font-weight: bold;
      text-align: center;
      margin-bottom: 2rem;
    }
    .header { border-bottom: 2px solid var(--border); padding-bottom: 1.5rem; margin-bottom: 2rem; }
    h1 { color: var(--text); font-size: 2rem; margin: 0 0 0.5rem 0; }
    .meta { color: #555; font-size: 0.9rem; }
    .section { background: var(--card-bg); border: 1px solid var(--border); border-radius: 6px; padding: 1.5rem; margin-bottom: 2rem; }
    h2 { color: var(--copper); font-size: 1.25rem; margin-top: 0; }
    table { width: 100%; border-collapse: collapse; margin-top: 1rem; }
    th, td { text-align: left; padding: 0.5rem 0.75rem; border-bottom: 1px solid var(--border); }
    th { background: #F3EFEA; font-weight: 600; }
    .badge { display: inline-block; padding: 0.2rem 0.5rem; border-radius: 4px; font-size: 0.8rem; font-weight: bold; }
    .badge-critical { background: #FEE2E2; color: #991B1B; }
    .badge-high { background: #FFEDD5; color: #9A3412; }
    .badge-medium { background: #FEF3C7; color: #92400E; }
    .badge-low { background: #E0E7FF; color: #3730A3; }
  </style>
</head>
<body>
  <div class="container">
    ${params.isSyntheticDemo ? '<div class="banner">SYNTHETIC DEMONSTRATION DELIVERABLE - NOT FOR PRODUCTION USE</div>' : ''}
    <div class="header">
      <h1>${escapeHtml(params.deliverableTitle)}</h1>
      <div class="meta">
        <strong>Tenant:</strong> ${escapeHtml(params.tenantName)} | 
        <strong>Project:</strong> ${escapeHtml(params.projectName)} | 
        <strong>Revision:</strong> v${params.revision.revisionNumber} | 
        <strong>Generated:</strong> ${escapeHtml(generatedAt)}
      </div>
      <p><em>${escapeHtml(params.revision.summary)}</em></p>
    </div>

    <div class="section">
      <h2>Executive Summary & Findings (${params.findings.length})</h2>
      <table>
        <thead>
          <tr>
            <th>Severity</th>
            <th>Title</th>
            <th>Category</th>
            <th>Status</th>
          </tr>
        </thead>
        <tbody>
          ${params.findings.map((f) => `
            <tr>
              <td><span class="badge badge-${f.severity.toLowerCase()}">${escapeHtml(f.severity)}</span></td>
              <td>${escapeHtml(f.title)}</td>
              <td>${escapeHtml(f.category)}</td>
              <td>${escapeHtml(f.status)}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>

    <div class="section">
      <h2>Application Inventory (${params.applications.length})</h2>
      <table>
        <thead>
          <tr>
            <th>Application</th>
            <th>Protocol</th>
            <th>Criticality</th>
            <th>Coverage</th>
          </tr>
        </thead>
        <tbody>
          ${params.applications.map((app) => `
            <tr>
              <td><strong>${escapeHtml(app.name)}</strong></td>
              <td>${escapeHtml(app.protocol)}</td>
              <td>${escapeHtml(app.businessCriticality)}</td>
              <td>Auth: ${app.authCoverage ? '✓' : '✗'}, Lifecycle: ${app.lifecycleCoverage ? '✓' : '✗'}</td>
            </tr>
          `).join('')}
        </tbody>
      </table>
    </div>
  </div>
</body>
</html>`;

  const bundleDigest = computeDigest({ manifestJson, inventoryCsv, findingsCsv, reportHtml });

  return {
    manifestJson,
    inventoryCsv,
    findingsCsv,
    reportHtml,
    bundleDigest
  };
}
