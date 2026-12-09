import assert from "node:assert/strict";
import fs from "node:fs";
import path from "node:path";

const root = process.cwd();

const requiredFiles = [
  "src/app/page.tsx",
  "src/app/auth/page.tsx",
  "src/app/items/page.tsx",
  "src/app/items/[type]/[id]/page.tsx",
  "src/app/report-lost/page.tsx",
  "src/app/report-found/page.tsx",
  "src/app/matches/page.tsx",
  "src/app/verification/page.tsx",
  "src/app/notifications/page.tsx",
  "src/app/api/items/lost/route.ts",
  "src/app/api/items/found/route.ts",
  "src/app/api/items/[type]/[id]/route.ts",
  "src/app/api/ai/analyze-image/route.ts",
  "src/app/api/ai/run-matching/route.ts",
  "src/app/api/verification/route.ts",
  "src/agents/gemini-client.ts",
  "src/agents/orchestrator.ts",
  "supabase/migrations/001_initial_schema.sql",
];

for (const rel of requiredFiles) {
  const full = path.join(root, rel);
  assert.ok(fs.existsSync(full), `Missing required file: ${rel}`);
}

const dataStore = fs.readFileSync(path.join(root, "src/lib/data-store.ts"), "utf8");
assert.ok(
  dataStore.includes("FORBIDDEN:"),
  "Authorization checks must enforce FORBIDDEN guards"
);
assert.ok(
  dataStore.includes("claimant_id: attempt.claimant_id ?? user?.id ?? null"),
  "saveVerificationAttempt must populate claimant_id from authenticated user"
);

const verificationRoute = fs.readFileSync(
  path.join(root, "src/app/api/verification/route.ts"),
  "utf8"
);
assert.ok(
  verificationRoute.includes("isForbidden ? 403 : 500"),
  "PATCH /api/verification must return 403 on unauthorized review decisions"
);

console.log(`Smoke test passed (${requiredFiles.length} core files & security invariants verified).`);
