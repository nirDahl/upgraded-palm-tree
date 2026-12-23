# QE Playwright + AI Framework (JavaScript)

Automated UI and API tests written with Playwright and JavaScript, in two separate suites:

- **toolshop/** tests [Toolshop (Practice Software Testing)](https://github.com/testsmith-io/practice-software-testing), run as your own copy in Docker. GitHub Actions runs it against the normal shop and a version with deliberate bugs, **n8n starts it twice a day**, and you get an email for every run.
- **automationexercise/** tests the public demo shop [automationexercise.com](https://automationexercise.com). GitHub Actions runs it on every push and pull request.

```
n8n Schedule (8am & 5pm) ──► GitHub API: start the workflow ──► GitHub Actions runs Playwright
        │
        └─► wait, then ask GitHub for the run's result (repeats until it finishes)
                 └─► Email (passed / failed / didn't start) ──► saved to an n8n data table
                                                                 └─► 6 pm weekday summary email
```

## Project structure

The repo holds two independent test suites, each in its own folder with its own config, page objects and tests.

```
automationexercise/        Suite for automationexercise.com (runs on every push and pull request)
  playwright.config.js
  fixtures.js              Page objects + ad blocking + consent handling
  pages/                   Page objects (one class per page)
  support/                 Test-data helpers
  tests/api/               API tests (no browser needed)
  tests/e2e/               UI tests (tagged @smoke / @regression)
  tests/setup/             Fetches reference data from the API before the UI tests

toolshop/                  Suite for Toolshop (Practice Software Testing), run on your own copy (the twice-daily schedule runs it)
  playwright.config.js
  fixtures.js              Page objects + API client in every test
  pages/                   Page objects
  support/                 API client and money helpers
  tests/api/               API tests
  tests/e2e/               UI tests
  docker/                  Settings for running Toolshop in Docker (used by scripts/toolshop.ps1)

scripts/toolshop.ps1       Start, stop and reset Toolshop on your PC (and in CI)
scripts/notify-n8n.js      Turns the JSON report into a summary for n8n
.github/workflows/         toolshop.yml (Toolshop, started by n8n) and playwright.yml (automationexercise, push/PR)
n8n/                       Importable n8n workflow
```

Each suite writes its reports inside its own folder (`test-results/` and `playwright-report/`).

## Run locally

```bash
npm install
npx playwright install chromium
```

**automationexercise**

```bash
npm test                 # everything
npm run test:smoke       # only @smoke
npm run test:api         # API only
npm run test:ui          # Playwright UI mode
npm run report           # open the last HTML report
```

**Toolshop** (needs Docker Desktop running)

```bash
npm run toolshop:start       # start Toolshop at http://localhost:4200 (API on :8091)
npm run test:toolshop        # everything
npm run test:toolshop:smoke  # only @smoke
npm run report:toolshop      # open the last HTML report
npm run toolshop:stop        # stop it (data is kept)
```

Other Toolshop commands: `toolshop:start:bugs` (the version with deliberate bugs), `toolshop:reset`, `toolshop:status`, `toolshop:logs`, `toolshop:remove`.

## The twice-daily schedule (n8n)

n8n runs on your PC, so GitHub can't call it. Instead n8n checks GitHub itself:

1. **Twice a day (8am & 5pm)**, America/Toronto time.
2. **Start GitHub Actions run** asks GitHub to start `toolshop.yml` (a fine-grained GitHub token with *Actions: Read and write* on this repo, saved as an n8n GitHub credential).
3. **Wait**, then **check GitHub for the run** every 2 minutes until it finishes (it gives up after about 30 minutes).
4. Sends an email and saves the run to the `playwright_runs` data table. The email says whether the normal shop passed (and the failed step if not), and whether the tests caught the deliberate bugs in `sprint5-with-bugs`.
5. A second workflow, **Toolshop daily summary**, emails a summary of the day's runs at 6 pm on weekdays.

No GitHub secrets are needed for this. `n8n/playwright-scheduler.json` is the earlier webhook version of the workflow and is out of date.

## Simpler alternative (no n8n)
GitHub Actions can schedule itself:
```yaml
on:
  schedule:
    - cron: '0 13,22 * * *'   # UTC = 8am & 5pm Toronto (EST)
```
n8n is worth it when you want orchestration beyond CI: routing results to email/Slack/Jira, adding AI failure triage, or triggering tests from other events.

## Next steps
- Add release gates: Toolshop smoke tests on every pull request, and fail the run if the tests stop catching the bugs in `sprint5-with-bugs`.
- Add an AI step in n8n before the email. It classifies each failure as a product bug, flaky test, or environment issue and writes a short summary.
- Use Playwright MCP or Playwright test agents (`npx playwright init-agents`) to explore the app and draft new tests, then review them by hand.
