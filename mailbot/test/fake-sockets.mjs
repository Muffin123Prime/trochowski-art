// Nachgebauter Gmail-Server (IMAP + SMTP) für Tests in Node.
const G = globalThis.__fake || (globalThis.__fake = { sent: [], stored: [], imapLog: [], MAILS: {} });
export const sent = G.sent, stored = G.stored, imapLog = G.imapLog;
export function setMails(m) { G.MAILS = m; }
const enc = new TextEncoder(), dec = new TextDecoder();
export function connect({ hostname }) {
  let push; const readable = new ReadableStream({ start(c) { push = (s) => c.enqueue(typeof s === "string" ? enc.encode(s) : s); } });
  let buf = "", dataMode = false, data = "";
  const smtp = hostname.startsWith("smtp");
  if (smtp) push("220 smtp.gmail.com ESMTP ready\r\n"); else push("* OK Gimap ready\r\n");
  const onLine = (line) => {
    if (smtp) {
      if (dataMode) { if (line === ".") { dataMode = false; sent.push(data); push("250 2.0.0 OK queued\r\n"); data = ""; } else data += line + "\n"; return; }
      if (/^EHLO/.test(line)) push("250-smtp.gmail.com at your service\r\n250-AUTH LOGIN PLAIN\r\n250 SMTPUTF8\r\n");
      else if (/^AUTH PLAIN/.test(line)) push("235 2.7.0 Accepted\r\n");
      else if (/^MAIL FROM/.test(line)) push("250 2.1.0 OK\r\n");
      else if (/^RCPT TO/.test(line)) { sent.push("RCPT " + line); push("250 2.1.5 OK\r\n"); }
      else if (line === "DATA") { dataMode = true; push("354 Go ahead\r\n"); }
      else if (line === "QUIT") push("221 2.0.0 closing\r\n");
      else push("502 unknown\r\n");
      return;
    }
    imapLog.push(line);
    const [tag, ...rest] = line.split(" "); const cmd = rest.join(" ");
    if (/^LOGIN/.test(cmd)) push(cmd.includes('"abcdefghijklmnop"') ? `${tag} OK user authenticated\r\n` : `${tag} NO [AUTHENTICATIONFAILED] Invalid credentials\r\n`);
    else if (cmd === "SELECT INBOX") push(`* FLAGS (\\Seen)\r\n* OK [UIDVALIDITY 7] UIDs valid.\r\n* 5 EXISTS\r\n${tag} OK [READ-WRITE] INBOX selected.\r\n`);
    else if (/^UID SEARCH/.test(cmd)) push(`* SEARCH ${Object.keys(G.MAILS).join(" ")}\r\n${tag} OK SEARCH completed\r\n`);
    else if (/^UID FETCH/.test(cmd)) { const uid = cmd.split(" ")[2]; const raw = enc.encode(G.MAILS[uid]); push(`* 1 FETCH (UID ${uid} BODY[]<0> {${raw.length}}\r\n`); push(raw); push(`)\r\n${tag} OK Success\r\n`); }
    else if (/^UID STORE/.test(cmd)) { stored.push(cmd); push(`* 1 FETCH (UID 1)\r\n${tag} OK Success\r\n`); }
    else if (cmd === "LOGOUT") push(`* BYE LOGOUT Requested\r\n${tag} OK bye\r\n`);
    else push(`${tag} BAD unknown\r\n`);
  };
  const writable = new WritableStream({ write(chunk) { buf += dec.decode(chunk); let i; while ((i = buf.indexOf("\r\n")) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2); onLine(l); } } });
  return { readable, writable, close: async () => {} };
}
