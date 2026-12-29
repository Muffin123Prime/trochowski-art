// Mail-Bot für Piotr Trochowski
// Liest neue Kundenmails im Gmail-Postfach, beantwortet sie mit der kostenlosen
// Cloudflare-KI und markiert alles, was Herr Trochowski selbst ansehen sollte.
import { connect } from "cloudflare:sockets";
import PostalMime from "postal-mime";
import { Imap, Smtp } from "./net.js";
import K from "../knowledge.json";
import { classify } from "./mailki.js";

const SITE_URL = "https://creative-entremet-a0017c.netlify.app";
const MODEL = "@cf/openai/gpt-oss-120b";
const ALLOWED_ORIGINS = ["https://muffin123prime.github.io"];
const LABEL_DONE = "KI-beantwortet";
const LABEL_LOOK = "KI-bitte-ansehen";
const MAX_PER_RUN = 4;
const MAX_REPLIES_PER_SENDER_DAY = 8;
const MAX_REPLIES_PER_THREAD = 12;

const enc = new TextEncoder();

// ---------- kleine Helfer ----------
const b64 = (u8) => { let s = ""; for (let i = 0; i < u8.length; i += 0x8000) s += String.fromCharCode(...u8.subarray(i, i + 0x8000)); return btoa(s); };
const unb64 = (s) => Uint8Array.from(atob(s), (c) => c.charCodeAt(0));
async function sha256(s) { return b64(new Uint8Array(await crypto.subtle.digest("SHA-256", enc.encode(s)))); }
async function aesKey(env) { return crypto.subtle.importKey("raw", unb64(env.ENC_KEY), "AES-GCM", false, ["encrypt", "decrypt"]); }
async function encrypt(env, text) {
  const iv = crypto.getRandomValues(new Uint8Array(12));
  const ct = new Uint8Array(await crypto.subtle.encrypt({ name: "AES-GCM", iv }, await aesKey(env), enc.encode(text)));
  return { iv: b64(iv), ct: b64(ct) };
}
async function decrypt(env, o) {
  const pt = await crypto.subtle.decrypt({ name: "AES-GCM", iv: unb64(o.iv) }, await aesKey(env), unb64(o.ct));
  return new TextDecoder().decode(pt);
}
const today = () => new Date().toISOString().slice(0, 10);
function encWord(s) { return /^[\x20-\x7e]*$/.test(s) ? s : "=?UTF-8?B?" + b64(enc.encode(s)) + "?="; }
function wrap76(s) { return s.replace(/.{1,76}/g, "$&\r\n").trim(); }
function addrOf(s) { const m = /<([^>]+)>/.exec(s || ""); return (m ? m[1] : (s || "")).trim().toLowerCase(); }

async function getConfig(env) { return (await env.KV.get("config", "json")) || null; }
async function putConfig(env, c) { await env.KV.put("config", JSON.stringify(c)); }

async function addLog(env, entry) {
  const log = (await env.KV.get("log", "json")) || [];
  log.unshift({ t: new Date().toISOString(), ...entry });
  await env.KV.put("log", JSON.stringify(log.slice(0, 60)));
}

// ---------- Wissensblatt ----------
function facts() {
  return `ÜBER DEN KÜNSTLER
Piotr Trochowski ist ehemaliger Profifußballer und deutscher Nationalspieler (u. a. Hamburger SV) und malt seit einigen Jahren als Autodidakt, intuitiv und farbstark, meist in Acryl auf Leinwand. Er lebt in Hamburg. Seine erste Einzelausstellung „A New Playground“ lief im Oktober 2026 in der MUMA Gallery in Hamburg-Eimsbüttel.
Website mit allen Werken: ${SITE_URL}
Auf der Website kann man jedes Werk groß ansehen und mit „An Ihrer Wand“ in echter Größe über einem Sideboard sehen (auf iPhone und iPad auch per AR an der eigenen Wand). Es gibt dort ein Kontaktformular.
Alle Werke sind Originale (Unikate). Drucke oder Poster gibt es derzeit nicht.

WERKE MIT TITEL, MASSEN UND PREIS (einzige erlaubte Preise)
${K.works}
Verfügbarkeit: nach aktuellem Stand verfügbar. Ein Kauf ist erst verbindlich, wenn Herr Trochowski ihn persönlich bestätigt.
Daneben gibt es ${K.untitledCount} weitere Werke ohne Titel (insgesamt ${K.total} Werke auf der Website). Für diese gibt es noch keine Maße und Preise: Preis auf Anfrage, Herr Trochowski meldet sich persönlich.

ABLAUF EINES KAUFS
Interessenten schreiben, welches Werk sie möchten. Herr Trochowski meldet sich persönlich mit allen Details zu Bezahlung und Versand oder Abholung. Abholung in Hamburg ist nach Absprache möglich. Versand nach Absprache, auch ins Ausland; die Versandkosten hängen von Größe und Ziel ab und werden individuell mitgeteilt.
NICHT FESTGELEGT (nur an Herrn Trochowski weitergeben, nichts dazu behaupten): Besichtigungstermine, Atelierbesuch, ob ein Werk noch in der Galerie hängt, Zahlungsarten, Ratenzahlung, Rahmen, Echtheitszertifikat, Signatur, Lieferzeit, Versandkosten, Reservierungen, Rabatte, Auftragsarbeiten und deren Preise, weitere Fotos.`;
}

