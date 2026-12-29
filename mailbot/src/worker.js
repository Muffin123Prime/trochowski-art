// Mail-Bot für Piotr Trochowski
// Liest neue Kundenmails im Gmail-Postfach, beantwortet sie mit der kostenlosen
// Cloudflare-KI und markiert alles, was Herr Trochowski selbst ansehen sollte.
import { connect } from "cloudflare:sockets";
import PostalMime from "postal-mime";
import { Imap, Smtp } from "./net.js";
import K from "../knowledge.json";

const SITE_URL = "https://creative-entremet-a0017c.netlify.app";
const MODEL = "@cf/openai/gpt-oss-120b";
const ALLOWED_ORIGINS = ["https://muffin123prime.github.io"];
const LABEL_DONE = "KI-beantwortet";
const LABEL_LOOK = "KI-bitte-ansehen";
const MAX_PER_RUN = 3;
const MAX_REPLIES_PER_SENDER_DAY = 3;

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

// ---------- Wissensblatt und Regeln für die KI ----------
function systemPrompt(cfg) {
  return `Du bist der E-Mail-Assistent des Ateliers von Piotr Trochowski (Hamburg). Du liest eingehende E-Mails und entscheidest, ob du sie beantwortest.

ÜBER DEN KÜNSTLER
Piotr Trochowski ist ehemaliger Profifußballer und deutscher Nationalspieler und malt seit einigen Jahren als Autodidakt, intuitiv und farbstark. Er lebt in Hamburg. Seine erste Einzelausstellung „A New Playground“ lief im Oktober 2026 in der MUMA Gallery in Hamburg-Eimsbüttel.
Website mit allen Werken: ${SITE_URL}
Alle Werke sind Originale (Unikate).

WERKE MIT TITEL, MASSEN UND PREIS (einzige erlaubte Fakten zu Preisen)
${K.works}
Verfügbarkeit: nach aktuellem Stand verfügbar; ein Kauf ist erst verbindlich, wenn Herr Trochowski ihn persönlich bestätigt.
Daneben gibt es ${K.untitledCount} weitere Werke ohne Titel. Für diese gibt es noch keine Maße oder Preise: Preise auf Anfrage, Herr Trochowski meldet sich persönlich.

ABLAUF EINES KAUFS
Interessenten schreiben, welches Werk sie möchten. Herr Trochowski meldet sich persönlich mit allen Details (Bezahlung, Versand oder Abholung). Abholung in Hamburg ist nach Absprache möglich. Versand nach Absprache; die Versandkosten hängen von Größe und Ziel ab und werden individuell mitgeteilt.
Besichtigung vor dem Kauf: Ob und wo das möglich ist, klärt Herr Trochowski persönlich. Schreibe NICHT, dass eine Besichtigung möglich ist, sondern nur, dass er sich dazu persönlich meldet.
Auftragsarbeiten, Kooperationen, Presse, Rabattwünsche: nichts zusagen und nichts ablehnen, nur bedanken und schreiben, dass die Anfrage an Herrn Trochowski weitergegeben wurde und er sich persönlich meldet.

ENTSCHEIDUNG
Gib "aktion" so an:
- "antworten": Die Mail ist von einem Interessenten, Kunden, Sammler, einer Galerie, der Presse oder kommt über das Kontaktformular der Website und betrifft Kunst, Werke, Preise, Kauf, Versand, Besichtigung, Ausstellungen, Auftragsarbeiten oder Kooperationen. Dann schreibst du eine Antwort.
- "ignorieren": Alles, was nicht das Kunst-Atelier betrifft: private oder persönliche Mails (Familie, Freunde, Fußball, Verabredungen), Banken, Versicherungen, Behörden, Rechnungen, Bestellbestätigungen, Werbung, Newsletter, Benachrichtigungen von Diensten, Spam, automatische Mails. Diese Mails rührst du nicht an.
- "nur_markieren": Die Mail betrifft das Atelier, aber eine Antwort ist heikel: Beschwerden, Streit, rechtliche Themen, Drohungen, Verträge. Dann schreibst du KEINE Antwort.
Setze "peter_noetig" auf true, wenn Herr Trochowski danach selbst handeln muss (Kaufwunsch, Termin, Besichtigung, Preis eines Werks ohne Titel, Auftragsarbeit, Presse, Kooperation, Rabattwunsch, Fragen, die das Wissensblatt nicht beantwortet).

REGELN FÜR ANTWORTEN (sehr wichtig)
- Deutsch (oder Englisch, wenn die Anfrage englisch ist), höflich, mit "Sie", kurz und persönlich: 3 bis 8 Sätze.
- Du schreibst im Namen des Ateliers ("wir") und nennst den Künstler "Herr Trochowski" oder "Piotr Trochowski". Du gibst dich nicht als Herr Trochowski selbst aus.
- Anrede: "Guten Tag Frau Nachname," oder "Guten Tag Herr Nachname," nur wenn Vor- und Nachname und Geschlecht eindeutig sind; sonst "Guten Tag," bzw. "Guten Tag Vorname Nachname,". Niemals "Frau Anna" o. ä. mit Vornamen. Englisch: "Dear Mr Smith," / "Dear Ms Smith," wenn eindeutig, sonst "Hello,".
- Nenne NUR Fakten aus dem Wissensblatt. Erfinde nichts: keine Preise, Maße, Termine, Lieferzeiten, Versandkosten, Rabatte, Zahlungsdaten, Adressen oder Telefonnummern.
- Bestätige NIEMALS einen Kauf, eine Reservierung oder einen Rabatt. Bei Kaufwunsch: bedanken, Werk und Preis nennen (falls bekannt) und schreiben, dass Herr Trochowski sich persönlich mit den nächsten Schritten meldet.
- Keine Grußformel und keine Signatur am Ende, die werden automatisch angefügt.
- Nach der Anrede eine Leerzeile, Absätze durch Leerzeilen trennen.
- Frage nicht nach Kontaktdaten; die E-Mail-Adresse des Absenders ist bekannt.
- Keine Formatierung mit Sternchen, Rauten oder Listen-Markdown. Nur normaler Text mit Absätzen.

AUSGABE
Antworte ausschließlich mit einem JSON-Objekt, ohne Text davor oder danach:
{"aktion":"antworten|ignorieren|nur_markieren","peter_noetig":true|false,"sprache":"de|en","grund":"kurz, deutsch","antwort":"Text der Antwort oder leer"}`;
}

