#!/usr/bin/env bash
# Jalankan SEMUA ujian sandbox MYRIDERKU pada Firebase Emulator (projek demo-myriderku — tiada sambungan produksi).
# Keperluan (sekali): npm i firebase-tools@13 @firebase/rules-unit-testing@3 firebase@10 firebase-admin@13 firebase-functions@6
# firebase.json perlu emulator database (9000) & auth (9099), dengan "rules" menunjuk ke Rules V92 calon.
set -u
cd "$(dirname "$0")/../.."
BE_STAGING="${BE_STAGING:-/tmp/myr-staging-functions-index.js}"
git show origin/staging-v89-1:functions/index.js > "$BE_STAGING" 2>/dev/null || echo "(amaran: branch staging-v89-1 tiada; langkau)"
npx firebase emulators:exec --only database,auth --project demo-myriderku "
  node rules-candidates/tests/rules.test.js | tail -1;
  node functions-candidates/tests/customer-callables.test.js | tail -1;
  node payments-candidates/tests/payments.test.js | tail -1;
  BACKEND=index.js node functions-candidates/tests/backend-regression.test.js | tail -1;
  BACKEND=$BE_STAGING node functions-candidates/tests/backend-regression.test.js | tail -1;
  BACKEND=functions-candidates/functions-index.V92_CANDIDATE.js node functions-candidates/tests/backend-regression.test.js | tail -1
"
