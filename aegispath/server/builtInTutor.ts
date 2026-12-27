import {
  ALL_DOMAINS,
  ALL_LESSONS,
  ALL_QUESTIONS,
  CROSSWALK_MAPPINGS,
  EXECUTIVE_SCENARIOS,
  getDomainById,
} from '../src/data/index.js';
import type {
  CertTrack,
  Difficulty,
  Flashcard,
  Question,
  ScenarioEvaluation,
  StudyPlan,
  StudyPlanWeek,
  TutorPersona,
} from '../src/types/index.js';

function tokenize(text: string): string[] {
  return text
    .toLowerCase()
    .replace(/[^a-z0-9\s-]/g, ' ')
    .split(/\s+/)
    .filter((w) => w.length > 2 && !STOP_WORDS.has(w));
}

const STOP_WORDS = new Set([
  'the', 'and', 'for', 'are', 'but', 'not', 'you', 'all', 'can', 'had', 'her', 'was',
  'one', 'our', 'out', 'has', 'his', 'how', 'man', 'new', 'now', 'old', 'see', 'two',
  'way', 'who', 'did', 'its', 'let', 'put', 'say', 'she', 'too', 'use', 'what', 'when',
  'where', 'which', 'why', 'with', 'from', 'that', 'this', 'have', 'will', 'your', 'about',
  'into', 'more', 'some', 'such', 'than', 'them', 'then', 'there', 'these', 'they', 'been',
  'between', 'explain', 'tell', 'difference', 'should', 'would', 'could', 'please', 'help',
]);

function overlapScore(queryTokens: string[], corpus: string): number {
  const lower = corpus.toLowerCase();
  let score = 0;
  for (const t of queryTokens) {
    if (lower.includes(t)) {
      score += t.length >= 5 ? 2 : 1;
    }
  }
  return score;
}

