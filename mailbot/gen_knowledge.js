// Baut das Wissensblatt des Bots aus den Werkdaten der Website.
const fs = require("fs"), vm = require("vm");
const ctx = { window: {} }; vm.createContext(ctx);
vm.runInContext(fs.readFileSync("/home/user/trochowski-art/assets/js/works.js", "utf8"), ctx);
const W = ctx.window.WORKS, S = ctx.window.SITE;
const eur = n => n.toLocaleString("de-DE") + " €";
const titled = W.filter(w => w.title && !/^ohne titel$/i.test(w.title));
const lines = titled.map(w => `- „${w.title}“: ${[w.technique, w.size].filter(Boolean).join(", ")}; Preis ${w.price ? eur(w.price) : "auf Anfrage"}; ${w.status === "sold" ? "VERKAUFT" : "verfügbar"}${w.exhibition ? "; ausgestellt bei " + w.exhibition : ""}`);
const facts = {
  artist: S.artist,
  works: lines.join("\n"),
  untitledCount: W.length - titled.length,
  total: W.length,
  prices: titled.filter(w => w.price).map(w => w.price),
  titles: titled.map(w => w.title)
};
fs.writeFileSync("knowledge.json", JSON.stringify(facts, null, 2));
console.log(lines.join("\n"), "\nohne Titel:", facts.untitledCount);