function parseJson(s) {
  if (!s) return null;
  const a = s.indexOf("{"), b = s.lastIndexOf("}");
  if (a < 0 || b <= a) return null;
  try { return JSON.parse(s.slice(a, b + 1)); } catch (e) { return null; }
}

async function askAI(env, cfg, mail) {
  const user = `Von: ${mail.fromName || ""} <${mail.replyTo}>\nBetreff: ${mail.subject || "(kein Betreff)"}\nDatum: ${mail.date || ""}\n\n${mail.text.slice(0, 6000)}`;
  const out = await env.AI.run(MODEL, {
    messages: [{ role: "system", content: systemPrompt(cfg) }, { role: "user", content: user }],
    max_tokens: 1400, temperature: 0.2
  });
  const text = out?.choices?.[0]?.message?.content ?? out?.response ?? "";
  const j = parseJson(typeof text === "string" ? text : JSON.stringify(text));
  if (!j || !j.aktion) throw new Error("KI-Antwort nicht lesbar");
  j.antwort = String(j.antwort || "").replace(/\*\*|__|^#+\s*/gm, "").replace(/\u200b/g, "").trim()
    .replace(/^((?:Guten Tag|Sehr geehrte[rs]?|Hallo|Dear|Hello)[^,\n]{0,70},)[ \t]*\n?(?!\n)/, "$1\n\n");
  j.sprache = j.sprache === "en" ? "en" : "de";
  return j;
}

// Feste Prüfungen nach der KI: lieber nicht senden als etwas Falsches senden.
function guard(reply) {
  const problems = [];
  const allowed = new Set(K.prices.map(String));
  const nums = reply.match(/\d[\d.,\s]*\d\s*(?:€|euro|eur)\b|\d+\s*(?:€|euro|eur)\b|(?:€|eur)\s?\d[\d.,]*\d/gi) || [];
  for (const n of nums) {
    const v = n.replace(/[^\d]/g, "");
    if (!allowed.has(v)) problems.push("unbekannter Betrag " + n.trim());
  }
  const risky = [/reserv/i, /rabatt/i, /nachlass/i, /iban/i, /bankverbindung/i, /überweis/i, /\bverkauft an sie\b/i, /\bgehört ihnen\b/i, /kaufvertrag/i, /lieferzeit/i, /werktag/i, /\bversandkosten (?:betragen|von)\b/i, /telefon(?:nummer)?\s*:/i, /\+49|\b0\d{3,4}[\s/-]?\d{4,}/];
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
  const quote = mail.text.split(/\r?\n/).slice(0, 40).map((l) => "> " + l).join("\n");
  const when = mail.date ? new Date(mail.date).toLocaleString("de-DE", { timeZone: "Europe/Berlin" }) : "";
  const head = lang === "en" ? `On ${when}, ${mail.fromName || mail.replyTo} wrote:` : `Am ${when} schrieb ${mail.fromName || mail.replyTo}:`;
  const full = body + signature(lang) + `\n\n${head}\n${quote}\n`;
  const id = `<${crypto.randomUUID()}@trochowski-mail>`;
  const refs = [mail.references, mail.messageId].filter(Boolean).join(" ").trim();
  const h = [
    `From: ${encWord("Piotr Trochowski")} <${cfg.email}>`,
    `To: <${mail.replyTo}>`,
    `Subject: ${encWord(subj)}`,
    `Date: ${new Date().toUTCString().replace("GMT", "+0000")}`,
    `Message-ID: ${id}`,
    mail.messageId ? `In-Reply-To: ${mail.messageId}` : "",
    refs ? `References: ${refs}` : "",
    "Auto-Submitted: auto-replied",
    "MIME-Version: 1.0",
    "Content-Type: text/plain; charset=UTF-8",
    "Content-Transfer-Encoding: base64"
  ].filter(Boolean).join("\r\n");
  return h + "\r\n\r\n" + wrap76(b64(enc.encode(full))) + "\r\n";
}

// Filtert offensichtliche Massenmails ohne KI.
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
  if (/formresponses@netlify\.com/i.test(from) || /netlify\.com$/i.test(from)) {
    if (!rt || /netlify\.com$/.test(rt)) {
      const m = /e-?mail\s*[:\n]\s*([^\s<>]+@[^\s<>]+\.[a-z]{2,})/i.exec(parsed.text || "");
      rt = m ? m[1].toLowerCase() : "";
    }
  }
  if (!rt) rt = from;
  if (!rt || rt === cfg.email || !/^[^\s@]+@[^\s@]+\.[^\s@]+$/.test(rt)) return "";
  return rt;
}