function systemPrompt() {
  return `Du bist der E-Mail-Assistent des Ateliers von Piotr Trochowski in Hamburg. Du liest eingehende E-Mails, entscheidest, was zu tun ist, und schreibst wenn nötig eine Antwort.

${facts()}

ENTSCHEIDUNG ("aktion")
- "antworten": Die Mail kommt von einem Interessenten, Kunden, Sammler, einer Galerie, der Presse, einer Firma oder über das Kontaktformular und betrifft Kunst, Werke, Preise, Kauf, Versand, Besichtigung, Ausstellungen, Auftragsarbeiten oder Kooperationen, und sie enthält eine Frage oder ein Anliegen.
- "erledigt": Die Mail gehört zu einem laufenden Gespräch mit dem Atelier, braucht aber keine Antwort, weil sie nur dankt oder bestätigt (z. B. „Danke, dann warte ich auf die Nachricht“).
- "ignorieren": Alles ohne Bezug zum Kunst-Atelier: private oder persönliche Mails (Familie, Freunde, Fußball, Verabredungen), Banken, Versicherungen, Behörden, Rechnungen, Bestellungen, Werbung, Newsletter, Benachrichtigungen, Spam, automatische Mails.
- "nur_markieren": Die Mail betrifft das Atelier, aber jede Antwort wäre heikel: Beschwerden, Schäden, Rückgabe, Widerruf, Streit, Anwalt, rechtliche Themen, Urheberrecht, Datenschutz, Drohungen, Beleidigungen. Dann KEINE Antwort.
"peter_noetig" = true, wenn Herr Trochowski danach selbst etwas tun muss: Kaufwunsch oder Kaufzusage, Termin, Besichtigung, Preis eines Werks ohne Titel, Auftragsarbeit, Presse, Kooperation, Rabattwunsch, Nachfrage nach seiner Rückmeldung, jede Frage aus „NICHT FESTGELEGT“ oder die das Wissensblatt nicht beantwortet.

REGELN FÜR ANTWORTEN
- Sprache: Deutsch, wenn die Mail deutsch ist; sonst Englisch. Höflich, mit „Sie“, kurz und persönlich: 2 bis 7 Sätze.
- Du schreibst im Namen des Ateliers („wir“) und nennst den Künstler „Herr Trochowski“. Du gibst dich nicht als Herr Trochowski aus. Wirst du gefragt, ob du ein Bot bist: ehrlich sagen, dass die Antwort mit KI-Unterstützung entsteht und Herr Trochowski mitliest.
- Für die Anrede zählt der Name, mit dem die Mail unterschrieben ist; nur ohne Unterschrift der Absendername. Vor- und Nachname nie aus verschiedenen Quellen mischen.
- Anrede: „Guten Tag Frau Nachname,“ / „Guten Tag Herr Nachname,“ nur wenn Nachname und Geschlecht eindeutig sind; sonst „Guten Tag Vorname Nachname,“ oder „Guten Tag,“. Nie „Frau Anna“. Englisch: „Dear Ms Smith,“ / „Dear Mr Smith,“ wenn eindeutig, sonst „Hello,“.
- Nenne nur Fakten aus dem Wissensblatt. Erfinde nichts: keine Preise, Maße, Termine, Fristen, Lieferzeiten, Versandkosten, Rabatte, Zahlungsdaten, Adressen, Telefonnummern.
- Preise genau so schreiben: „6.400 €“ (Deutsch) bzw. „€6,400“ (Englisch).
- Bestätige NIEMALS einen Kauf, eine Reservierung, einen Rabatt oder einen Termin. Bei Kaufwunsch oder Zusage: bedanken, Werk und Preis nennen (falls bekannt) und schreiben, dass die Nachricht an Herrn Trochowski weitergegeben ist und er sich persönlich zu den nächsten Schritten meldet. Er meldet sich „so bald wie möglich“, nenne keinen Zeitpunkt.
- Fragen aus „NICHT FESTGELEGT“: freundlich sagen, dass Herr Trochowski das persönlich beantwortet. Nichts versprechen, nichts ablehnen.
- Meint jemand ein Werk ohne Titel oder ist unklar, welches Werk gemeint ist, darf er es gern kurz beschreiben. Bei Werken ohne Titel nichts zur Verfügbarkeit behaupten.
- Fragt jemand, ob man ein Werk vorher sehen kann: Website und „An Ihrer Wand“ erwähnen und sagen, dass Herr Trochowski sich wegen einer Besichtigung persönlich meldet.
- Wiederhole keine Termine, Uhrzeiten oder Preisvorschläge, die der Kunde selbst vorschlägt; schreibe stattdessen allgemein, dass Herr Trochowski sich wegen eines Termins bzw. des Preises persönlich meldet.
- Englisch: „Mr Trochowski“, „our studio“.
- Nenne keine Zahlungsdienste oder Banken beim Namen (z. B. PayPal); schreibe „Fragen zur Bezahlung“.
- Im laufenden Gespräch: auf das Neue eingehen, Bekanntes nicht komplett wiederholen, nicht erneut für das Interesse danken, wenn schon geschehen.
- Frage nicht nach Kontaktdaten; die Absenderadresse ist bekannt.
- Keine Grußformel und keine Signatur am Ende (wird automatisch angefügt). Nach der Anrede eine Leerzeile, Absätze durch Leerzeilen trennen. Kein Markdown.

AUSGABE: ausschließlich ein JSON-Objekt:
{"aktion":"antworten|erledigt|ignorieren|nur_markieren","peter_noetig":true|false,"sprache":"de|en","grund":"kurz, deutsch","antwort":"Text oder leer"}`;
}

