# Mail-Assistent (Cloudflare Worker `trochowski-mail`)

Liest alle 5 Minuten neue Mails im Gmail-Postfach des Ateliers (IMAP mit App-Passwort),
beantwortet Kundenanfragen mit Cloudflare Workers AI (kostenlos) und markiert in Gmail,
was Piotr Trochowski selbst ansehen sollte (Label `KI-bitte-ansehen`).

- Einrichtungsseite: https://muffin123prime.github.io/trochowski-mail/
- Worker: https://trochowski-mail.muffin123prime.workers.dev
- Wissensblatt: `node gen_knowledge.js` liest `assets/js/works.js` der Website, danach neu bauen und `./deploy.sh`.
- Bauen: `npx esbuild src/worker.js --bundle --format=esm --platform=neutral --main-fields=module,main --loader:.json=json --external:cloudflare:sockets --outfile=build/worker.js`
- Tests ohne echtes Postfach: Test-Build mit `--alias:cloudflare:sockets=./test/fake-sockets.mjs --outfile=build/worker-test.mjs`, dann `node test/run.mjs`.

Zugangsdaten liegen nur verschlüsselt im KV-Speicher des Workers, nie im Repository.
