// Shared location and helpers for the per-run test data file.
// The file is generated fresh on every run by tests/setup/data.setup.js
// and must never be committed (see .gitignore).
const fs = require('fs');
const path = require('path');

const DATA_FILE = path.join(__dirname, '..', 'playwright', '.data', 'test-data.json');

function writeTestData(data) {
  fs.mkdirSync(path.dirname(DATA_FILE), { recursive: true });
  fs.writeFileSync(DATA_FILE, JSON.stringify(data, null, 2));
}

function loadTestData() {
  if (!fs.existsSync(DATA_FILE)) {
    throw new Error(
      `Test data file not found: ${DATA_FILE}\n` +
        'It is created by the "setup-data" project. Run the e2e tests through the ' +
        '"chromium" project (it runs setup-data first), or run: npx playwright test --project=setup-data'
    );
  }
  return JSON.parse(fs.readFileSync(DATA_FILE, 'utf8'));
}

module.exports = { DATA_FILE, writeTestData, loadTestData };