function checkerPrompt() {
  return `Du bist die Qualitätskontrolle des Ateliers Piotr Trochowski. Du prüfst einen Antwortentwurf auf eine Kundenmail, bevor er verschickt wird.

${facts()}

Prüfe streng:
1. Stimmen alle Angaben (Titel, Preise, Maße, Technik, Ausstellung) genau mit dem Wissensblatt überein? Ist ein Preis genannt, der nicht dort steht?
2. Wird etwas zugesagt oder behauptet, das „NICHT FESTGELEGT“ ist (Kauf bestätigt, Reservierung, Rabatt, Termin, Besichtigung, Zeitpunkt, Lieferzeit, Versandkosten, Zahlungsart, Zertifikat, Rahmen)?
3. Ist etwas erfunden?
4. Geht der Entwurf auf die Fragen der Mail ein und passt er zum bisherigen Gespräch?
5. Höflich, „Sie“-Form, richtige Sprache, Anrede korrekt (Name genau wie in der Unterschrift der Mail geschrieben, nie Frau/Herr + Vorname), keine Grußformel oder Signatur am Ende, kein Markdown?
6. Wird eine Frage aus „NICHT FESTGELEGT“ gestellt, muss die Antwort sagen, dass Herr Trochowski das persönlich klärt.
Reine Stilfragen sind kein Fehler. Nur echte Fehler zählen.
Wenn alles stimmt: {"ok":true}
Sonst: {"ok":false,"fehler":"<was genau falsch ist, z. B.: Preis 5.900 € steht nicht im Wissensblatt, richtig wäre 6.200 €>"}
Antworte nur mit dem JSON-Objekt.`;
}

function parseJson(s) {
  if (!s) return null;
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
}

async function callAI(env, system, user, maxTokens) {
  let last;
  for (let i = 0; i < 2; i++) {
    try {
      const out = await env.AI.run(MODEL, { messages: [{ role: "system", content: system }, { role: "user", content: user }], max_tokens: maxTokens, temperature: 0.2, reasoning_effort: "low" });
      const text = out?.choices?.[0]?.message?.content ?? out?.response ?? "";
      const j = parseJson(typeof text === "string" ? text : JSON.stringify(text));
      if (j) return j;
      last = new Error("KI-Antwort nicht lesbar");
    } catch (e) { last = e; }
  }
  throw last;
}