const CONCEPT_PAIRS: { keys: string[]; title: string; markdown: string }[] = [
  {
    keys: ['bell-lapadula', 'bell lapadula', 'biba', 'clark-wilson', 'clark wilson'],
    title: 'Bell-LaPadula vs Biba vs Clark-Wilson',
    markdown: `### Bell-LaPadula vs Biba vs Clark-Wilson

| Model | Goal | Core Rules | Best Example |
| :--- | :--- | :--- | :--- |
| **Bell-LaPadula** | Confidentiality | **No Read Up** (Simple Security) · **No Write Down** (*-Property) | Classified government/military documents |
| **Biba** | Integrity | **No Read Down** (Simple Integrity) · **No Write Up** (*-Integrity) | Preventing untrusted code from corrupting core OS/data |
| **Clark-Wilson** | Commercial Integrity | Access CDIs only via verified **Transformation Procedures (TPs)** + Separation of Duties | Banking & accounting transaction systems |

**Managerial Exam Tip:** Never pick Bell-LaPadula when the risk is *tampering/data corruption*, and never pick Biba when the risk is *leaking secrets downward*.`,
  },
  {
    keys: ['due care', 'due diligence'],
    title: 'Due Care vs Due Diligence',
    markdown: `### Due Care vs Due Diligence

- **Due Diligence = Knowing / Researching** (performing risk assessments, auditing vendors, reviewing logs, understanding legal duties).
- **Due Care = Doing / Acting** (deploying MFA, patching critical flaws, enforcing backups, following through on diligence findings).

**Memory Hook:** *Diligence* detects and investigates; *Care* acts prudently.`,
  },
  {
    keys: ['rpo', 'rto', 'mtd', 'mtpd', 'wrt'],
    title: 'BCP / DRP Recovery Metrics (RPO, RTO, WRT, MTD)',
    markdown: `### RPO vs RTO vs WRT vs MTD

- **RPO (Recovery Point Objective):** Max acceptable **data loss** looking *backward* in time (sets backup/replication frequency).
- **RTO (Recovery Time Objective):** Max acceptable **IT downtime** to restore systems looking *forward*.
- **WRT (Work Recovery Time):** Time after IT systems return to verify data integrity and catch up business work.
- **MTD / MTPD (Maximum Tolerable Downtime):** Survival limit before irreversible business damage.

**Golden Formula:** \`RTO + WRT ≤ MTD\`

**Exam Trap:** If a system's RTO is 5h and WRT is 4h against an 8h MTD, the plan **fails** — buying faster backups (lower RPO) will not fix the total outage breach.`,
  },
  {
    keys: ['ale', 'sle', 'aro', 'quantitative', 'safeguard'],
    title: 'Quantitative Risk Formulas (ALE, SLE, ARO)',
    markdown: `### Quantitative Risk Formulas

- **SLE** = \`Asset Value (AV) × Exposure Factor (EF)\`
- **ALE** = \`SLE × Annualized Rate of Occurrence (ARO)\`
- **Safeguard Value (ROI)** = \`(ALE_before − ALE_after) − Annual Cost of Safeguard\`

**Decision Rule:** Deploy the safeguard only when **Safeguard Value > 0**. Never spend $100K/yr to prevent $25K/yr in expected loss unless regulatory/life-safety mandates override pure finance.`,
  },
  {
    keys: ['saml', 'oauth', 'oidc', 'openid'],
    title: 'SAML 2.0 vs OAuth 2.0 vs OpenID Connect (OIDC)',
    markdown: `### SAML 2.0 vs OAuth 2.0 vs OIDC

| Protocol | Primary Purpose | Token Format | Typical Use Case |
| :--- | :--- | :--- | :--- |
| **SAML 2.0** | Authentication + Enterprise SSO | XML Assertions | Workforce login to corporate SaaS (Okta/Entra → Salesforce) |
| **OAuth 2.0** | Delegated **Authorization** | Access Token (Bearer/JWT) | Granting an app scoped API access without sharing passwords |
| **OIDC** | **Authentication** on OAuth 2.0 | Signed **JWT ID Token** | Mobile/SPA user sign-in ("Sign in with Google/Apple") |

**Exam Trap:** Bare OAuth 2.0 is NOT an authentication protocol! Pair it with **OIDC** whenever verifying *who* the user is.`,
  },
  {
    keys: ['kpi', 'kri', 'kci', 'metric'],
    title: 'KRI vs KCI vs KPI',
    markdown: `### KRI vs KCI vs KPI

- **KRI (Key Risk Indicator):** Forward-looking alarm showing *rising risk exposure* approaching appetite (e.g., overdue critical internet-facing CVEs).
- **KCI (Key Control Indicator):** Tracks whether a *specific control* operates effectively (e.g., % laptops encrypted, % MFA enforced).
- **KPI (Key Performance Indicator):** Measures *program efficiency & execution* (e.g., mean time to detect/patch, vendor review turnaround).

**Board Rule:** Never present raw firewall drop counts — pair **KRIs** with Red/Amber thresholds and **KPIs** linked to business goals.`,
  },
  {
    keys: ['cissp', 'cism', 'crosswalk', 'difference between'],
    title: 'CISSP vs CISM — Mindset & Outline Comparison',
    markdown: `### CISSP (ISC2) vs CISM (ISACA)

| Dimension | CISSP (Apr 2024 Outline) | CISM (Nov 3, 2026 Outline) |
| :--- | :--- | :--- |
| **Persona** | Broad Enterprise Security Architect & Risk Advisor | Executive Information Security Manager / CISO |
| **Format** | CAT Adaptive: 100–150 Qs · 3 hrs · Pass **700/1000** | Linear: 150 Qs · 4 hrs · Pass **450/800** |
| **Domains** | 8 Domains (D1 16%, D2 10%, D3 13%, D4 13%, D5 13%, D6 12%, D7 13%, D8 10%) | 4 Domains (D1 18%, D2 20%, **D3 33%**, D4 29%) |
| **Biggest Difference** | Covers crypto, networking, IAM packets, SDLC depth | Pure governance, EA/security architecture, risk registers, budgets, IR comms |

**Bridge Tip:** Already studying CISSP? Reuse D1 & D7 heavily for CISM D2 & D4 — then invest extra focus in **CISM D3 (33% Security Program)**, budgets/TCO, and Board governance.`,
  },
  {
    keys: ['rbac', 'abac', 'mac', 'dac'],
    title: 'DAC vs MAC vs RBAC vs ABAC',
    markdown: `### Access Control Models

- **DAC (Discretionary):** File/resource owner chooses ACL permissions (flexible, weakest central control).
- **MAC (Mandatory):** OS/system enforces fixed clearance vs classification labels (military/high-security).
- **RBAC (Role-Based):** Permissions tied to job role/title (scalable enterprise standard).
- **ABAC (Attribute-Based):** Dynamic policy checking *user + resource + device posture + time + location* (best for Zero Trust & cloud!).`,
  },
  {
    keys: ['soc 1', 'soc 2', 'soc 3', 'type i', 'type ii'],
    title: 'SOC 1 vs SOC 2 vs SOC 3 (Type I vs Type II)',
    markdown: `### SOC Reporting Guide

- **SOC 1:** Controls over **financial reporting (ICFR)**.
- **SOC 2:** **Trust Services Criteria** (*Security, Availability, Processing Integrity, Confidentiality, Privacy*) — restricted under NDA.
- **SOC 3:** High-level **public summary seal** matching SOC 2 (no exception details).
- **Type I:** Control **design** at a single snapshot date.
- **Type II:** **Operating effectiveness** continuously over 6–12 months (strongest vendor assurance!).`,
  },
  {
    keys: ['governance', 'management'],
    title: 'Governance vs Management (ISACA)',
    markdown: `### Governance vs Management

- **Governance (Board / Execs):** *Evaluate, Direct, Monitor (EDM)* — "Are we doing the **right things**?" Outputs: risk appetite, security charter, strategic mandate.
- **Management (CISO / Directors / Ops):** *Plan, Build, Run, Monitor (PBRM)* — "Are we doing things **right**?" Outputs: roadmaps, budgets, controls, playbooks.`,
  },
];

