#!/bin/bash
# Lädt den gebauten Worker hoch; Secrets bleiben erhalten.
cd "$(dirname "$0")"
A=$(cat ../cf_acct); KV=$(cat kvid)
printf '{"main_module":"worker.js","compatibility_date":"2025-09-01","keep_bindings":["secret_text"],"bindings":[{"type":"ai","name":"AI"},{"type":"kv_namespace","name":"KV","namespace_id":"%s"}]}' "$KV" > meta.json
curl -s -X PUT "https://api.cloudflare.com/client/v4/accounts/$A/workers/scripts/trochowski-mail" -F 'metadata=@meta.json;type=application/json' -F 'worker.js=@build/worker.js;type=application/javascript+module' | python3 -c "import sys,json; d=json.load(sys.stdin); print('deploy', d.get('success'), d.get('errors'))"
