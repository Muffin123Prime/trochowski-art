// Kleine IMAP- und SMTP-Clients über Cloudflare-TCP-Sockets (TLS).
// Bewusst minimal: nur die Befehle, die der Mail-Bot braucht.

const enc = new TextEncoder();
const latin1 = new TextDecoder("latin1");

function concat(a, b) {
  const out = new Uint8Array(a.length + b.length);
  out.set(a, 0); out.set(b, a.length);
  return out;
}
function indexOfCRLF(buf, from) {
  for (let i = from; i < buf.length - 1; i++) if (buf[i] === 13 && buf[i + 1] === 10) return i;
  return -1;
}

// Liest einen Byte-Strom und liefert Zeilen und IMAP-Literale.
export class LineReader {
  constructor(readable) { this.r = readable.getReader(); this.buf = new Uint8Array(0); this.done = false; }
  async more() {
    if (this.done) throw new Error("Verbindung wurde vom Server geschlossen");
    const { value, done } = await this.r.read();
    if (done) { this.done = true; throw new Error("Verbindung wurde vom Server geschlossen"); }
    this.buf = concat(this.buf, value);
  }
  async line() {
    let i;
    while ((i = indexOfCRLF(this.buf, 0)) < 0) await this.more();
    const s = latin1.decode(this.buf.subarray(0, i));
    this.buf = this.buf.slice(i + 2);
    return s;
  }
  async bytes(n) {
    while (this.buf.length < n) await this.more();
    const b = this.buf.slice(0, n);
    this.buf = this.buf.slice(n);
    return b;
  }
}

export function imapQuote(s) { return '"' + String(s).replace(/\\/g, "\\\\").replace(/"/g, '\\"') + '"'; }

export class Imap {
  constructor(connectFn) { this.connectFn = connectFn; this.n = 0; }
  async open(user, pass) {
    this.sock = this.connectFn({ hostname: "imap.gmail.com", port: 993 }, { secureTransport: "on" });
    this.w = this.sock.writable.getWriter();
    this.rd = new LineReader(this.sock.readable);
    const hello = await this.rd.line();
    if (!/^\* OK/i.test(hello)) throw new Error("IMAP: unerwartete Begrüßung");
    const r = await this.cmd(`LOGIN ${imapQuote(user)} ${imapQuote(pass)}`, true);
    if (r.status !== "OK") {
      const e = new Error("LOGIN_FAILED"); e.detail = r.text; throw e;
    }
  }
  // Führt einen Befehl aus; liefert ungetaggte Antworten mit ihren Literalen.
  async cmd(command, quiet) {
    const tag = "A" + (++this.n);
    await this.w.write(enc.encode(tag + " " + command + "\r\n"));
    const items = []; let cur = null;
    for (;;) {
      let line = await this.rd.line();
      if (line.startsWith(tag + " ")) {
        const m = /^\S+ (OK|NO|BAD)\s*(.*)$/.exec(line);
        return { status: m ? m[1] : "BAD", text: m ? m[2] : line, items };
      }
      if (line.startsWith("* ") || !cur) { cur = { text: "", literals: [] }; items.push(cur); }
      // Zeilen mit Literal {n}: die n Bytes folgen roh, danach geht die Zeile weiter.
      for (;;) {
        const lm = /\{(\d+)\}$/.exec(line);
        if (!lm) { cur.text += line; break; }
        cur.text += line.slice(0, lm.index) + "\u0000LIT" + cur.literals.length + "\u0000";
        cur.literals.push(await this.rd.bytes(parseInt(lm[1], 10)));
        line = await this.rd.line();
      }
    }
  }
  async close() {
    try { await this.cmd("LOGOUT"); } catch (e) {}
    try { await this.sock.close(); } catch (e) {}
  }
}

// ---------- SMTP ----------
export class Smtp {
  constructor(connectFn) { this.connectFn = connectFn; }
  async reply() {
    let line, all = [];
    do { line = await this.rd.line(); all.push(line); } while (/^\d{3}-/.test(line));
    return { code: parseInt(line.slice(0, 3), 10), text: all.join("\n") };
  }
  async send(cmd, expect) {
    await this.w.write(enc.encode(cmd + "\r\n"));
    const r = await this.reply();
    if (expect && !expect.includes(r.code)) {
      const e = new Error("SMTP " + r.code); e.detail = r.text.slice(0, 200); throw e;
    }
    return r;
  }
  async open(user, pass) {
    this.sock = this.connectFn({ hostname: "smtp.gmail.com", port: 465 }, { secureTransport: "on" });
    this.w = this.sock.writable.getWriter();
    this.rd = new LineReader(this.sock.readable);
    const hi = await this.reply();
    if (hi.code !== 220) throw new Error("SMTP: unerwartete Begrüßung");
    await this.send("EHLO trochowski-mail", [250]);
    const auth = btoa(String.fromCharCode(...enc.encode("\u0000" + user + "\u0000" + pass)));
    await this.send("AUTH PLAIN " + auth, [235]);
  }
  async mail(from, to, message) {
    await this.send(`MAIL FROM:<${from}>`, [250]);
    await this.send(`RCPT TO:<${to}>`, [250, 251]);
    await this.send("DATA", [354]);
    const body = message.replace(/\r?\n/g, "\r\n").replace(/^\./gm, "..");
    await this.w.write(enc.encode(body + "\r\n.\r\n"));
    const r = await this.reply();
    if (r.code !== 250) { const e = new Error("SMTP " + r.code); e.detail = r.text.slice(0, 200); throw e; }
  }
  async close() {
    try { await this.send("QUIT"); } catch (e) {}
    try { await this.sock.close(); } catch (e) {}
  }
}
