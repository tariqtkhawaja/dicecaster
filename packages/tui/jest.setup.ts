import { mkdtempSync, rmSync } from 'node:fs';
import { tmpdir } from 'node:os';
import { join } from 'node:path';

// history.ts captures HOME at import time. Never run cleanup on a user's rolls.
const home = mkdtempSync(join(tmpdir(), 'dicecaster-test-'));
process.env.HOME = home;
afterAll(() => rmSync(home, { recursive: true, force: true }));