export function builtInChatReply(params: {
  message: string;
  persona: TutorPersona;
  contextLabel?: string;
  contextBody?: string;
  weakDomainNames?: string[];
}): string {
  const { message, persona, contextLabel, contextBody, weakDomainNames } = params;
  const lower = message.toLowerCase();
  const tokens = tokenize(`${message} ${contextLabel ?? ''}`);

  // Check curated high-yield concept pairs first
  const matchedPair = CONCEPT_PAIRS.find((pair) =>
    pair.keys.some((k) => lower.includes(k))
  );

  // Score domains, glossary items, and lessons
  const rankedDomains = ALL_DOMAINS.map((d) => ({
    domain: d,
    score: overlapScore(
      tokens,
      `${d.title} ${d.description} ${d.keyTopics.join(' ')} ${d.glossary
        .map((g) => `${g.term} ${g.definition}`)
        .join(' ')}`
    ),
  }))
    .filter((x) => x.score > 0)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const rankedGlossary = ALL_DOMAINS.flatMap((d) =>
    d.glossary.map((g) => ({
      cert: d.cert,
      code: d.code,
      term: g.term,
      definition: g.definition,
      score: overlapScore(tokens, `${g.term} ${g.definition}`),
    }))
  )
    .filter((g) => g.score > 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, 3);

  const rankedLessons = ALL_LESSONS.map((l) => ({
    lesson: l,
    score: overlapScore(
      tokens,
      `${l.title} ${l.summary} ${l.examTip} ${l.sections.map((s) => `${s.heading} ${s.body}`).join(' ')}`
    ),
  }))
    .filter((x) => x.score > 1)
    .sort((a, b) => b.score - a.score)
    .slice(0, 2);

  const lines: string[] = [];

  if (persona === 'socratic') {
    const focus = rankedDomains[0]?.domain;
    lines.push(
      `### Socratic Check-In${focus ? ` — ${focus.cert} ${focus.code}: ${focus.shortTitle}` : ''}`
    );
    if (matchedPair) {
      lines.push(
        `Before I give you the full comparison on **${matchedPair.title}**, think like a CISO for 30 seconds:\n\n1. What specific **business risk** (confidentiality, integrity, availability, or governance accountability) drives your choice?\n2. If leadership had to cut budget in half tomorrow, which control stays non-negotiable?\n\nShare your reasoning below — and here is your quick anchor sheet if you want to verify:`
      );
      lines.push(matchedPair.markdown);
    } else if (focus) {
      lines.push(
        `Let's test your executive judgment on **${focus.title}** (*${focus.weight}% exam weight*):\n\n> **Scenario Prompt:** A business unit asks to skip a key control in **${focus.shortTitle}** to ship two weeks early. Remember: *${focus.mindsetSummary}*\n\n**Answer these two questions:**\n1. Who has the formal authority to accept the residual risk?\n2. Which compensating control and risk-register update would you require first?`
      );
    } else {
      lines.push(
        `Tell me which topic or tricky question you want to practice (e.g., *Bell-LaPadula vs Biba*, *ALE ROI*, *CISM Governance*, or *Ransomware containment*), and I'll walk you through it step-by-step using exam-style prompts.`
      );
    }
    return lines.join('\n\n');
  }

  if (persona === 'bridge' && !matchedPair) {
    lines.push(`### CISSP ↔ CISM Mindset Bridge`);
    const cw = CROSSWALK_MAPPINGS.map((m) => ({
      m,
      score: overlapScore(
        tokens,
        `${m.cismTitle} ${m.transitionTip} ${m.cisspMappings.map((cm) => `${cm.title} ${cm.focusShift}`).join(' ')}`
      ),
    })).sort((a, b) => b.score - a.score)[0]?.m;

    if (cw) {
      lines.push(
        `**${cw.cismTitle} (CISM ${cw.cismWeight}%)** maps directly to:\n` +
          cw.cisspMappings
            .map(
              (cm) =>
                `- **CISSP ${cm.domainCode} (${cm.title})** — *${cm.overlap} overlap (${cm.overlapPercent}%)*: ${cm.focusShift}`
            )
            .join('\n')
      );
      lines.push(`**Transition Strategy:** ${cw.transitionTip}`);
    }
    lines.push(
      `**Rule of Thumb:** On CISSP, ask *"Which principle or architecture protects the business best?"* On CISM, shift one floor higher to the Boardroom: *"What governance structure, risk owner, budget ROI, or crisis comms process comes FIRST?"*`
    );
    return lines.join('\n\n');
  }

  if (matchedPair) {
    lines.push(matchedPair.markdown);
  } else if (rankedDomains.length > 0) {
    const top = rankedDomains[0].domain;
    lines.push(`### ${top.cert} ${top.code}: ${top.title} (${top.weight}%)`);
    lines.push(top.description);
    lines.push(`> **Think Like a Manager:** ${top.mindsetSummary}`);
    if (top.mnemonics[0]) {
      lines.push(
        `**High-Yield Memory Aid — ${top.mnemonics[0].title}:** \`${top.mnemonics[0].acronym}\`\n${top.mnemonics[0].breakdown}\n*Exam Tip:* ${top.mnemonics[0].examTip}`
      );
    }
  } else {
    lines.push(`### AegisPath Local Study Coach`);
    lines.push(
      `I can help you master both **CISSP (April 2024 outline)** and **CISM (November 3, 2026 outline)**. Try asking about:`
    );
    lines.push(
      `- *"Compare Bell-LaPadula vs Biba vs Clark-Wilson"*\n- *"How do I calculate ALE, SLE, and safeguard ROI?"*\n- *"Explain SAML 2.0 vs OAuth 2.0 vs OIDC"*\n- *"What changed in CISM's Nov 2026 exam outline?"*\n- *"Differentiate KRI, KCI, and KPI for the Board"*\n- *"Walk me through ransomware containment priorities"*`
    );
  }

  if (contextLabel) {
    lines.push(`*Active Context:* **${contextLabel}**${contextBody ? ` — grounded in the lesson/question notes currently open.` : ''}`);
  }

  if (rankedGlossary.length > 0 && !matchedPair) {
    lines.push(
      `#### Matching Key Terms\n` +
        rankedGlossary.map((g) => `- **${g.term}** (${g.cert} ${g.code}): ${g.definition}`).join('\n')
    );
  }

  if (rankedLessons.length > 0) {
    lines.push(
      `#### Recommended Next Reading\n` +
        rankedLessons.map((l) => `- **${l.lesson.title}** (${l.lesson.cert}): ${l.lesson.examTip}`).join('\n')
    );
  }

  if (weakDomainNames && weakDomainNames.length > 0 && lower.includes('focus')) {
    lines.push(`#### Your Priority Domains Right Now\n- ${weakDomainNames.join('\n- ')}`);
  }

  lines.push(
    `---\n*Note: Generated by the **Built-in Local Study Engine** (offline retrieval over AegisPath's curated CISSP/CISM knowledge base). Connect Gemini, OpenAI/Ollama, or Claude in **AI Settings** for open-ended live LLM conversations.*`
  );

  return lines.join('\n\n');
}

