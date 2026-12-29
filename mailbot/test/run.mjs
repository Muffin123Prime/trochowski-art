import { webcrypto } from "node:crypto";
import * as fake from "./fake-sockets.mjs";
const W = (await import("../build/worker-test.mjs")).default;
const kv = new Map();
const KV = { get: async (k, t) => { const v = kv.get(k); return v == null ? null : t === "json" ? JSON.parse(v) : v; }, put: async (k, v) => kv.set(k, v), delete: async (k) => kv.delete(k) };
const aiCalls = [];
const AI = { run: async (m, input) => {
  const sys = input.messages[0].content, u = input.messages[1].content;
  aiCalls.push({ check: /Qualitätskontrolle/.test(sys), u });
  if (/Qualitätskontrolle/.test(sys)) {
    if (/Sturzflug/.test(u) && /5\.900/.test(u.split("ANTWORTENTWURF:").pop())) return { choices: [{ message: { content: JSON.stringify({ ok: false, fehler: "falscher Preis 5.900 €, richtig 6.200 €" }) } }] };
    return { choices: [{ message: { content: '{"ok":true}' } }] };
  }
  let r; const hist = /BISHERIGES GESPRÄCH/.test(u); const nu = u.split("NEUE MAIL:").pop();
  if (/Rabatt/.test(nu)) r = { aktion: "antworten", peter_noetig: true, grund: "Preisfrage", antwort: "Guten Tag Herr Klein,\n\nwir können Ihnen das Bild gern für 5.000 € anbieten, das ist ein Rabatt von 20 Prozent auf den regulären Preis." };
  else if (hist && /nehme es/.test(nu)) r = { aktion: "antworten", peter_noetig: true, grund: "Kaufzusage", antwort: "Guten Tag Frau Becker,\n\nschön, dass Sie sich entschieden haben. Ihre Nachricht ist an Herrn Trochowski weitergegeben, er meldet sich so bald wie möglich persönlich." };
  else if (hist && /Danke/.test(nu)) r = { aktion: "erledigt", peter_noetig: false, grund: "nur Dank", antwort: "" };
  else if (/Gedankentanz/.test(u)) r = { aktion: "antworten", peter_noetig: true, grund: "Kaufinteresse", antwort: "Guten Tag Frau Becker,\n\nvielen Dank für Ihr Interesse an „Gedankentanz“ (Acryl auf Leinwand, 50 × 60 cm). Der Preis beträgt 6.400 €. Herr Trochowski meldet sich persönlich bei Ihnen mit den nächsten Schritten.\n\nMit freundlichen Grüßen" };
  else if (/Sturzflug/.test(u) && /6\.200 €/.test(u)) r = { aktion: "antworten", peter_noetig: true, grund: "Preisfrage", antwort: "Guten Tag,\n\nvielen Dank für Ihre Nachricht. „Sturzflug“ kostet 6.200 €. Herr Trochowski meldet sich persönlich bei Ihnen." };
  else if (/Sturzflug/.test(u)) r = { aktion: "antworten", peter_noetig: true, grund: "Preisfrage", antwort: "Guten Tag,\n\nvielen Dank für Ihre Nachricht. „Sturzflug“ kostet 5.900 €. Herr Trochowski meldet sich persönlich bei Ihnen." };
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

const H = (from, subj, body, extra = "") => `From: ${from}\r\nTo: peter@gmail.com\r\nSubject: ${subj}\r\nMessage-ID: <${Math.random()}@x>\r\nDate: Tue, 29 Dec 2099 15:00:00 +0100\r\n${extra}Content-Type: text/plain; charset=utf-8\r\nContent-Transfer-Encoding: 8bit\r\n\r\n${body}\r\n`;
fake.setMails({
  11: H("Anna Becker <anna@web.de>", "Gedankentanz", "Hallo, ist Gedankentanz noch zu haben? Was kostet es? Ich würde es gerne kaufen. Grüße Anna Becker", "X-Thread: 500\r\n"),
  12: H("Shop <news@shop.de>", "Sale!", "Jetzt 50% sparen", "List-Unsubscribe: <mailto:u@shop.de>\r\n"),
  13: "From: Netlify Forms <formresponses@netlify.com>\r\nReply-To: tom@gmx.de\r\nTo: peter@gmail.com\r\nSubject: Neue Nachricht über Formular kontakt\r\nMessage-ID: <n1@netlify>\r\nContent-Type: text/plain; charset=utf-8\r\n\r\nname: Tom\r\nemail: tom@gmx.de\r\nnachricht: Wann war die Ausstellung? Ich interessiere mich für Ihre Bilder. (Formular)\r\n",
  14: H("Kumpel <kumpel@gmail.com>", "Grillen am Samstag?", "Hey, kommst du am Samstag zum Grillen? LG"),
});
fake.setSpam({
  3: H("Markus Weber <markus@web.de>", "Anfrage zu Ihrem Bild Sturzflug", "Guten Tag, ich bin von Sturzflug begeistert. Ist das Bild noch zu haben, und was kostet es? Ist ein Versand nach Köln möglich? Grüße Markus Weber"),
  4: H("Lotto <win@lotto.biz>", "Gewinnbenachrichtigung", "Herzlichen Glückwunsch! Sie haben 1.000.000 Euro gewonnen. Senden Sie uns Ihre Bankdaten."),
});
[st, j] = await call("/api/run", { pin: "123456" });
ok(j.ok && j.rescued === 1 && j.checked === 4, "Lauf 1 " + JSON.stringify(j));
ok(fake.stored.includes("MOVE 3 -> 15") && !fake.stored.some((x) => x.startsWith("MOVE 4")), "Kundenmail aus Spam geholt, Lotto-Spam bleibt");
[st, j] = await call("/api/run", { pin: "123456" });
ok(j.ok && j.checked === 1 && j.answered === 1, "Lauf 2: gerettete Mail beantwortet " + JSON.stringify(j));
const sentBodies = () => fake.sent.filter((s) => !s.startsWith("RCPT")).map((m) => Buffer.from(m.split("\n\n").slice(1).join("").replace(/\s/g, ""), "base64").toString());
ok(sentBodies().some((b) => b.includes("6.200 €") && !b.includes("5.900")), "Prüf-Durchgang hat falschen Preis korrigiert");
// Gesprächsverlauf: Anna antwortet im selben Thread
fake.mails()[16] = H("Anna Becker <anna@web.de>", "Re: Gedankentanz", "Super, ich nehme es!\n\nAm 29.12.2099 schrieb Atelier:\n> Der Preis beträgt 6.400 €.", "X-Thread: 500\r\n");
fake.mails()[17] = H("Anna Becker <anna@web.de>", "Re: Gedankentanz", "Danke, dann warte ich.\n\nAm 29.12.2099 schrieb Atelier:\n> alter Text", "X-Thread: 500\r\n");
fake.mails()[18] = H("Max Klein <max@klein.de>", "Rabatt?", "Guten Tag, ich interessiere mich für Gedankentanz – geht beim Preis noch was? Rabatt? Gruß Max Klein");
[st, j] = await call("/api/run", { pin: "123456" });
ok(j.ok && j.checked === 3, "Lauf 3 " + JSON.stringify(j));
const fu = aiCalls.filter((c) => !c.check && /nehme es/.test(c.u))[0];
ok(fu && /BISHERIGES GESPRÄCH/.test(fu.u) && /6\.400/.test(fu.u) && !/alter Text/.test(fu.u), "Folgemail bekommt Gesprächsverlauf, ohne Zitat");
ok(fake.stored.some((s) => /^UID STORE 17 \+X-GM-LABELS \(KI-beantwortet\)/.test(s)) && fake.stored.includes("UID STORE 17 +FLAGS (\\Seen)"), "reiner Dank: erledigt ohne Antwort");
ok(fake.stored.some((s) => s === "UID STORE 18 +X-GM-LABELS (KI-bitte-ansehen)"), "Rabatt-Antwort gestoppt");
[st, j] = await call("/api/run", { pin: "123456" });
ok(j.ok && j.checked === 0, "Lauf 4 nichts doppelt " + JSON.stringify(j));
const rcpts = fake.sent.filter((s) => s.startsWith("RCPT"));
ok(rcpts.length === 4 && ["anna@web.de", "tom@gmx.de", "markus@web.de", "anna@web.de"].every((a, i) => rcpts[i].includes(a)), "genau 4 Antworten: " + rcpts.join(" | "));
const m0 = fake.sent.filter((s) => !s.startsWith("RCPT"))[0]; const body = sentBodies()[0];
ok(/Subject: Re: Gedankentanz/.test(m0) && /Auto-Submitted: auto-replied/.test(m0) && /In-Reply-To:/.test(m0), "Antwort-Kopfzeilen");
ok(body.includes("6.400 €") && body.includes("Atelier Piotr Trochowski") && body.includes("KI") && (body.match(/Mit freundlichen Grüßen/g) || []).length === 1, "Signatur genau einmal");
console.log("---\n" + sentBodies()[3] + "\n---");
ok(!fake.stored.some((s) => s.startsWith("UID STORE 14")) && !fake.stored.some((s) => s.startsWith("UID STORE 12")), "Privat und Newsletter unberührt");
[st, j] = await call("/api/overview", { pin: "123456" });
console.log(j.log.map((l) => `${l.uid || ""} ${l.action} [${l.ki || ""}] ${l.check || ""}: ${(l.detail || "").slice(0, 70).replace(/\n/g, " ")}`).join("\n"));
[st, j] = await call("/api/test", { pin: "123456", subject: "Frage", text: "Was kostet Gedankentanz? Ich möchte es kaufen." });
ok(j.aktion === "antworten" && j.ki.startsWith("kunde") && j.check === "Prüfung bestanden", "Probelauf mit Mail-KI und Prüfung " + JSON.stringify({ a: j.aktion, ki: j.ki, c: j.check }));
[st, j] = await call("/api/toggle", { pin: "123456", enabled: false });
ok(j.enabled === false, "Pause");
const r = await W.scheduled({}, env, { waitUntil: (p) => p });
[st, j] = await call("/api/disconnect", { pin: "123456" });
ok(j.ok && !kv.get("config"), "Trennen löscht Zugangsdaten");
console.log(fails ? fails + " FAILED" : "ALL OK");
