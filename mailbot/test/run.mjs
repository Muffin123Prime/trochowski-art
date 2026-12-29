import { webcrypto } from "node:crypto";
import * as fake from "./fake-sockets.mjs";
const W = (await import("../build/worker-test.mjs")).default;
const kv = new Map();
const KV = { get: async (k, t) => { const v = kv.get(k); return v == null ? null : t === "json" ? JSON.parse(v) : v; }, put: async (k, v) => kv.set(k, v), delete: async (k) => kv.delete(k) };
const AI = { run: async (m, input) => {
  const u = input.messages[1].content;
  let r;
  if (/Gedankentanz/.test(u)) r = { aktion: "antworten", peter_noetig: true, grund: "Kaufinteresse", antwort: "Guten Tag Frau Becker,\n\nvielen Dank für Ihr Interesse an „Gedankentanz“ (Acryl auf Leinwand, 50 × 60 cm). Der Preis beträgt 6.400 €. Herr Trochowski meldet sich persönlich bei Ihnen mit den nächsten Schritten." };
  else if (/Formular/.test(u)) r = { aktion: "antworten", peter_noetig: false, grund: "Frage zur Ausstellung", antwort: "Guten Tag,\n\nvielen Dank für Ihre Nachricht. Die Ausstellung „A New Playground“ lief im Oktober 2026 in der MUMA Gallery Hamburg. Alle Werke finden Sie auf unserer Website." };
  else if (/Grillen/.test(u)) r = { aktion: "ignorieren", peter_noetig: false, grund: "privat", antwort: "" };
  else if (/Rabatt/.test(u)) r = { aktion: "antworten", peter_noetig: true, grund: "Preisfrage", antwort: "Guten Tag Herr Klein,\n\nwir können Ihnen das Bild gern für 5.000 € anbieten, das ist ein Rabatt von 20 Prozent auf den regulären Preis." };
  else r = { aktion: "ignorieren", grund: "?" };
  return { choices: [{ message: { content: "Hier: " + JSON.stringify(r) } }] };
} };
const env = { KV, AI, ENC_KEY: Buffer.from(webcrypto.getRandomValues(new Uint8Array(32))).toString("base64") };
const call = async (path, body) => { const r = await W.fetch(new Request("https://x" + path, { method: body ? "POST" : "GET", body: body ? JSON.stringify(body) : undefined, headers: { origin: "https://muffin123prime.github.io" } }), env); return [r.status, await r.json(), r.headers.get("access-control-allow-origin")]; };
let fails = 0; const ok = (c, m) => { console.log((c ? "PASS " : "FAIL ") + m); if (!c) fails++; };

let [st, j, ao] = await call("/api/setup", { email: "peter@gmail.com", appPassword: "zzzz zzzz zzzz zzzz", newPin: "123456" });
ok(st === 400 && /abgelehnt/.test(j.error), "falsches App-Passwort abgelehnt");
ok(ao === "https://muffin123prime.github.io", "CORS-Header");
[st, j] = await call("/api/setup", { email: "peter@gmail.com", appPassword: "abcd efgh", newPin: "123456" });
ok(st === 400 && /16/.test(j.error), "zu kurzes Passwort");
[st, j] = await call("/api/setup", { email: "peter@gmail.com", appPassword: "abcd efgh ijkl mnop", newPin: "12" });
ok(st === 400 && /PIN/.test(j.error), "zu kurze PIN");
[st, j] = await call("/api/setup", { email: "Peter@Gmail.com", appPassword: "abcd efgh ijkl mnop", newPin: "123456" });
ok(st === 200 && j.ok, "Einrichtung klappt");
ok(!kv.get("config").includes("abcdefghijklmnop"), "Passwort verschlüsselt gespeichert");
[st, j] = await call("/api/status");
ok(j.configured && j.enabled && j.email === "pet…@gmail.com", "Status " + JSON.stringify(j));
[st, j] = await call("/api/setup", { email: "x@gmail.com", appPassword: "abcd efgh ijkl mnop", newPin: "999999" });
ok(st === 403, "Überschreiben ohne PIN verboten");
[st, j] = await call("/api/overview", { pin: "000000" });
ok(st === 403, "falsche PIN");
[st, j] = await call("/api/overview", { pin: "123456" });
ok(st === 200 && j.log[0].action === "eingerichtet", "Übersicht mit PIN");

