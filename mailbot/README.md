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

## Eigene Mail-KI (Sortierer)
`mailki/train.py` trainiert einen kleinen Klassifikator (kunde / presse / privat / massen / heikel) mit numpy auf
gehashten Wort- und Buchstabenmerkmalen. Trainingsdaten: `mailki/data.py`. Prüfsätze: `mailki/testset.py` (32/34 richtig)
und `mailki/testset2.py` (20/20 richtig, nach dem Training geschrieben). Das Modell landet in `src/mailki-model.json`
(53 KB), die Auswertung im Worker macht `src/mailki.js` (0,1 ms pro Mail). `mailki/parity.mjs` prüft, dass JS und Python gleich rechnen.

## Ablauf pro Mail
Mail-KI sortiert → große KI (Cloudflare Workers AI) entscheidet und schreibt → feste Regeln prüfen (Preise, Zusagen,
Sprache, Zahlungsdienste) → zweite KI prüft als Qualitätskontrolle → bei Fehlern einmal neu schreiben und erneut prüfen →
nur dann senden. Gesprächsverläufe werden 60 Tage im KV-Speicher gemerkt. Kundenanfragen im Spam-Ordner werden zurückgeholt.
