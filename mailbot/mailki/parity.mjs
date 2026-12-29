import { classify } from "../build/mailki-test.mjs";
import fs from "node:fs";
const P = JSON.parse(fs.readFileSync(new URL("./parity.json", import.meta.url)));
let same = 0, maxd = 0;
for (const t of P) { const r = classify(t.s, t.b); const pj = Object.values(r.p); const ip = t.p.indexOf(Math.max(...t.p)); if (pj.indexOf(Math.max(...pj)) === ip) same++; maxd = Math.max(maxd, ...pj.map((x, i) => Math.abs(x - t.p[i]))); }
const t0 = performance.now(); for (let i = 0; i < 200; i++) classify(P[i % P.length].s, P[i % P.length].b); const ms = (performance.now() - t0) / 200;
console.log(`gleiche Entscheidung: ${same}/${P.length}, größte Abweichung: ${maxd.toFixed(3)}, Rechenzeit pro Mail: ${ms.toFixed(2)} ms`);