const mails = {
  11: "From: Anna Becker <anna@web.de>\r\nTo: peter@gmail.com\r\nSubject: Gedankentanz\r\nMessage-ID: <a1@web.de>\r\nDate: Tue, 29 Dec 2026 15:00:00 +0100\r\nContent-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: 8bit\r\n\r\nHallo, ist Gedankentanz noch zu haben? Was kostet es? Grüße Anna Becker\r\n",
  12: "From: Shop <news@shop.de>\r\nTo: peter@gmail.com\r\nSubject: Sale!\r\nList-Unsubscribe: <mailto:u@shop.de>\r\nContent-Type: text/plain\r\n\r\nJetzt 50% sparen\r\n",
  13: "From: Netlify Forms <formresponses@netlify.com>\r\nReply-To: tom@gmx.de\r\nTo: peter@gmail.com\r\nSubject: Neue Nachricht über Formular kontakt\r\nMessage-ID: <n1@netlify>\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nname: Tom\r\nemail: tom@gmx.de\r\nnachricht: Wann war die Ausstellung? (Formular)\r\n",
  14: "From: Kumpel <kumpel@gmail.com>\r\nTo: peter@gmail.com\r\nSubject: Grillen am Samstag?\r\nContent-Type: text/plain\r\n\r\nKommst du am Samstag zum Grillen?\r\n",
  15: "From: Max Klein <max@klein.de>\r\nTo: peter@gmail.com\r\nSubject: Rabatt?\r\nContent-Type: text/plain\r\n\r\nGeht beim Preis noch was? Rabatt?\r\n"
};
fake.setMails(mails);
[st, j] = await call("/api/run", { pin: "123456" });
ok(j.ok && j.checked === 3, "Lauf 1 " + JSON.stringify(j));
[st, j] = await call("/api/run", { pin: "123456" });
ok(j.ok && j.checked === 2 && j.marked === 1 && j.ignored === 1, "Lauf 2 " + JSON.stringify(j));
[st, j] = await call("/api/run", { pin: "123456" });
ok(j.ok && j.checked === 0, "Lauf 3 nichts doppelt " + JSON.stringify(j));

const rcpts = fake.sent.filter((s) => s.startsWith("RCPT")); const msgs = fake.sent.filter((s) => !s.startsWith("RCPT"));
ok(rcpts.length === 2 && rcpts[0].includes("anna@web.de") && rcpts[1].includes("tom@gmx.de"), "genau 2 Antworten an Anna und Tom: " + rcpts.join(" | "));
const m0 = msgs[0]; const body = Buffer.from(m0.split("\n\n").slice(1).join("").replace(/\s/g, ""), "base64").toString();
ok(/In-Reply-To: <a1@web.de>/.test(m0) && /Subject: Re: Gedankentanz/.test(m0) && /Auto-Submitted: auto-replied/.test(m0), "Antwort-Kopfzeilen");
ok(body.includes("6.400 €") && body.includes("Atelier Piotr Trochowski") && body.includes("KI") && body.includes("> Hallo, ist Gedankentanz"), "Antworttext mit Signatur, KI-Hinweis und Zitat");
console.log("---\n" + body + "\n---");
ok(fake.stored.some((s) => s === "UID STORE 11 +X-GM-LABELS (KI-beantwortet KI-bitte-ansehen)"), "Anna: beantwortet + markiert, bleibt ungelesen");
ok(fake.stored.some((s) => s === "UID STORE 13 +FLAGS (\\Seen)"), "Tom: beantwortet und gelesen");
ok(!fake.stored.some((s) => s.startsWith("UID STORE 14")), "Privat: unberührt");
ok(fake.stored.some((s) => s === "UID STORE 15 +X-GM-LABELS (KI-bitte-ansehen)"), "Rabatt-Antwort vom Prüfer gestoppt");
ok(!fake.stored.some((s) => s.startsWith("UID STORE 12")), "Newsletter unberührt");
[st, j] = await call("/api/overview", { pin: "123456" });
console.log(j.log.map((l) => `${l.uid || ""} ${l.action}: ${(l.detail || "").slice(0, 90).replace(/\n/g, " ")}`).join("\n"));
[st, j] = await call("/api/toggle", { pin: "123456", enabled: false });
ok(j.enabled === false, "Pause");
const r = await W.scheduled({}, env, { waitUntil: (p) => p });
[st, j] = await call("/api/disconnect", { pin: "123456" });
ok(j.ok && !kv.get("config"), "Trennen löscht Zugangsdaten");
console.log(fails ? fails + " FAILED" : "ALL OK");
