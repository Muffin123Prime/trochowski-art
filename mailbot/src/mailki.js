// Eigene kleine Mail-KI: sortiert Mails in kunde / presse / privat / massen / heikel.
// Trainiert mit mailki/train.py (logistische Regression auf gehashten Wort- und Buchstabenmerkmalen).
import M from "./mailki-model.json";
const D = M.D, K = M.classes.length;
const W = Uint8Array.from(atob(M.w), (c) => c.charCodeAt(0));
const Wi = new Int8Array(W.buffer);

function norm(t) {
  t = String(t || "").toLowerCase().replace(/ä/g, "ae").replace(/ö/g, "oe").replace(/ü/g, "ue").replace(/ß/g, "ss").replace(/€/g, " eur ");
  t = t.replace(/[0-9]/g, "0");
  return t.replace(/[^a-z0@]+/g, " ").split(" ").filter(Boolean);
}
function fnv(s) {
  let h = 0x811c9dc5;
  for (let i = 0; i < s.length; i++) { h ^= s.charCodeAt(i); h = Math.imul(h, 0x01000193) >>> 0; }
  return h >>> 0;
}
export function classify(subject, body) {
  const v = new Map();
  const add = (k) => { const i = fnv(k) % D; v.set(i, (v.get(i) || 0) + 1); };
  const ws = norm(body).filter((w) => w.length > 1).slice(0, 300);
  for (const w of ws) add("w:" + w);
  for (let i = 0; i + 1 < ws.length; i++) add("b:" + ws[i] + "_" + ws[i + 1]);
  for (const w of ws) { const p = " " + w + " "; for (let j = 0; j + 4 <= p.length; j++) add("c:" + p.slice(j, j + 4)); }
  for (const w of norm(subject)) if (w.length > 1) add("s:" + w);
  let n = 0; for (const c of v.values()) n += Math.log1p(c) ** 2;
  n = Math.sqrt(n) || 1;
  const z = M.bias.slice();
  for (const [i, c] of v) { const x = Math.log1p(c) / n; for (let k = 0; k < K; k++) z[k] += x * Wi[i * K + k] * M.scale[k]; }
  const mx = Math.max(...z); const e = z.map((x) => Math.exp(x - mx)); const s = e.reduce((a, b) => a + b, 0);
  const p = e.map((x) => x / s);
  let best = 0; for (let k = 1; k < K; k++) if (p[k] > p[best]) best = k;
  return { klasse: M.classes[best], sicher: p[best], p: Object.fromEntries(M.classes.map((c, k) => [c, +p[k].toFixed(3)])) };
}
