/* ============================================================
   DATEN DER WEBSITE: hier wird alles eingetragen.
   ------------------------------------------------------------
   title       Titel des Werks ("Ohne Titel", solange es keinen gibt)
   year        Jahr, z. B. "2025"
   size        Maße, z. B. "50 × 70 cm"
   technique   Technik, z. B. "Acryl auf Leinwand"
   price       Preis in Euro als Zahl, z. B. 4800  (null = "Preis auf Anfrage")
   status      "" | "reserviert" | "verkauft"
   buyLink     Stripe-Zahlungslink, z. B. "https://buy.stripe.com/..."
               (leer = statt "Kaufen" erscheint "Werk anfragen")
   exhibition  Ausstellung, in der das Werk hing (leer = keine)
   w, h, avg, glow, palette: Bildmaße und Farben, nicht ändern.

   Titel, Maße und Preise der fünf Werke aus "A New Playground"
   stammen von der Seite der MUMA Gallery (Stand Dezember 2026).
   ============================================================ */

window.SITE = {
  artist: "Piotr Trochowski",
  email: "kontakt@ihre-domain.de",   // TODO: echte E-Mail-Adresse eintragen
  instagram: "",                      // TODO: z. B. "https://www.instagram.com/..."
  gallery: { name: "MUMA Gallery", city: "Hamburg", url: "https://mumagallery.com/muma-gallery-artists/piotr-trochowski/" }
};

