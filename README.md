# QE Playwright + AI Framework (JavaScript)

Automated UI and API tests for an e-commerce site ([automationexercise.com](https://automationexercise.com)), built with Playwright and JavaScript.
They run in GitHub Actions, **n8n starts them twice a day**, and you get an email for every pass or fail.

```
n8n Schedule (8am & 5pm) ──► GitHub API: start workflow ──► GitHub Actions runs Playwright
                                                                     │
      Email (passed / failed) ◄── n8n IF ◄── n8n Webhook ◄───────────┘ notify-n8n.js posts summary
```

## Project structure

```
pages/                 Page Objects (one class per page)
tests/e2e/             UI tests (tagged @smoke / @regression)
tests/api/             API tests (no browser needed)
fixtures.js            Custom fixtures: page objects + ad blocking + consent handling
scripts/notify-n8n.js  Turns the JSON report into a summary and posts it to n8n
.github/workflows/     CI pipeline
n8n/                   Importable n8n workflow
```

## Run locally

```bash
npm install
npx playwright install chromium
npm test                 # everything
npm run test:smoke       # only @smoke
npm run test:api         # API only
npm run test:ui          # Playwright UI mode (great for learning/debugging)
npm run report           # open the last HTML report
npm run codegen          # record actions and generate locators
```

## Set up the twice-daily schedule with n8n

### 1. Push this repo to GitHub
The workflow file must be on the `main` branch for the dispatch API to find it.

### 2. Create a GitHub token for n8n
GitHub → Settings → Developer settings → **Fine-grained tokens** → New token
- Repository access: only this repo
- Permissions: **Actions → Read and write**

### 3. Import the workflow into n8n
n8n → Workflows → **Import from file** → `n8n/playwright-scheduler.json`, then:

| Node | What to change |
|---|---|
| **Start GitHub Actions run** | Replace `YOUR_GITHUB_USER/YOUR_REPO` in the URL. Credential: *Header Auth*, Name `Authorization`, Value `Bearer <your GitHub token>` |
| **Results from GitHub** (Webhook) | Credential: *Header Auth*, Name `X-Webhook-Token`, Value = a long random string you make up |
| **Email: passed / Email: failed** | Connect your Gmail credential and change `you@example.com` (or swap in a *Send Email* SMTP node) |
| **Twice a day** | Cron `0 8,17 * * *` = 8:00 and 17:00 in the workflow time zone (set to America/Toronto) |

Then **activate** the workflow. Copy the Webhook node's **Production URL** (it contains `/webhook/`, not `/webhook-test/`).

### 4. Add GitHub repo secrets
Repo → Settings → Secrets and variables → Actions:
- `N8N_WEBHOOK_URL` = the webhook Production URL
- `N8N_WEBHOOK_TOKEN` = the same random string used in step 3

> Your n8n instance must be reachable from the internet so GitHub can call the webhook (n8n Cloud works as-is; self-hosted needs a public URL or a tunnel).

### 5. Test it
Run the n8n workflow manually ("Execute workflow") → watch the run appear in GitHub Actions → an email arrives when it finishes.

Only `workflow_dispatch` runs send emails. Push/PR runs don't, so your inbox stays quiet during development.

## Simpler alternative (no n8n)
GitHub Actions can schedule itself:
```yaml
on:
  schedule:
    - cron: '0 13,22 * * *'   # UTC = 8am & 5pm Toronto (EST)
```
n8n is worth it when you want orchestration beyond CI: routing results to email/Slack/Jira, adding AI failure triage, or triggering tests from other events.

## Next steps (AI layer)
- Add an AI step in n8n between the Webhook and the email. It classifies each failure as a product bug, flaky test, or environment issue and writes a short summary.
- Use Playwright MCP or Playwright test agents (`npx playwright init-agents`) to explore the app and draft new tests, then review them by hand.
