// Reads Playwright's JSON report and posts a summary to an n8n webhook.
// Runs as the last step of the GitHub Actions job (even when tests fail).
// Needs Node 18+ (built-in fetch).

const fs = require('fs');
const path = require('path');

const webhookUrl = process.env.N8N_WEBHOOK_URL;
const webhookToken = process.env.N8N_WEBHOOK_TOKEN || '';
const reportPath = path.join(__dirname, '..', 'automationexercise', 'test-results', 'results.json');

function collectFailed(suites, out = []) {
  for (const suite of suites || []) {
    for (const spec of suite.specs || []) {
      if (!spec.ok) {
        const project = spec.tests?.[0]?.projectName || '';
        out.push(`${spec.file} › ${spec.title}${project ? ` [${project}]` : ''}`);
      }
    }
    collectFailed(suite.suites, out);
  }
  return out;
}

// Keeps the first line of an error and drops terminal colour codes.
function firstLine(message) {
  return String(message || 'Unknown error')
    .replace(/\u001b\[[0-9;]*m/g, '')
    .split('\n')[0]
    .slice(0, 300);
}

function buildSummary() {
  const runUrl = `${process.env.GITHUB_SERVER_URL}/${process.env.GITHUB_REPOSITORY}/actions/runs/${process.env.GITHUB_RUN_ID}`;
  const base = {
    repo: process.env.GITHUB_REPOSITORY || 'local',
    branch: process.env.GITHUB_REF_NAME || '',
    trigger: process.env.GITHUB_EVENT_NAME || '',
    runUrl,
    finishedAt: new Date().toISOString(),
  };

  if (!fs.existsSync(reportPath)) {
    // Tests never ran (e.g. install failed) — still tell n8n so you get an email.
    return {
      ...base, status: 'error', passed: 0, failed: 0, flaky: 0, skipped: 0, durationSec: 0, failedTests: [],
      errors: ['No test report was produced. The job probably failed before the tests ran.'],
    };
  }

  const report = JSON.parse(fs.readFileSync(reportPath, 'utf8'));
  const s = report.stats || {};
  const failed = s.unexpected || 0;
  const total = (s.expected || 0) + failed + (s.flaky || 0) + (s.skipped || 0);

  // Errors outside the tests (a spec file that fails to load, a broken config, a crashed
  // global setup) are NOT counted in stats.unexpected, so a broken run would look green.
  const errors = (report.errors || []).map((e) => firstLine(e.message));
  if (total === 0 && errors.length === 0) errors.push('No tests ran. Check the --grep filter and testDir.');

  let status = 'passed';
  if (errors.length > 0) status = 'error';
  else if (failed > 0) status = 'failed';

  return {
    ...base,
    status,
    passed: s.expected || 0,
    failed,
    flaky: s.flaky || 0,
    skipped: s.skipped || 0,
    durationSec: Math.round((s.duration || 0) / 1000),
    failedTests: collectFailed(report.suites),
    errors,
  };
}

(async () => {
  const summary = buildSummary();
  console.log('Test summary:', JSON.stringify(summary, null, 2));

  if (!webhookUrl) {
    console.log('N8N_WEBHOOK_URL not set — skipping notification.');
    return;
  }

  const res = await fetch(webhookUrl, {
    method: 'POST',
    headers: { 'Content-Type': 'application/json', 'X-Webhook-Token': webhookToken },
    body: JSON.stringify(summary),
  });
  console.log(`n8n responded with HTTP ${res.status}`);
  if (!res.ok) process.exitCode = 1;
})();
