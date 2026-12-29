// Nachgebauter Gmail-Server (IMAP + SMTP) für Tests in Node.
const G = globalThis.__fake || (globalThis.__fake = { sent: [], stored: [], imapLog: [], MAILS: {}, SPAM: {}, box: "INBOX" });
export const sent = G.sent, stored = G.stored, imapLog = G.imapLog;
export function setMails(m) { G.MAILS = m; }
export function setSpam(m) { G.SPAM = m; }
export const mails = () => G.MAILS;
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
    else if (cmd === "SELECT INBOX") { G.box = "INBOX"; push(`* FLAGS (\\Seen)\r\n* OK [UIDVALIDITY 7] UIDs valid.\r\n${tag} OK [READ-WRITE] INBOX selected.\r\n`); }
    else if (/^SELECT "\[Gmail\]\/Spam"/.test(cmd)) { G.box = "SPAM"; push(`* OK [UIDVALIDITY 9] UIDs valid.\r\n${tag} OK [READ-WRITE] selected.\r\n`); }
    else if (/^LIST/.test(cmd)) push(`* LIST (\\HasNoChildren) "/" "INBOX"\r\n* LIST (\\HasNoChildren \\Junk) "/" "[Gmail]/Spam"\r\n${tag} OK Success\r\n`);
    else if (/^UID SEARCH/.test(cmd)) { const box = G.box === "SPAM" ? G.SPAM : G.MAILS; const lo = parseInt((/UID (\d+):\*/.exec(cmd) || [0, 1])[1], 10); push(`* SEARCH ${Object.keys(box).filter((k) => +k >= lo).join(" ")}\r\n${tag} OK SEARCH completed\r\n`); }
    else if (/^UID FETCH/.test(cmd)) { const uid = cmd.split(" ")[2]; const box = G.box === "SPAM" ? G.SPAM : G.MAILS; const m = box[uid]; const thr = (/X-Thread: (\d+)/.exec(m) || [0, "9" + uid])[1]; const raw = enc.encode(m); push(`* 1 FETCH (UID ${uid} X-GM-THRID ${thr} BODY[]<0> {${raw.length}}\r\n`); push(raw); push(`)\r\n${tag} OK Success\r\n`); }
    else if (/^UID MOVE/.test(cmd)) { const uid = cmd.split(" ")[2]; const nu = Math.max(0, ...Object.keys(G.MAILS).map(Number)) + 1; G.MAILS[nu] = G.SPAM[uid]; delete G.SPAM[uid]; stored.push("MOVE " + uid + " -> " + nu); push(`* OK [COPYUID 7 ${uid} ${nu}]\r\n* 1 EXPUNGE\r\n${tag} OK Success\r\n`); }
    else if (/^CREATE/.test(cmd)) push(`${tag} NO [ALREADYEXISTS] exists\r\n`);
    else if (/^UID STORE/.test(cmd)) { stored.push(cmd); push(`* 1 FETCH (UID 1)\r\n${tag} OK Success\r\n`); }
    else if (cmd === "LOGOUT") push(`* BYE LOGOUT Requested\r\n${tag} OK bye\r\n`);
    else push(`${tag} BAD unknown\r\n`);
  };
  const writable = new WritableStream({ write(chunk) { buf += dec.decode(chunk); let i; while ((i = buf.indexOf("\r\n")) >= 0) { const l = buf.slice(0, i); buf = buf.slice(i + 2); onLine(l); } } });
  return { readable, writable, close: async () => {} };
}