export function builtInExplainQuestion(question: Question, selectedIndex: number | null): string {
  const letters = ['A', 'B', 'C', 'D'];
  const correctLetter = letters[question.correctIndex];
  const domain = getDomainById(question.domainId);
  const pickedWrong =
    selectedIndex !== null && selectedIndex !== question.correctIndex;

  const parts = [
    `### Why **${correctLetter}** Is the Best Answer`,
    question.explanation,
  ];

  if (pickedWrong) {
    parts.push(
      `> **Why your pick (${letters[selectedIndex]}) fell short:** ${question.distractorExplanations[selectedIndex]}`
    );
  }

  parts.push(
    `#### Full Option Breakdown\n` +
      question.options
        .map(
          (opt, i) =>
            `- **${letters[i]}${i === question.correctIndex ? ' ✓ (Best)' : ''}:** ${opt}\n  *${question.distractorExplanations[i]}*`
        )
        .join('\n')
  );

  parts.push(
    `#### Exam Mindset Takeaway (${domain ? `${domain.cert} ${domain.code} — ${domain.shortTitle}` : question.cert})\n${question.managerTip}`
  );

  return parts.join('\n\n');
}

export function builtInGenerateQuestion(params: {
  cert: CertTrack;
  domainId: string;
  difficulty: Difficulty;
  focusTopic?: string;
}): Question {
  const domain = getDomainById(params.domainId) ?? ALL_DOMAINS.find((d) => d.cert === params.cert)!;
  const existing = ALL_QUESTIONS.filter((q) => q.domainId === domain.id);
  const templateBase =
    existing.find((q) => q.difficulty === params.difficulty) ?? existing[0];

  const topicLabel = params.focusTopic?.trim() || templateBase?.subtopic || domain.shortTitle;

  if (params.cert === 'CISM') {
    const variations: Record<string, Omit<Question, 'id' | 'source' | 'createdAt'>> = {
      'cism-d1': {
        cert: 'CISM',
        domainId: 'cism-d1',
        subtopic: topicLabel,
        difficulty: params.difficulty,
        cognitiveTag: 'Risk & Governance',
        stem: `[Custom Drill · ${topicLabel}] A newly expanded SaaS business unit deploys a customer-facing AI feature without engaging the Information Security Steering Committee or aligning with Enterprise Architecture guardrails. As Information Security Manager, what is the BEST governance action to take FIRST?`,
        options: [
          'Delete the AI feature’s cloud account immediately without notifying leadership.',
          'Engage senior leadership and the Steering Committee to align the initiative with enterprise governance, security strategy, and EA standards.',
          'Purchase an additional WAF appliance and add it to the team’s budget retroactively.',
          'Draft a technical guideline recommending developers write safer prompts.',
        ],
        correctIndex: 1,
        explanation: 'Governance challenges require executive alignment and Steering Committee oversight before unilateral technical takedowns or ad hoc tool purchases. Integrating security into Enterprise Architecture resolves root governance drift.',
        distractorExplanations: [
          'Unilateral takedowns bypass business leadership and disrupt legitimate initiatives.',
          'Correct. Aligning via senior management & EA governance establishes repeatable oversight.',
          'Buying point tools fails to fix missing strategic alignment and accountability.',
          'Guidelines are optional and cannot resolve bypassed enterprise governance.',
        ],
        managerTip: 'When a business unit bypasses governance, escalate alignment through the Steering Committee—not by shutting down production unilaterally.',
      },
      'cism-d2': {
        cert: 'CISM',
        domainId: 'cism-d2',
        subtopic: topicLabel,
        difficulty: params.difficulty,
        cognitiveTag: 'Risk & Governance',
        stem: `[Custom Drill · ${topicLabel}] A key SaaS supplier reports a sudden spike in failed SSO authentication alerts across its tenant management plane, though no breach is confirmed yet. How should your team respond from a risk-management standpoint?`,
        options: [
          'Wait for the annual vendor questionnaire next year to review the alerts.',
          'Update the Risk Register, monitor relevant KRIs/KCIs, verify compensating controls, and escalate to the risk owner if thresholds approach risk appetite.',
          'Delete the vendor’s entry from the risk register until a breach is proven.',
          'Cancel the vendor contract immediately with zero transition plan.',
        ],
        correctIndex: 1,
        explanation: 'Rising threat indicators trigger dynamic risk-register updates, KRI threshold checks, compensating controls, and business risk-owner communication—neither ignoring warnings nor panicking without transition planning.',
        distractorExplanations: [
          'Annual reviews leave active emerging risks unmonitored for months.',
          'Correct. Continuous risk tracking + KRI escalation keeps exposure within appetite.',
          'Removing risks from the register blinds governance.',
          'Abrupt termination without continuity planning creates severe availability risk.',
        ],
        managerTip: 'Living Risk Register + KRI thresholds turn threat signals into calm executive decisions.',
      },
      'cism-d3': {
        cert: 'CISM',
        domainId: 'cism-d3',
        subtopic: topicLabel,
        difficulty: params.difficulty,
        cognitiveTag: 'Managerial',
        stem: `[Custom Drill · ${topicLabel}] You are finalizing next year’s security program roadmap after leadership approved only 70% of your requested budget. Which approach BEST optimizes value delivery for the enterprise?`,
        options: [
          'Cut 30% evenly across every single control regardless of risk severity.',
          'Fund initiatives addressing the highest-ranked enterprise risks and strategic objectives first, documenting deferred items formally for risk owners.',
          'Spend 100% of the approved budget on one flagship tool and eliminate awareness training.',
          'Cancel metrics reporting until full funding is restored next year.',
        ],
        correctIndex: 1,
        explanation: 'Risk-based prioritization maximizes risk reduction per dollar spent (Value Delivery), while formal documentation ensures executives accept deferred exposure transparently.',
        distractorExplanations: [
          'Flat percentage cuts underfund critical crown-jewel protections while funding low-priority tasks.',
          'Correct. Prioritize highest business risk reduction and maintain transparency on deferred risks.',
          'Putting everything into one tool breaks Defense-in-Depth and starves cultural readiness.',
          'Stopping metrics eliminates visibility needed to justify future budget recovery.',
        ],
        managerTip: 'Partial budget? Prioritize by Risk Reduction × Strategic Value—never apply blind across-the-board cuts.',
      },
      'cism-d4': {
        cert: 'CISM',
        domainId: 'cism-d4',
        subtopic: topicLabel,
        difficulty: params.difficulty,
        cognitiveTag: 'Incident Response',
        stem: `[Custom Drill · ${topicLabel}] During a tabletop exercise simulating a third-party cloud outage, executives disagree on who holds authority to declare a Crisis and notify key customers. Which gap did the tabletop exercise successfully expose?`,
        options: [
          'Insufficient firewall throughput in the secondary data center',
          'Missing escalation thresholds and unclear RACI authority inside the Incident Response & Crisis Communications Plan',
          'Weak disk encryption ciphers on backup tapes',
          'Need for longer employee passwords',
        ],
        correctIndex: 1,
        explanation: 'Tabletop exercises excel at uncovering ambiguity in governance, escalation criteria, decision rights, and Legal/PR/executive communication handoffs—with zero production risk.',
        distractorExplanations: [
          'Technical throughput requires load or failover testing, not a discussion tabletop.',
          'Correct. Clear declaration criteria and RACI ownership stop paralysis during real crises.',
          'Cipher strength is a control audit item, not the disagreement described.',
          'Password policy is unrelated to crisis declaration authority.',
        ],
        managerTip: 'When leadership hesitates over who calls a Crisis, fix escalation thresholds & RACI in the IRP immediately.',
      },
    };
    const picked = variations[domain.id] ?? variations['cism-d3'];
    return {
      ...picked,
      id: `ai-local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      source: 'ai-generated',
      createdAt: new Date().toISOString(),
    };
  }

  // CISSP local scenario generator grounded in domain glossary & mindset
  const g1 = domain.glossary[0];
  const g2 = domain.glossary[1] ?? domain.glossary[0];
  return {
    id: `ai-local-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
    cert: params.cert,
    domainId: domain.id,
    subtopic: topicLabel,
    difficulty: params.difficulty,
    cognitiveTag: 'Managerial',
    stem: `[Custom Drill · ${topicLabel}] An organization is reviewing controls inside **${domain.title}** (${domain.weight}% CISSP weight). A team lead asks which practice BEST honors "${g1?.term ?? domain.shortTitle}" while keeping decisions defensible for auditors and executives.`,
    options: [
      `Rely on undocumented ad hoc practices until an external breach forces remediation.`,
      `Apply ${g1?.term ?? domain.shortTitle} systematically with documented ownership, risk alignment, and ongoing verification (${g2?.term ?? 'governance review'}).`,
      `Delegate ultimate accountability permanently to an external SaaS vendor with no right-to-audit.`,
      `Purchase the most expensive point appliance available without assessing business impact or cost-benefit.`,
    ],
    correctIndex: 1,
    explanation: `${g1?.term ?? domain.shortTitle}: ${g1?.definition ?? domain.description} Combining clear ownership, risk-aligned controls, and independent verification embodies the core CISSP managerial mindset for ${domain.code}.`,
    distractorExplanations: [
      'Waiting for a breach violates due diligence and due care.',
      `Correct. Aligns directly with ${domain.mindsetSummary}`,
      'Accountability can never be outsourced to a vendor.',
      'Cost-benefit and business impact must precede purchasing expensive controls.',
    ],
    managerTip: domain.mindsetSummary,
    source: 'ai-generated',
    createdAt: new Date().toISOString(),
  };
}

export function builtInGenerateFlashcards(params: {
  cert: CertTrack;
  domainId: string;
  topic?: string;
  count: number;
}): Flashcard[] {
  const domain = getDomainById(params.domainId) ?? ALL_DOMAINS.find((d) => d.cert === params.cert)!;
  const pool: Flashcard[] = [];

  for (const g of domain.glossary) {
    pool.push({
      id: `fc-ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      cert: domain.cert,
      domainId: domain.id,
      deck: params.topic?.trim() || `${domain.cert} ${domain.code} Focus`,
      front: `In ${domain.cert} ${domain.code} (${domain.shortTitle}), define **${g.term}**.`,
      back: g.definition,
      mnemonic: domain.mnemonics[0]?.acronym,
      source: 'ai-generated',
    });
  }

  for (const m of domain.mnemonics) {
    pool.push({
      id: `fc-ai-${Date.now().toString(36)}-${Math.random().toString(36).slice(2, 6)}`,
      cert: domain.cert,
      domainId: domain.id,
      deck: params.topic?.trim() || `${domain.cert} ${domain.code} Focus`,
      front: `Recall the memory aid for: ${m.title}`,
      back: `${m.acronym}\n\n${m.breakdown}`,
      mnemonic: m.examTip,
      source: 'ai-generated',
    });
  }

  return pool.slice(0, Math.max(1, Math.min(params.count, 8)));
}

export function builtInGradeScenario(params: {
  scenarioId: string;
  response: string;
}): ScenarioEvaluation {
  const scenario = EXECUTIVE_SCENARIOS.find((s) => s.id === params.scenarioId)!;
  const lower = params.response.toLowerCase();
  const wordCount = params.response.trim().split(/\s+/).filter(Boolean).length;

  let weightedScore = 0;
  const strengths: string[] = [];
  const gaps: string[] = [];

  const pillars = scenario.rubric.map((r) => {
    const matched = r.keywords.filter((k) => lower.includes(k));
    const ratio = matched.length / Math.max(3, Math.min(r.keywords.length, 6));
    const lengthBonus = wordCount >= 120 ? 12 : wordCount >= 60 ? 6 : 0;
    const rawScore = Math.round(Math.min(100, Math.max(18, ratio * 92 + lengthBonus)));
    weightedScore += (rawScore * r.weight) / 100;

    if (rawScore >= 72) {
      strengths.push(`Strong coverage of **${r.pillar}** (addressed: ${matched.slice(0, 4).join(', ')}).`);
    } else {
      const missing = r.keywords.filter((k) => !matched.includes(k)).slice(0, 4);
      gaps.push(`Deepen **${r.pillar}** — consider weaving in concepts like *${missing.join(', ')}*.`);
    }

    return {
      pillar: r.pillar,
      score: rawScore,
      weight: r.weight,
      feedback:
        rawScore >= 75
          ? `Well aligned with executive expectations. Referenced: ${matched.slice(0, 4).join(', ') || 'key themes'}.`
          : `Needs more explicit treatment of: ${r.criteria}`,
    };
  });

  const totalScore = Math.round(weightedScore);
  const readinessBand: ScenarioEvaluation['readinessBand'] =
    totalScore >= 82
      ? 'Board-Ready'
      : totalScore >= 68
        ? 'Strong Manager'
        : totalScore >= 50
          ? 'Developing'
          : 'Needs Focus';

  return {
    id: `eval_${Date.now().toString(36)}`,
    scenarioId: scenario.id,
    response: params.response,
    totalScore,
    readinessBand,
    pillars,
    strengths:
      strengths.length > 0
        ? strengths
        : ['Clear willingness to tackle the scenario—expand using structured executive pillars below.'],
    gaps:
      gaps.length > 0
        ? gaps
        : ['Compare phrasing directly against the model answer to tighten board-level brevity.'],
    executiveSummary:
      totalScore >= 75
        ? `Solid ${scenario.cert} leadership response (${totalScore}/100). You balanced governance, risk, and operational execution well.`
        : `Scored ${totalScore}/100 (${readinessBand}). Review the missing rubric concepts and model answer below—remember to lead with life safety, business alignment, governance accountability, and structured communication.`,
    modelAnswer: scenario.modelAnswer,
    aiMeta: {
      mode: 'builtin',
      provider: 'builtin',
      model: 'aegispath-rubric-evaluator-v1',
    },
    createdAt: new Date().toISOString(),
  };
}

export function builtInGenerateStudyPlan(params: {
  targetCert: CertTrack | 'BOTH';
  examDate: string;
  hoursPerWeek: number;
  experienceLevel: string;
  weakDomainIds: string[];
}): StudyPlan {
  const days = Math.max(
    14,
    Math.ceil((new Date(params.examDate).getTime() - Date.now()) / (1000 * 60 * 60 * 24))
  );
  const totalWeeks = Math.max(3, Math.min(12, Math.round(days / 7)));
  const domains =
    params.targetCert === 'BOTH'
      ? [...ALL_DOMAINS]
      : ALL_DOMAINS.filter((d) => d.cert === params.targetCert);

  // Prioritize weak domains and high official exam weight
  const prioritized = [...domains].sort((a, b) => {
    const aWeak = params.weakDomainIds.includes(a.id) ? 20 : 0;
    const bWeak = params.weakDomainIds.includes(b.id) ? 20 : 0;
    return bWeak + b.weight - (aWeak + a.weight);
  });

  const weeks: StudyPlanWeek[] = [];
  const studyWeeks = Math.max(1, totalWeeks - 1);
  const chunkSize = Math.max(1, Math.ceil(prioritized.length / studyWeeks));

  for (let w = 0; w < totalWeeks; w++) {
    const isFinalWeek = w === totalWeeks - 1;
    if (isFinalWeek) {
      weeks.push({
        weekNumber: w + 1,
        theme: 'Full Exam Simulation & Final Confidence Sprint',
        focusHours: params.hoursPerWeek,
        summary:
          'Lock in timing, executive mindset, formula recall, and weak-area flashcards without cramming brand-new material the night before.',
        milestones: [
          {
            id: `plan-w${w + 1}-m1`,
            title:
              params.targetCert === 'CISM'
                ? 'Run a full CISM Timed Exam Simulation (target ≥ 75% / 560+ scaled)'
                : 'Run a CISSP CAT Adaptive Simulator session (target ≥ 700 scaled)',
            type: 'quiz',
            cert: params.targetCert,
            estimatedMinutes: 90,
            completed: false,
          },
          {
            id: `plan-w${w + 1}-m2`,
            title: 'Clear all due SM-2 Flashcards (Focus: Formulas, Acronyms, Governance)',
            type: 'flashcards',
            cert: params.targetCert,
            estimatedMinutes: 45,
            completed: false,
          },
          {
            id: `plan-w${w + 1}-m3`,
            title: 'Complete 1 Executive Scenario Lab & review Model Answer rubric',
            type: 'lab',
            cert: params.targetCert,
            estimatedMinutes: 30,
            completed: false,
          },
          {
            id: `plan-w${w + 1}-m4`,
            title: 'Review missed-question rationales & rest well before exam day',
            type: 'review',
            cert: params.targetCert,
            estimatedMinutes: 45,
            completed: false,
          },
        ],
      });
      continue;
    }

    const slice = prioritized.slice(w * chunkSize, (w + 1) * chunkSize);
    const activeSlice = slice.length > 0 ? slice : prioritized.slice(0, 2);
    const primary = activeSlice[0];
    const label = activeSlice.map((d) => `${d.cert} ${d.code}`).join(' & ');

    weeks.push({
      weekNumber: w + 1,
      theme: `Master ${label}: ${primary.shortTitle}${activeSlice[1] ? ` + ${activeSlice[1].shortTitle}` : ''}`,
      focusHours: params.hoursPerWeek,
      summary: `Combine structured reading, targeted scenario drills, and spaced repetition across ${activeSlice.reduce((s, d) => s + d.weight, 0)}% combined domain weight.`,
      milestones: [
        ...activeSlice.slice(0, 2).map((d, idx) => ({
          id: `plan-w${w + 1}-l${idx + 1}`,
          title: `Complete ${d.cert} ${d.code} lessons (${d.shortTitle} · ${d.weight}%)`,
          type: 'lesson' as const,
          cert: d.cert,
          domainId: d.id,
          estimatedMinutes: 60,
          completed: false,
        })),
        {
          id: `plan-w${w + 1}-q1`,
          title: `Score ≥ 75% on a ${primary.cert} ${primary.code} Study Quiz`,
          type: 'quiz',
          cert: primary.cert,
          domainId: primary.id,
          estimatedMinutes: 35,
          completed: false,
        },
        {
          id: `plan-w${w + 1}-f1`,
          title: `Review SM-2 Flashcards for ${label} (4 daily mini-sessions)`,
          type: 'flashcards',
          cert: primary.cert,
          domainId: primary.id,
          estimatedMinutes: 40,
          completed: false,
        },
        ...(w === 1 || w === 3
          ? [
              {
                id: `plan-w${w + 1}-lab`,
                title:
                  primary.cert === 'CISSP' && primary.id === 'cissp-d3'
                    ? 'Drill Bell-LaPadula vs Biba Matrix in Interactive Labs'
                    : 'Run ALE/SLE/ARO Cost-Benefit Lab & submit 1 AI Scenario defense',
                type: 'lab' as const,
                cert: primary.cert,
                domainId: primary.id,
                estimatedMinutes: 25,
                completed: false,
              },
            ]
          : []),
      ],
    });
  }

  return {
    id: `plan_${Date.now().toString(36)}`,
    title:
      params.targetCert === 'BOTH'
        ? 'CISSP + CISM Dual-Track Study Roadmap'
        : `${params.targetCert} Personalized Study Roadmap`,
    targetCert: params.targetCert,
    examDate: params.examDate,
    hoursPerWeek: params.hoursPerWeek,
    experienceLevel: params.experienceLevel,
    weeks,
    createdAt: new Date().toISOString(),
    aiMeta: {
      mode: 'builtin',
      provider: 'builtin',
      model: 'aegispath-planner-v1',
    },
  };
}