window.WORKS = [
  { id: "w01", title: "Black Stripes", year: "", size: "50 × 60 cm", technique: "Acryl auf Leinwand", price: 6400, status: "", buyLink: "",
    exhibition: "A New Playground, MUMA Gallery Hamburg, 2026",
    w: 846, h: 1024, avg: "#99878c", glow: ["#c61010", "#c6788a"], palette: ["#ba9ca3", "#978c8e", "#746c70", "#c3bbc1", "#45464a"] },
  { id: "w02", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 728, h: 1024, avg: "#708596", glow: ["#008bc6", "#497fc6"], palette: ["#56667b", "#7b889c", "#91adbc", "#3e4350", "#b6cbd3"] },
  { id: "w03", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 724, h: 1024, avg: "#6f7c9c", glow: ["#008ac6", "#1d7ec6"], palette: ["#877096", "#7790a6", "#a197ad", "#577d99", "#1d759b"] },
  { id: "w04", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 806, h: 1024, avg: "#656f7f", glow: ["#1890c6", "#358ac6"], palette: ["#31272f", "#405564", "#9fafc0", "#5c8fa6", "#9a889b"] },
  { id: "w05", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 761, h: 1024, avg: "#456573", glow: ["#008fc6", "#036cc6"], palette: ["#283e51", "#356172", "#8dbccd", "#121719", "#5794ae"] },
  { id: "w06", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 723, h: 1024, avg: "#7c8182", glow: ["#aac695", "#83bdc6"], palette: ["#b5bdaf", "#8fa1a4", "#6a7683", "#1d2023", "#51505a"] },
  { id: "w07", title: "Gedankentanz", year: "", size: "50 × 60 cm", technique: "Acryl auf Leinwand", price: 6400, status: "", buyLink: "",
    exhibition: "A New Playground, MUMA Gallery Hamburg, 2026",
    w: 847, h: 1024, avg: "#827179", glow: ["#c60d3d", "#c68ea4"], palette: ["#9b8c92", "#b0b3b6", "#72737a", "#5b4651", "#995063"] },
  { id: "w08", title: "Sturzflug", year: "", size: "50 × 70 cm", technique: "Acryl auf Leinwand", price: 6200, status: "", buyLink: "",
    exhibition: "A New Playground, MUMA Gallery Hamburg, 2026",
    w: 730, h: 1024, avg: "#6e7482", glow: ["#c6227e", "#2f8ec6"], palette: ["#8a91a2", "#6a7a8e", "#476272", "#a46086", "#778958"] },
  { id: "w09", title: "Broken Memories", year: "", size: "50 × 70 cm", technique: "Acryl auf Leinwand", price: 4800, status: "", buyLink: "",
    exhibition: "A New Playground, MUMA Gallery Hamburg, 2026",
    w: 1485, h: 2000, avg: "#a1739f", glow: ["#c60083", "#c6306c"], palette: ["#c37a97", "#a24d85", "#c8b0d0", "#573f7e", "#776ca1"] },
  { id: "w10", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 1473, h: 1024, avg: "#6b7c9a", glow: ["#1a81c6", "#0075c6"], palette: ["#9eafc2", "#6c9fc1", "#817a97", "#5a4d71", "#2e344d"] },
  { id: "w11", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 727, h: 1024, avg: "#cf6b60", glow: ["#c91100", "#e60005"], palette: ["#e65f62", "#c9493d", "#db8c87", "#9d2524", "#c9b8b5"] },
  { id: "w12", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 764, h: 1024, avg: "#6e718b", glow: ["#36b3c6", "#406fc6"], palette: ["#877893", "#586783", "#454868", "#6ca0a8", "#714b78"] },
  { id: "w13", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 720, h: 1024, avg: "#78868a", glow: ["#97c6c6", "#87bdc6"], palette: ["#98a9ac", "#b8c6c6", "#7b898d", "#5a676d", "#253033"] },
  { id: "w14", title: "Selbstportrait", year: "", size: "50 × 70 cm", technique: "Acryl auf Leinwand", price: 6400, status: "", buyLink: "",
    exhibition: "A New Playground, MUMA Gallery Hamburg, 2026",
    w: 729, h: 1024, avg: "#6e8088", glow: ["#45a5c6", "#73b4c6"], palette: ["#53616a", "#3a444b", "#819195", "#5f7f8a", "#92aab1"] },
  { id: "w15", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 721, h: 1024, avg: "#6a818f", glow: ["#00a2c6", "#0ba5c6"], palette: ["#96b1b9", "#808994", "#61556a", "#2d707f", "#5495a3"] },
  { id: "w16", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 758, h: 1024, avg: "#737d89", glow: ["#81aac6", "#79a4c6"], palette: ["#9caab4", "#84929d", "#687985", "#394048", "#515e6b"] },
  { id: "w17", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 716, h: 1024, avg: "#6d737c", glow: ["#81a6c6", "#89abc6"], palette: ["#52535d", "#696b76", "#7a848d", "#919ba3", "#363a41"] },
  { id: "w18", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 855, h: 1024, avg: "#6b7f91", glow: ["#1c99c6", "#0089c6"], palette: ["#8dabb1", "#7d889b", "#598b9d", "#6a5e7c", "#403350"] },
  { id: "w19", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 712, h: 1024, avg: "#648194", glow: ["#2d88c6", "#4490c6"], palette: ["#688498", "#7693a4", "#57778d", "#49667a", "#89a4b2"] },
  { id: "w20", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 1275, h: 1024, avg: "#758672", glow: ["#3bc0c6", "#b6c655"], palette: ["#989e74", "#557f81", "#333e3f", "#899c85", "#aeab7b"] },
  { id: "w21", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 711, h: 1024, avg: "#6b7980", glow: ["#6fa9c6", "#7daec6"], palette: ["#758790", "#8c9ca4", "#606f78", "#495155", "#292e31"] },
  { id: "w22", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 2000, h: 1982, avg: "#917f86", glow: ["#c6799d", "#c66784"], palette: ["#afa4ac", "#99818c", "#7b6169", "#ddccd1", "#4d3c3c"] },
  { id: "w23", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 1591, h: 2000, avg: "#9c8a7d", glow: ["#c61c00", "#c63600"], palette: ["#9fa29f", "#c5c4c5", "#7c705e", "#48281c", "#d3af75"] },
  { id: "w24", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 1407, h: 2000, avg: "#9d9795", glow: ["#d7b5a7", "#c6a194"], palette: ["#beb3af", "#656466", "#9b918f", "#d7ceca", "#282827"] },
  { id: "w25", title: "Ohne Titel", year: "", size: "", technique: "", price: null, status: "", buyLink: "",
    exhibition: "",
    w: 2000, h: 1323, avg: "#a59279", glow: ["#c67900", "#db9618"], palette: ["#b3a89e", "#bb8f4a", "#dedbdb", "#302e32", "#dbb878"] },
];
