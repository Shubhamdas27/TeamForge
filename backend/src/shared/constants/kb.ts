export const PAGE_STATUSES = {
  DRAFT: 'draft',
  IN_REVIEW: 'in_review',
  PUBLISHED: 'published',
} as const;

export type PageStatus = (typeof PAGE_STATUSES)[keyof typeof PAGE_STATUSES];

export const PAGE_SCOPES = {
  WORKSPACE: 'workspace',
  TEAM: 'team',
} as const;

export type PageScope = (typeof PAGE_SCOPES)[keyof typeof PAGE_SCOPES];

export const DEFAULT_KB_TEMPLATES: ReadonlyArray<{
  name: string;
  description: string;
  category: string;
  contentHtml: string;
  contentMarkdown: string;
}> = [
  {
    name: 'Meeting Notes',
    description: 'Capture agenda items, discussion summary, and owners',
    category: 'Operations',
    contentHtml:
      '<h2>Meeting Agenda</h2><ul><li>Review weekly priorities</li><li>Blockers &amp; dependencies</li></ul><h2>Action Items</h2><table><thead><tr><th>Task</th><th>Owner</th><th>Due Date</th></tr></thead><tbody><tr><td>Follow up on action items</td><td>TBD</td><td>Friday</td></tr></tbody></table>',
    contentMarkdown:
      '## Meeting Agenda\n- Review weekly priorities\n- Blockers & dependencies\n\n## Action Items\n| Task | Owner | Due Date |\n| --- | --- | --- |\n| Follow up on action items | TBD | Friday |',
  },
  {
    name: 'Engineering RFC',
    description: 'Technical design proposal with tradeoffs and rollout milestones',
    category: 'Engineering',
    contentHtml:
      '<h2>Context &amp; Problem</h2><p>Describe what problem this proposal addresses.</p><h2>Proposed Architecture</h2><pre><code>Client -&gt; API Gateway -&gt; Service Layer -&gt; PostgreSQL</code></pre><h2>Rollout &amp; Testing Plan</h2><ul><li>Unit and integration coverage</li><li>Staged rollout verification</li></ul>',
    contentMarkdown:
      '## Context & Problem\nDescribe what problem this proposal addresses.\n\n## Proposed Architecture\n```\nClient -> API Gateway -> Service Layer -> PostgreSQL\n```\n\n## Rollout & Testing Plan\n- Unit and integration coverage\n- Staged rollout verification',
  },
  {
    name: 'Standard Operating Procedure',
    description: 'Repeatable step-by-step runbook for team processes',
    category: 'Playbooks',
    contentHtml:
      '<h2>Purpose</h2><p>Outline the goal and scope of this SOP.</p><h2>Checklist</h2><ol><li>Verify prerequisites</li><li>Execute core steps</li><li>Document completion</li></ol>',
    contentMarkdown:
      '## Purpose\nOutline the goal and scope of this SOP.\n\n## Checklist\n1. Verify prerequisites\n2. Execute core steps\n3. Document completion',
  },
];
