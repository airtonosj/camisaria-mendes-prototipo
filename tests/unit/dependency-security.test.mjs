import assert from 'node:assert/strict';
import { readFileSync } from 'node:fs';
import test from 'node:test';

// Check nested copies too. A clean npm audit previously missed the Hostinger alerts.
test('the lockfile excludes dependency versions flagged by Hostinger in December 2026', () => {
  const { packages } = JSON.parse(readFileSync(new URL('../../package-lock.json', import.meta.url), 'utf8'));
  const flagged = new Map([
    ['nodemailer', ['10.5.0', '10.6.11']],
    ['js-yaml', ['4.3.2']],
    ['flatted', ['3.4.4']],
  ]);
  for (const [path, entry] of Object.entries(packages)) {
    const versions = flagged.get(entry.name ?? path.split('/').at(-1));
    if (versions) assert.ok(!versions.includes(entry.version), path + '@' + entry.version);
  }
});
