#!/usr/bin/env bash
# Runs once when the Codespace is created: configures env, installs deps,
# applies the database schema, and seeds demo data.
set -euo pipefail

# 1. Create a .env if missing, pointed at the Codespace's Postgres service.
if [ ! -f .env ]; then
  cp .env.example .env
fi
python3 - <<'PY'
import re
s = open(".env").read()
s = re.sub(r'DATABASE_URL=.*',
           'DATABASE_URL="postgresql://postgres:postgres@db:5432/restaurant?schema=public"', s)
s = re.sub(r'AUTH_SECRET=.*',
           'AUTH_SECRET="codespace-dev-secret-change-me"', s)
open(".env", "w").write(s)
print("Wrote .env (Postgres + dev AUTH_SECRET)")
PY

# 2. Install dependencies.
npm install

# 3. Wait for Postgres, then apply the schema (retry while the DB boots).
for i in $(seq 1 30); do
  if npx prisma migrate deploy; then
    break
  fi
  echo "Waiting for the database to be ready... ($i)"
  sleep 2
done

# 4. Seed demo data (demo restaurant "bella", login owner@example.com / password123).
npm run db:seed || echo "Seed skipped/failed (you can run 'npm run db:seed' manually)."

echo ""
echo "✅ Setup complete!"
echo "   Start the app with:  npm run dev"
echo "   Then open the forwarded port 3000 when prompted."
echo "   Demo login: owner@example.com / password123   ·   Demo site: /r/bella"
echo ""
echo "   (Optional) For the AI assistant, add ANTHROPIC_API_KEY as a Codespaces"
echo "   secret or in .env, then restart 'npm run dev'."