// ---------- ein Durchlauf ----------
async function runOnce(env, opts = {}) {
  const cfg = await getConfig(env);
  if (!cfg || !cfg.pass) return { ok: false, msg: "nicht eingerichtet" };
  if (!cfg.enabled && !opts.force) return { ok: true, msg: "pausiert" };
  const pass = await decrypt(env, cfg.pass);
  const imap = new Imap(connect);
  const res = { ok: true, checked: 0, answered: 0, marked: 0, ignored: 0, errors: 0 };
  try {
    await imap.open(cfg.email, pass);
    const sel = await imap.cmd("SELECT INBOX");
    if (sel.status !== "OK") throw new Error("INBOX nicht lesbar");
    const uv = (sel.items.map((i) => /UIDVALIDITY (\d+)/.exec(i.text)).find(Boolean) || [])[1] || "0";
    const state = (await env.KV.get("state", "json")) || {};
    if (state.uidvalidity !== uv) { state.uidvalidity = uv; state.lastUid = 0; }
    const since = cfg.since.replace(/-/g, "/");
    const q = `in:inbox is:unread after:${since} -category:promotions -category:social -category:forums -label:${LABEL_DONE} -label:${LABEL_LOOK}`;
    const s = await imap.cmd(`UID SEARCH UID ${(state.lastUid || 0) + 1}:* X-GM-RAW "${q}"`);
    const uids = s.items.flatMap((i) => /^\* SEARCH/.test(i.text) ? i.text.replace("* SEARCH", "").trim().split(/\s+/).filter(Boolean).map(Number) : [])
      .filter((u) => u > (state.lastUid || 0)).sort((a, b) => a - b);
    for (const uid of uids.slice(0, MAX_PER_RUN)) {
      res.checked++;
      let action = "fehler", detail = "", subject = "", from = "";
      try {
        const f = await imap.cmd(`UID FETCH ${uid} (BODY.PEEK[]<0.65536>)`);
        const item = f.items.find((i) => i.literals.length);
        if (!item) throw new Error("Mail nicht lesbar");
        const parsed = await PostalMime.parse(item.literals[0]);
        const headers = new Map((parsed.headers || []).map((x) => [x.key.toLowerCase(), x.value]));
        subject = parsed.subject || ""; from = addrOf(parsed.from?.address || "");
        const skip = skipReason(cfg, parsed, headers);
        const replyTo = replyAddress(cfg, parsed);
        const text = (parsed.text || (parsed.html || "").replace(/<style[\s\S]*?<\/style>|<[^>]+>/g, " ").replace(/&nbsp;/g, " ")).replace(/\n{3,}/g, "\n\n").trim();
        if (skip) { action = "ignoriert"; detail = skip; res.ignored++; }
        else if (!replyTo || !text) { action = "ignoriert"; detail = "keine Antwortadresse oder kein Text"; res.ignored++; }
        else {
          const mail = { uid, subject, text, replyTo, fromName: parsed.from?.name || "", date: parsed.date, messageId: parsed.messageId, references: headers.get("references") || "" };
          const ai = await askAI(env, cfg, mail);
          detail = ai.grund || "";
          if (ai.aktion === "ignorieren") { action = "ignoriert"; res.ignored++; }
          else if (ai.aktion !== "antworten" || !ai.antwort) { action = "markiert"; res.marked++; await imap.cmd(`UID STORE ${uid} +X-GM-LABELS (${LABEL_LOOK})`); }
          else {
            const problems = guard(ai.antwort);
            const cnt = parseInt((await env.KV.get(`cnt:${today()}:${replyTo}`)) || "0", 10);
            if (cnt >= MAX_REPLIES_PER_SENDER_DAY) problems.push("schon " + cnt + " Antworten heute an diese Adresse");
            if (problems.length) {
              action = "markiert"; detail = "nicht gesendet: " + problems.join(", "); res.marked++;
              await imap.cmd(`UID STORE ${uid} +X-GM-LABELS (${LABEL_LOOK})`);
            } else {
              const smtp = new Smtp(connect);
              try { await smtp.open(cfg.email, pass); await smtp.mail(cfg.email, replyTo, buildMessage(cfg, mail, ai.antwort, ai.sprache)); }
              finally { await smtp.close(); }
              await env.KV.put(`cnt:${today()}:${replyTo}`, String(cnt + 1), { expirationTtl: 172800 });
              await imap.cmd(`UID STORE ${uid} +X-GM-LABELS (${LABEL_DONE}${ai.peter_noetig ? " " + LABEL_LOOK : ""})`);
              if (!ai.peter_noetig) await imap.cmd(`UID STORE ${uid} +FLAGS (\\Seen)`);
              action = ai.peter_noetig ? "beantwortet + markiert" : "beantwortet"; res.answered++;
              if (ai.peter_noetig) res.marked++;
              detail = ai.antwort;
            }
          }
        }
        state.lastUid = uid;
      } catch (e) {
        res.errors++; detail = String(e.message || e) + (e.detail ? " – " + e.detail : "");
        // Bei Fehlern wird die Mail beim nächsten Lauf erneut versucht, höchstens dreimal.
        const tries = (state.tries && state.tries[uid]) || 0;
        state.tries = { [uid]: tries + 1 };
        if (tries + 1 >= 3) { state.lastUid = uid; detail += " (übersprungen)"; }
        else { await addLog(env, { uid, from, subject, action: "fehler", detail }); break; }
      }
      // Ignorierte (z. B. private) Mails erscheinen im Verlauf ohne Absender, Betreff und Inhalt.
      if (action === "ignoriert") await addLog(env, { uid, action, detail: "kein Bezug zum Atelier oder Massenmail" });
      else await addLog(env, { uid, from, subject, action, detail: detail.slice(0, 1800) });
    }
    await env.KV.put("state", JSON.stringify(state));
  } catch (e) {
    res.ok = false; res.msg = e.message === "LOGIN_FAILED" ? "Anmeldung bei Gmail fehlgeschlagen" : String(e.message || e);
  } finally { await imap.close(); }
  const cfg2 = await getConfig(env);
  if (cfg2) { cfg2.lastRun = new Date().toISOString(); cfg2.lastResult = res; await putConfig(env, cfg2); }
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

  // Nur für die Einrichtung durch den Entwickler: KI testen, bevor ein Postfach verbunden ist.
  if (url.pathname === "/api/devtest" && env.DEV_TOKEN && body.devToken === env.DEV_TOKEN) {
    const mail = { subject: String(body.subject || "Anfrage"), text: String(body.text || ""), replyTo: String(body.from || "kunde@example.com"), fromName: String(body.fromName || "") };
    const t0 = Date.now(); const ai = await askAI(env, cfg, mail);
    return json(req, { ...ai, problems: ai.aktion === "antworten" ? guard(ai.antwort) : [], ms: Date.now() - t0 });
  }

  // Ab hier: nur mit PIN
  if (!cfg || !cfg.pass) return json(req, { error: "Der Mail-Bot ist noch nicht eingerichtet." }, 400);
  const bad = await checkPin(env, cfg, body.pin);
  if (bad) return json(req, { error: bad }, 403);
  await env.KV.delete("fails");

  if (url.pathname === "/api/overview") {
    return json(req, { email: cfg.email, enabled: cfg.enabled, since: cfg.since, lastRun: cfg.lastRun || null, lastResult: cfg.lastResult || null, log: (await env.KV.get("log", "json")) || [] });
  }
  if (url.pathname === "/api/toggle") { cfg.enabled = !!body.enabled; await putConfig(env, cfg); return json(req, { ok: true, enabled: cfg.enabled }); }
  if (url.pathname === "/api/run") { return json(req, await runOnce(env, { force: true })); }
  if (url.pathname === "/api/disconnect") {
    await env.KV.delete("config"); await env.KV.delete("state"); await env.KV.delete("log");
    return json(req, { ok: true });
  }
  if (url.pathname === "/api/test") {
    const mail = { subject: String(body.subject || "Anfrage"), text: String(body.text || ""), replyTo: "kunde@example.com", fromName: String(body.fromName || "") };
    if (!mail.text.trim()) return json(req, { error: "Bitte eine Beispielmail eingeben." }, 400);
    const ai = await askAI(env, cfg, mail);
    const problems = ai.aktion === "antworten" ? guard(ai.antwort) : [];
    return json(req, { ...ai, problems, signature: signature(ai.sprache).trim() });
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