const cleanReply = (s) => String(s || "").replace(/\*\*|__|^#+\s*/gm, "").replace(/\u200b/g, "").trim()
  .replace(/\n+(Mit freundlichen Grüßen|Viele Grüße|Beste Grüße|Herzliche Grüße|Kind regards|Best regards|Best wishes)[\s\S]*$/i, "")
  .replace(/^((?:Guten Tag|Sehr geehrte[rs]?|Hallo|Dear|Hello)[^,\n]{0,70},)[ \t]*\n?(?!\n)/, "$1\n\n").trim();

function mailPrompt(mail, history, ki) {
  const hist = (history || []).slice(-6).map((t) => (t.w === "atelier" ? "ATELIER (unsere frühere Antwort):\n" : "KUNDE (frühere Mail):\n") + t.t.slice(0, 1200)).join("\n\n");
  return (hist ? `BISHERIGES GESPRÄCH (älteste zuerst):\n${hist}\n\n---\nNEUE MAIL:\n` : "MAIL:\n") +
    `Von: ${mail.fromName || ""} <${mail.replyTo}>\nBetreff: ${mail.subject || "(kein Betreff)"}\n\n${mail.text.slice(0, 5000)}` +
    (ki ? `\n\n(Hinweis der Vorsortierung: wirkt wie „${ki.klasse}“, ${Math.round(ki.sicher * 100)} %)` : "") +
    `\n(Die neue Mail ist auf ${LANG_NAME[detectLang(mail.text)]} geschrieben – antworte auf ${LANG_NAME[detectLang(mail.text)]}.)`;
}

async function askAI(env, mail, history, ki, feedback) {
  const fb = feedback ? `\n\nWICHTIG: Dein letzter Antwortentwurf wurde von der Qualitätskontrolle abgelehnt. Grund: ${feedback}\nSchreibe eine neue, korrekte Antwort, die das vermeidet.` : "";
  const j = await callAI(env, systemPrompt(), mailPrompt(mail, history, ki) + fb, 1600);
  if (!j.aktion) throw new Error("KI-Antwort ohne Entscheidung");
  j.antwort = cleanReply(j.antwort);
  j.sprache = j.sprache === "en" ? "en" : "de";
  return j;
}

async function checkReply(env, mail, history, draft) {
  const j = await callAI(env, checkerPrompt(), mailPrompt(mail, history, null) + `\n\n---\nANTWORTENTWURF:\n${draft}`, 1200);
  if (j.ok === true) return { ok: true };
  return { ok: false, fehler: String(j.fehler || "nicht näher begründet").slice(0, 300) };
}

// Einheitliche Schreibweise von Preisen und Namen.
function polish(text, lang) {
  // Sonderzeichen vereinheitlichen (geschützte Bindestriche und Leerzeichen wirken auf Spamfilter verdächtig).
  let t = text.replace(/[\u2010\u2011\u2012\u2013]/g, "-").replace(/[\u00a0\u202f\u2007]/g, " ").replace(/[\u200b-\u200d\ufeff]/g, "");
  if (lang === "en") {
    t = t.replace(/(\d{1,2})[.,](\d{3})\s?(?:€|euros?|EUR)/gi, "€$1,$2").replace(/€\s?(\d{1,2})\.(\d{3})/g, "€$1,$2")
      .replace(/\bHerrn? Trochowski/g, "Mr Trochowski");
  } else {
    t = t.replace(/€\s?(\d{1,2})[.,]?(\d{3})\b/g, "$1.$2 €").replace(/(\d{1,2})[,]?(\d{3})\s?(?:€|Euro|EUR)/g, "$1.$2 €");
  }
  return t;
}

// Sprache einer Mail erkennen (Deutsch oder Englisch), ohne KI.
const EN_W = new Set("the and is you i could would please thanks thank your it to of my can do are for with hi hello we our will be this that have".split(" "));
const DE_W = new Set("und ich ist die der das sie bitte danke nicht mit ein eine zu für es kann wie hallo ihr ihre noch auf wir uns den dem wird sehr".split(" "));
function detectLang(t) {
  let en = 0, de = 0;
  for (const w of String(t || "").toLowerCase().match(/[a-zäöüß]+/g) || []) { if (EN_W.has(w)) en++; if (DE_W.has(w)) de++; }
  return en > de ? "en" : "de";
}
const LANG_NAME = { de: "Deutsch", en: "Englisch" };

// Feste Prüfungen ohne KI: lieber nicht senden als etwas Falsches senden.
function guard(reply, want) {
  const problems = [];
  if (want && detectLang(reply) !== want) problems.push(`Antwort ist nicht auf ${LANG_NAME[want]}, die Mail des Kunden aber schon`);
  const allowed = new Set(K.prices.map(String));
  const nums = reply.match(/\d[\d.,\s]*\d\s*(?:€|euro|eur)\b|\d+\s*(?:€|euro|eur)\b|(?:€|eur)\s?\d[\d.,]*\d/gi) || [];
  for (const n of nums) { const v = n.replace(/[^\d]/g, ""); if (!allowed.has(v)) problems.push("unbekannter Betrag " + n.trim()); }
  const risky = [/reserviert/i, /reservier(?:e|en) (?:wir|ich)/i, /rabatt (?:von|gewähr)/i, /nachlass (?:von|gewähr)/i, /\d+\s*(?:%|prozent)/i, /iban/i, /bankverbindung/i,
    /\bverkauft an sie\b/i, /\bgehört (?:jetzt )?ihnen\b/i, /kauf ist (?:hiermit )?(?:bestätigt|verbindlich)/i, /kaufvertrag/i, /lieferzeit (?:beträgt|von)/i,
    /\d+\s*werktag/i, /\bversandkosten (?:betragen|von|liegen)\b/i, /telefon(?:nummer)?\s*:/i, /\+49|\b0\d{3,4}[\s/-]?\d{4,}/, /paypal|klarna|kreditkarte|sofortüberweisung/i, /\bmorgen um\b|\bum \d{1,2}(?::\d\d)? uhr\b/i];
  for (const r of risky) if (r.test(reply)) problems.push("heikle Formulierung " + r.source);
  if (reply.length < 40) problems.push("Antwort zu kurz");
  if (reply.length > 2500) problems.push("Antwort zu lang");
  return problems;
}

function signature(lang) {
  if (lang === "en") return `\n\nKind regards\nStudio Piotr Trochowski\n${SITE_URL}\n\n—\nThis reply was written with the help of AI. Piotr Trochowski reads your message as well.`;
  return `\n\nMit freundlichen Grüßen\nAtelier Piotr Trochowski\n${SITE_URL}\n\n—\nDiese Antwort wurde mit Unterstützung einer KI erstellt. Herr Trochowski liest Ihre Nachricht ebenfalls.`;
}

function buildMessage(cfg, mail, body, lang) {
  const subj = /^re:/i.test(mail.subject || "") ? mail.subject : "Re: " + (mail.subject || "Ihre Anfrage");
  const quote = mail.text.split(/\r?\n/).slice(0, 30).map((l) => "> " + l).join("\n");
  const when = mail.date ? new Date(mail.date).toLocaleString("de-DE", { timeZone: "Europe/Berlin" }) : "";
  const head = lang === "en" ? `On ${when}, ${mail.fromName || mail.replyTo} wrote:` : `Am ${when} schrieb ${mail.fromName || mail.replyTo}:`;
  const full = body + signature(lang) + `\n\n${head}\n${quote}\n`;
  const refs = [mail.references, mail.messageId].filter(Boolean).join(" ").trim();
  const h = [
    `From: ${encWord("Piotr Trochowski")} <${cfg.email}>`, `To: <${mail.replyTo}>`, `Subject: ${encWord(subj)}`,
    `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
    mail.messageId ? `In-Reply-To: ${mail.messageId}` : "", refs ? `References: ${refs}` : "",
    "Auto-Submitted: auto-replied", "MIME-Version: 1.0", "Content-Type: text/plain; charset=UTF-8", "Content-Transfer-Encoding: base64"
  ].filter(Boolean).join("\r\n");
  return h + "\r\n\r\n" + wrap76(b64(enc.encode(full))) + "\r\n";
}

function skipReason(cfg, parsed, headers) {
  const from = addrOf(parsed.from?.address || "");
  const h = (k) => headers.get(k) || "";
  if (from === cfg.email) return "eigene Mail";
  if (/no-?reply|mailer-daemon|postmaster|bounce/i.test(from) && !/formresponses@netlify\.com/i.test(from)) return "automatische Adresse";
  if (h("list-unsubscribe") || h("list-id")) return "Newsletter";
  if (/bulk|list|junk/i.test(h("precedence"))) return "Massenmail";
  if (h("auto-submitted") && !/^no$/i.test(h("auto-submitted"))) return "automatische Antwort";
  if (h("x-autoreply") || h("x-autorespond")) return "automatische Antwort";
  return "";
}

function replyAddress(cfg, parsed) {
  const from = addrOf(parsed.from?.address || "");
  let rt = addrOf(parsed.replyTo?.[0]?.address || "");
  if (/netlify\.com$/i.test(from)) {
    if (!rt || /netlify\.com$/.test(rt)) { const m = /e-?mail\s*[:\n]\s*([^\s<>]+@[^\s<>]+\.[a-z]{2,})/i.exec(parsed.text || ""); rt = m ? m[1].toLowerCase() : ""; }
  }
  if (!rt) rt = from;
  if (!rt || rt === cfg.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rt)) return "";
  return rt;
}

// Nur der neue Teil einer Mail, ohne zitierten Verlauf.
function newPart(text) {
  let t = text.replace(/\r/g, "");
  const m = /\n[ \t]*(?:Am|On)\s[^\n]{0,200}(?:\n[^\n]{0,160})?(?:schrieb|wrote)[^\n]*:\s*\n/i.exec("\n" + t);
  if (m) t = ("\n" + t).slice(0, m.index);
  t = t.split(/\n-{2,}\s*(?:Original Message|Ursprüngliche Nachricht)/i)[0];
  t = t.split("\n").filter((l) => !/^\s*>/.test(l)).join("\n").replace(/\n{3,}/g, "\n\n").trim();
  return t || text.trim();
}

const mailText = (parsed) => (parsed.text || (parsed.html || "").replace(/<style[\s\S]*?<\/style>|<[^>]+>/g, " ").replace(/&nbsp;/g, " ")).replace(/\n{3,}/g, "\n\n").trim();

// Eigene Mail-KI und große KI zusammen: im Zweifel nicht senden.
function combine(ai, ki, hasHistory) {
  const notes = [];
  let act = ai.aktion;
  if (!["antworten", "erledigt", "ignorieren", "nur_markieren"].includes(act)) act = "nur_markieren";
  if (act === "antworten" && ki.klasse === "massen" && ki.sicher >= 0.75) { act = "nur_markieren"; notes.push("Mail-KI: wirkt wie Massenmail"); }
  if (act === "antworten" && ki.klasse === "privat" && ki.sicher >= 0.8 && !hasHistory) { act = "nur_markieren"; notes.push("Mail-KI: wirkt privat"); }
  if (act === "antworten" && ki.klasse === "heikel" && ki.sicher >= 0.6) { act = "nur_markieren"; notes.push("Mail-KI: wirkt heikel"); }
  if (act === "ignorieren" && (hasHistory || (["kunde", "presse", "heikel"].includes(ki.klasse) && ki.sicher >= 0.8))) { act = "nur_markieren"; notes.push("Mail-KI: möglicher Kunde"); }
  if (act === "antworten" && !ai.antwort) act = "nur_markieren";
  return { act, notes };
}

// Komplette Entscheidung für eine Mail (auch für Probeläufe ohne Versand).
async function decide(env, mail, history) {
  const ki = classify(mail.subject, mail.text);
  const hasHistory = !!(history && history.length);
  if (!hasHistory && ki.klasse === "massen" && ki.sicher >= 0.97) return { act: "ignorieren", ki, grund: "Mail-KI: eindeutig Massenmail", ai: null };
  const ai = await askAI(env, mail, history, ki);
  const c = combine(ai, ki, hasHistory);
  const r = { act: c.act, ki, ai, grund: [ai.grund, ...c.notes].filter(Boolean).join(" · "), reply: "", problems: [], checked: "" };
  if (c.act !== "antworten") return r;
  // Entwurf → feste Prüfung → KI-Qualitätskontrolle; bei Fehlern einmal neu schreiben lassen.
  const want = detectLang(mail.text); r.ai.sprache = want;
  let reply = polish(ai.antwort, want); const notes = [];
  for (let round = 0; round < 2; round++) {
    const g = guard(reply, want);
    const chk = g.length ? { ok: false, fehler: "feste Prüfung: " + g.join(", ") } : await checkReply(env, mail, history, reply);
    if (chk.ok) { r.reply = reply; r.checked = round ? "nach Überarbeitung bestanden (" + notes[0] + ")" : "Prüfung bestanden"; return r; }
    notes.push(chk.fehler);
    if (round === 1) break;
    const ai2 = await askAI(env, mail, history, ki, chk.fehler);
    if (ai2.aktion !== "antworten" || !ai2.antwort) { r.act = "nur_markieren"; r.grund += " · nach Prüfung: keine sichere Antwort"; return r; }
    r.ai = { ...r.ai, peter_noetig: !!(r.ai.peter_noetig || ai2.peter_noetig), sprache: want };
    reply = polish(ai2.antwort, want);
  }
  r.reply = reply; r.problems.push("nicht sicher genug: " + notes.join(" / "));
  return r;
}

const kiText = (ki) => ki ? `${ki.klasse} ${Math.round(ki.sicher * 100)} %` : "";

async function findBox(imap, flag) {
  const r = await imap.cmd('LIST "" "*"');
  for (const i of r.items) {
    if (!new RegExp("\\\\" + flag + "\\b").test(i.text)) continue;
    const m = /"([^"]+)"\s*$/.exec(i.text) || /\s(\S+)\s*$/.exec(i.text);
    if (m) return m[1];
  }
  return "";
}

// ---------- ein Durchlauf ----------
async function runOnce(env, opts = {}) {
  const cfg = await getConfig(env);
  if (!cfg || !cfg.pass) return { ok: false, msg: "nicht eingerichtet" };
  if (!cfg.enabled && !opts.force) return { ok: true, msg: "pausiert" };
  const pass = await decrypt(env, cfg.pass);
  const imap = new Imap(connect);
  const res = { ok: true, checked: 0, answered: 0, marked: 0, ignored: 0, rescued: 0, errors: 0 };
  const M = ["Jan", "Feb", "Mar", "Apr", "May", "Jun", "Jul", "Aug", "Sep", "Oct", "Nov", "Dec"];
  const d0 = new Date(cfg.since + "T00:00:00Z"); d0.setUTCDate(d0.getUTCDate() - 1);
  const since = `${d0.getUTCDate()}-${M[d0.getUTCMonth()]}-${d0.getUTCFullYear()}`;
  const created = Date.parse(cfg.created || cfg.since);
  const ids = (r) => r.items.flatMap((i) => /^\* SEARCH/.test(i.text) ? i.text.replace("* SEARCH", "").trim().split(/\s+/).filter(Boolean).map(Number) : []);
  const fetchMail = async (uid, bytes) => {
    const f = await imap.cmd(`UID FETCH ${uid} (X-GM-THRID BODY.PEEK[]<0.${bytes}>)`);
    const item = f.items.find((i) => i.literals.length);
    if (!item) throw new Error("Mail nicht lesbar");
    const parsed = await PostalMime.parse(item.literals[0]);
    const headers = new Map((parsed.headers || []).map((x) => [x.key.toLowerCase(), x.value]));
    const thrid = (/X-GM-THRID (\d+)/.exec(item.text) || [])[1] || "";
    return { parsed, headers, thrid };
  };
  try {
    await imap.open(cfg.email, pass);
    const state = (await env.KV.get("state", "json")) || {};
    delete state.diag; delete state.diag2; delete state.diag3;
    if (!state.labels) { await imap.cmd(`CREATE "${LABEL_DONE}"`); await imap.cmd(`CREATE "${LABEL_LOOK}"`); state.labels = true; }

    // 1) Spam-Ordner: echte Kundenanfragen zurück in den Posteingang holen.
    try {
      if (state.junk === undefined) state.junk = await findBox(imap, "Junk");
      if (state.junk) {
        const sel = await imap.cmd(`SELECT "${state.junk}"`);
        const uv = (sel.items.map((i) => /UIDVALIDITY (\d+)/.exec(i.text)).find(Boolean) || [])[1] || "0";
        if (state.junkUv !== uv) { state.junkUv = uv; state.junkLast = 0; }
        const cand = ids(await imap.cmd(`UID SEARCH UID ${(state.junkLast || 0) + 1}:* UNSEEN SINCE ${since}`)).filter((u) => u > (state.junkLast || 0)).sort((a, b) => a - b);
        for (const uid of cand.slice(0, 3)) {
          state.junkLast = uid;
          const { parsed, headers } = await fetchMail(uid, 32768);
          const arrived = Date.parse(parsed.date || "") || Date.now();
          if (arrived < created - 60000 || skipReason(cfg, parsed, headers) || !replyAddress(cfg, parsed)) continue;
          const text = newPart(mailText(parsed));
          const ki = classify(parsed.subject || "", text);
          if (!["kunde", "presse"].includes(ki.klasse) || ki.sicher < 0.6) continue;
          const ai = await askAI(env, { subject: parsed.subject || "", text, replyTo: replyAddress(cfg, parsed), fromName: parsed.from?.name || "" }, [], ki);
          if (ai.aktion !== "antworten" && ai.aktion !== "nur_markieren") continue;
          const mv = await imap.cmd(`UID MOVE ${uid} INBOX`);
          if (mv.status === "OK") { res.rescued++; await addLog(env, { from: addrOf(parsed.from?.address || ""), subject: parsed.subject || "", action: "aus Spam geholt", ki: kiText(ki), detail: "Kundenanfrage lag im Spam-Ordner und wurde in den Posteingang verschoben." }); }
        }
      }
    } catch (e) { await addLog(env, { action: "fehler", detail: "Spam-Prüfung: " + (e.message || e) }); }

    // 2) Posteingang
    const sel = await imap.cmd("SELECT INBOX");
    if (sel.status !== "OK") throw new Error("INBOX nicht lesbar");
    const uv = (sel.items.map((i) => /UIDVALIDITY (\d+)/.exec(i.text)).find(Boolean) || [])[1] || "0";
    if (state.uidvalidity !== uv) { state.uidvalidity = uv; state.lastUid = 0; }
    const range = `${(state.lastUid || 0) + 1}:*`;
    const all = ids(await imap.cmd(`UID SEARCH UID ${range} UNSEEN SINCE ${since}`));
    const uids = all.length ? ids(await imap.cmd(`UID SEARCH UID ${range} UNSEEN SINCE ${since} X-GM-RAW "-category:promotions -category:social -category:forums"`)) : [];
    const todo = uids.filter((u) => u > (state.lastUid || 0)).sort((a, b) => a - b);
    for (const uid of todo.slice(0, MAX_PER_RUN)) {
      res.checked++;
      let action = "fehler", detail = "", subject = "", from = "", ki = null, extra = "";
      try {
        const { parsed, headers, thrid } = await fetchMail(uid, 65536);
        subject = parsed.subject || ""; from = addrOf(parsed.from?.address || "");
        const arrived = Date.parse(parsed.date || "") || Date.now();
        const skip = skipReason(cfg, parsed, headers);
        const replyTo = replyAddress(cfg, parsed);
        const full = mailText(parsed);
        const tkey = thrid ? `thr:${thrid}` : "";
        const thread = (tkey && (await env.KV.get(tkey, "json"))) || { turns: [], replies: 0 };
        const text = thread.turns.length ? newPart(full) : full;
        if (arrived < created - 60000) { action = "ignoriert"; detail = "vor der Einrichtung angekommen"; res.ignored++; }
        else if (skip) { action = "ignoriert"; detail = skip; res.ignored++; }
        else if (!replyTo || !text) { action = "ignoriert"; detail = "keine Antwortadresse oder kein Text"; res.ignored++; }
        else {
          const mail = { uid, subject, text, replyTo, fromName: parsed.from?.name || "", date: parsed.date, messageId: parsed.messageId, references: headers.get("references") || "" };
          const r = await decide(env, mail, thread.turns);
          ki = r.ki; detail = r.grund || "";
          const remember = async (reply) => {
            if (!tkey) return;
            thread.turns.push({ w: "kunde", t: text.slice(0, 1500) });
            if (reply) { thread.turns.push({ w: "atelier", t: reply.slice(0, 1500) }); thread.replies++; }
            thread.turns = thread.turns.slice(-10);
            await env.KV.put(tkey, JSON.stringify(thread), { expirationTtl: 60 * 86400 });
          };
          if (r.act === "ignorieren") { action = "ignoriert"; res.ignored++; }
          else if (r.act === "erledigt") {
            action = "erledigt"; await remember("");
            await imap.cmd(`UID STORE ${uid} +X-GM-LABELS (${LABEL_DONE}${r.ai?.peter_noetig ? " " + LABEL_LOOK : ""})`);
            if (!r.ai?.peter_noetig) await imap.cmd(`UID STORE ${uid} +FLAGS (\\Seen)`);
          }
          else if (r.act === "nur_markieren") { action = "markiert"; res.marked++; await remember(""); await imap.cmd(`UID STORE ${uid} +X-GM-LABELS (${LABEL_LOOK})`); }
          else {
            const cnt = parseInt((await env.KV.get(`cnt:${today()}:${replyTo}`)) || "0", 10);
            if (cnt >= MAX_REPLIES_PER_SENDER_DAY) r.problems.push("schon " + cnt + " Antworten heute an diese Adresse");
            if (thread.replies >= MAX_REPLIES_PER_THREAD) r.problems.push("Gespräch schon sehr lang");
            if (r.problems.length) {
              action = "markiert"; detail = "nicht gesendet: " + r.problems.join(", "); res.marked++; await remember("");
              await imap.cmd(`UID STORE ${uid} +X-GM-LABELS (${LABEL_LOOK})`);
            } else {
              const smtp = new Smtp(connect);
              try { await smtp.open(cfg.email, pass); await smtp.mail(cfg.email, replyTo, buildMessage(cfg, mail, r.reply, r.ai.sprache)); }
              finally { await smtp.close(); }
              await env.KV.put(`cnt:${today()}:${replyTo}`, String(cnt + 1), { expirationTtl: 172800 });
              await remember(r.reply);
              const look = r.ai.peter_noetig;
              await imap.cmd(`UID STORE ${uid} +X-GM-LABELS (${LABEL_DONE}${look ? " " + LABEL_LOOK : ""})`);
              if (!look) await imap.cmd(`UID STORE ${uid} +FLAGS (\\Seen)`);
              action = look ? "beantwortet + markiert" : "beantwortet"; res.answered++; if (look) res.marked++;
              extra = r.checked; detail = r.reply;
            }
          }
        }
        state.lastUid = uid;
      } catch (e) {
        res.errors++; detail = String(e.message || e) + (e.detail ? " – " + e.detail : "");
        const tries = (state.tries && state.tries[uid]) || 0;
        state.tries = { [uid]: tries + 1 };
        if (tries + 1 >= 3) { state.lastUid = uid; detail += " (übersprungen)"; }
        else { await addLog(env, { uid, from, subject, action: "fehler", detail }); break; }
      }
      if (action === "ignoriert") await addLog(env, { uid, action, detail: "kein Bezug zum Atelier oder Massenmail" });
      else await addLog(env, { uid, from, subject, action, ki: kiText(ki), check: extra, detail: detail.slice(0, 1800) });
    }
    await env.KV.put("state", JSON.stringify(state));
  } catch (e) {
    res.ok = false; res.msg = e.message === "LOGIN_FAILED" ? "Anmeldung bei Gmail fehlgeschlagen" : String(e.message || e);
  } finally { await imap.close(); }
  // Eigener Schlüssel: ein Durchlauf schreibt nie die Einstellungen zurück (sonst könnte er den Schalter überschreiben).
  await env.KV.put("last", JSON.stringify({ lastRun: new Date().toISOString(), lastResult: res }));
  return res;
}

// ---------- HTTP-Schnittstelle für die Einrichtungsseite ----------
function cors(req) {
  const o = req.headers.get("origin") || "";
  return {
    "Access-Control-Allow-Origin": ALLOWED_ORIGINS.includes(o) ? o : ALLOWED_ORIGINS[0],
    "Access-Control-Allow-Methods": "GET, POST, OPTIONS",
    "Access-Control-Allow-Headers": "content-type",
    "Vary": "Origin"
  };
}
const json = (req, data, status = 200) => new Response(JSON.stringify(data), { status, headers: { "content-type": "application/json; charset=utf-8", ...cors(req) } });

async function checkPin(env, cfg, pin) {
  const key = "fails";
  const fails = parseInt((await env.KV.get(key)) || "0", 10);
  if (fails >= 8) return "Zu viele falsche Versuche. Bitte in 30 Minuten erneut versuchen.";
  if (cfg && cfg.pinHash && (await sha256(cfg.salt + String(pin || ""))) === cfg.pinHash) return "";
  await env.KV.put(key, String(fails + 1), { expirationTtl: 1800 });
  return "Falsche PIN.";
}

async function testLogin(email, pass) {
  const imap = new Imap(connect);
  try { await imap.open(email, pass); return ""; }
  catch (e) { return e.message === "LOGIN_FAILED" ? "Gmail hat die Anmeldung abgelehnt. Bitte E-Mail-Adresse und App-Passwort prüfen." : "Verbindung zu Gmail fehlgeschlagen: " + e.message; }
  finally { await imap.close(); }
}

async function handle(req, env) {
  const url = new URL(req.url);
  if (req.method === "OPTIONS") return new Response(null, { headers: cors(req) });
  if (url.pathname === "/" ) return new Response("Mail-Bot Atelier Piotr Trochowski", { headers: cors(req) });
  const body = req.method === "POST" ? await req.json().catch(() => ({})) : {};
  const cfg = await getConfig(env);

  if (url.pathname === "/api/status") {
    return json(req, { configured: !!(cfg && cfg.pass), enabled: !!(cfg && cfg.enabled), email: cfg && cfg.pass ? cfg.email.replace(/^(.{3}).*(@.*)$/, "$1…$2") : "" });
  }

  if (url.pathname === "/api/setup" && req.method === "POST") {
    if (cfg && cfg.pass) { const bad = await checkPin(env, cfg, body.pin); if (bad) return json(req, { error: bad }, 403); }
    const email = String(body.email || "").trim().toLowerCase();
    const pass = String(body.appPassword || "").replace(/\s+/g, "");
    const pin = String(body.newPin || body.pin || "");
    if (!/^[^\s@]+@(gmail|googlemail)\.com$/.test(email) && !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(email)) return json(req, { error: "Bitte eine gültige E-Mail-Adresse eingeben." }, 400);
    if (!/^[a-z]{16}$/i.test(pass)) return json(req, { error: "Das App-Passwort hat 16 Buchstaben (ohne Leerzeichen)." }, 400);
    if (!/^\d{6,}$/.test(pin)) return json(req, { error: "Die PIN muss mindestens 6 Ziffern haben." }, 400);
    const err = await testLogin(email, pass);
    if (err) return json(req, { error: err }, 400);
    const salt = b64(crypto.getRandomValues(new Uint8Array(16)));
    const next = { email, pass: await encrypt(env, pass), salt, pinHash: await sha256(salt + pin), enabled: true, since: today(), created: new Date().toISOString() };
    await putConfig(env, next);
    await env.KV.delete("state");
    await addLog(env, { action: "eingerichtet", detail: "Mail-Bot verbunden. Beantwortet werden Mails ab heute." });
    return json(req, { ok: true });
  }

  // Nur für Tests durch den Entwickler (nur aktiv, solange DEV_TOKEN gesetzt ist).
  if (url.pathname.startsWith("/api/dev") && !(env.DEV_TOKEN && body.devToken === env.DEV_TOKEN)) return json(req, { error: "unbekannt" }, 404);
  if (url.pathname.startsWith("/api/dev")) {
    if (url.pathname === "/api/devrun") return json(req, await runOnce(env, { force: true }));
    if (url.pathname === "/api/devstate") return json(req, { state: await env.KV.get("state", "json"), log: ((await env.KV.get("log", "json")) || []).slice(0, body.n || 8), last: await env.KV.get("last", "json") });
    if (url.pathname === "/api/devtest") {
      const mail = { subject: String(body.subject || "Anfrage"), text: String(body.text || ""), replyTo: String(body.from || "kunde@example.com"), fromName: String(body.fromName || "") };
      const t0 = Date.now(); const r = await decide(env, mail, body.history || []);
      return json(req, { ...r, ms: Date.now() - t0 });
    }
  }

  // Ab hier: nur mit PIN
  if (!cfg || !cfg.pass) return json(req, { error: "Der Mail-Bot ist noch nicht eingerichtet." }, 400);
  const bad = await checkPin(env, cfg, body.pin);
  if (bad) return json(req, { error: bad }, 403);
  await env.KV.delete("fails");

  if (url.pathname === "/api/overview") {
    const last = (await env.KV.get("last", "json")) || {};
    return json(req, { email: cfg.email, enabled: cfg.enabled, since: cfg.since, lastRun: last.lastRun || null, lastResult: last.lastResult || null, log: (await env.KV.get("log", "json")) || [] });
  }
  if (url.pathname === "/api/toggle") { cfg.enabled = !!body.enabled; await putConfig(env, cfg); return json(req, { ok: true, enabled: cfg.enabled }); }
  if (url.pathname === "/api/run") { return json(req, await runOnce(env, { force: true })); }
  if (url.pathname === "/api/disconnect") {
    await env.KV.delete("config"); await env.KV.delete("state"); await env.KV.delete("log"); await env.KV.delete("last");
    return json(req, { ok: true });
  }
  if (url.pathname === "/api/test") {
    const mail = { subject: String(body.subject || "Anfrage"), text: String(body.text || ""), replyTo: "kunde@example.com", fromName: String(body.fromName || "") };
    if (!mail.text.trim()) return json(req, { error: "Bitte eine Beispielmail eingeben." }, 400);
    const r = await decide(env, mail, []);
    return json(req, { aktion: r.act, peter_noetig: !!r.ai?.peter_noetig, grund: r.grund, antwort: r.reply, problems: r.problems, ki: kiText(r.ki), check: r.checked, signature: signature(r.ai?.sprache).trim() });
  }
  return json(req, { error: "unbekannt" }, 404);
}

export default {
  async fetch(req, env) {
    try { return await handle(req, env); }
    catch (e) { return json(req, { error: "Interner Fehler: " + (e.message || e) }, 500); }
  },
  async scheduled(event, env, ctx) { ctx.waitUntil(runOnce(env)); }
};
