# Trainingsdaten für die Mail-KI: Bausteine, aus denen viele verschiedene Mails entstehen.
import random
R = random.Random(42)
pick = lambda xs: R.choice(xs)

WERKE = ["Gedankentanz", "Black Stripes", "Sturzflug", "Broken Memories", "Selbstportrait", "das Bild mit dem Tempel",
         "das rosa Bild", "das große blaue Bild", "das Bild ohne Titel", "Nummer 7", "das Werk mit den Streifen", "das Porträt"]
NAMEN = ["Anna Becker", "Markus Weber", "Julia Schmitt", "Thomas Müller", "Sabine Hoffmann", "Lena Fischer", "Jan Wagner",
         "Katrin Braun", "Stefan Koch", "Miriam Wolf", "Oliver Neumann", "Paula Richter", "Deniz Yilmaz", "Sophie Klein",
         "Ralf", "Nina", "M. Schulz", "Familie Hartmann", "Dr. Peters", "Emma Lange", "Lukas Krüger"]
EN_NAMES = ["John Smith", "Emily Clarke", "Michael Brown", "Sarah Johnson", "David Lee", "Laura Martin", "Tom", "Olivia"]
STAEDTE = ["Köln", "München", "Berlin", "Hamburg", "Frankfurt", "Stuttgart", "Leipzig", "Wien", "Zürich", "Düsseldorf", "Bremen", "Kiel"]

GRUSS_SIE = ["Guten Tag,", "Sehr geehrter Herr Trochowski,", "Hallo Herr Trochowski,", "Sehr geehrte Damen und Herren,", "Hallo,",
             "Lieber Herr Trochowski,", "Moin,", "Hallo Piotr,", "Guten Abend,", ""]
ENDE_SIE = ["Viele Grüße", "Mit freundlichen Grüßen", "Beste Grüße", "Liebe Grüße", "Danke und Grüße", "VG", "Herzliche Grüße", "Gruß"]

def sig(n): return "\n" + pick(ENDE_SIE) + "\n" + n if R.random() < 0.85 else ""

KUNDE_SAETZE = [
  "ich habe Ihre Bilder auf der Website gesehen und interessiere mich für {w}.",
  "ist {w} noch zu haben?", "was kostet {w}?", "wie teuer ist {w}?", "ist {w} noch verfügbar?",
  "ich würde gerne {w} kaufen.", "ich möchte {w} gerne erwerben.", "wir überlegen, {w} für unser Wohnzimmer zu kaufen.",
  "können Sie das Bild nach {s} verschicken?", "ist ein Versand nach {s} möglich?", "was kostet der Versand nach {s}?",
  "kann man das Bild in Hamburg abholen?", "kann ich das Bild vorher anschauen?", "gibt es die Möglichkeit, die Werke persönlich zu sehen?",
  "welche Maße hat {w}?", "wie groß ist {w} genau?", "ist das Bild gerahmt?", "ist das ein Original oder ein Druck?",
  "verkaufen Sie auch Drucke oder Poster?", "gibt es Kunstdrucke von {w}?", "wie kann ich bezahlen?", "kann man in Raten zahlen?",
  "malen Sie auch Auftragsarbeiten?", "könnten Sie ein Bild für unser Büro malen?", "ich hätte gerne ein Bild in Blau und Rosa, etwa 100 x 80 cm.",
  "was kosten die Bilder ohne Titel?", "haben Sie noch weitere Werke, die nicht auf der Website sind?",
  "ich bin großer Fan, seit Ihrer Zeit beim HSV, und finde Ihre Bilder großartig. Was kostet {w}?",
  "mein Mann hat bald Geburtstag und ich würde ihm gerne {w} schenken.", "wir sammeln zeitgenössische Kunst und sind auf Ihre Arbeiten aufmerksam geworden.",
  "ich habe die Ausstellung in der MUMA Gallery gesehen und {w} geht mir nicht aus dem Kopf.",
  "gibt es ein Echtheitszertifikat?", "signieren Sie die Bilder?", "wie lange dauert der Versand?", "liefern Sie auch in die Schweiz?",
  "ja, ich nehme {w}.", "danke für die schnelle Antwort, ich möchte {w} verbindlich kaufen.", "wann meldet sich Herr Trochowski bei mir?",
  "vielen Dank für die Infos. Wie geht es jetzt weiter?", "ich warte noch auf eine Rückmeldung wegen {w}.",
  "können wir einen Termin zur Besichtigung ausmachen?", "wäre auch Abholung am Wochenende möglich?",
  "ich habe über das Kontaktformular geschrieben und wollte nachfragen.", "ist der Preis inklusive Rahmen?",
  "gibt es {w} auch in kleiner?", "würden Sie {w} auch reservieren?", "können Sie mir weitere Fotos von {w} schicken?",
]
KUNDE_BETREFF = ["Anfrage {w}", "Interesse an {w}", "Frage zu Ihrem Bild", "Kauf {w}", "Bild kaufen", "Anfrage", "Ihre Kunst",
                 "Re: Anfrage zu {w}", "Re: Ihre Anfrage", "Versand nach {s}", "Auftragsarbeit", "Besichtigung", "Preisanfrage",
                 "{w}", "Kunstwerk", "Frage", "Re: Interesse an {w}", "Bilder", ""]
KUNDE_EN = ["is {w} still available?", "how much is {w}?", "I would love to buy {w}.", "do you ship to the UK?", "can you ship to {s}?",
            "I saw your paintings online and I'm interested in {w}.", "do you take commissions?", "what are the dimensions of {w}?",
            "is it possible to see the painting in person?", "do you sell prints?", "yes, I'd like to buy it.", "when will Mr Trochowski get back to me?"]

PRESSE_SAETZE = [
  "ich bin Redakteurin beim {m} und würde gerne ein Interview mit Herrn Trochowski über seine Malerei führen.",
  "wir planen eine Reportage über ehemalige Fußballprofis, die heute Künstler sind.", "für unseren Podcast würden wir Sie gerne als Gast einladen.",
  "wir sind eine Galerie in {s} und würden Ihre Werke gerne ausstellen.", "hätten Sie Interesse an einer Gruppenausstellung im Frühjahr?",
  "wir sind eine Marke und würden gerne eine Kooperation mit Ihnen besprechen.", "für einen Charity-Abend suchen wir Künstler, die ein Werk spenden.",
  "dürfen wir Fotos Ihrer Bilder in unserem Magazin abdrucken?", "wir drehen eine Doku für den {m} und würden Sie gerne im Atelier besuchen.",
  "ich schreibe für ein Kunstblog und hätte ein paar Fragen zu Ihrer Ausstellung A New Playground.",
  "wir organisieren eine Kunstmesse in {s} und laden Sie herzlich ein, auszustellen.", "unser Verein würde gerne eine Lesung mit Bildern veranstalten.",
  "könnten Sie uns Pressefotos und einen kurzen Lebenslauf schicken?", "wir möchten Ihre Bilder in einer Hotel-Lobby zeigen.",
]
PRESSE_BETREFF = ["Interviewanfrage", "Presseanfrage", "Anfrage {m}", "Ausstellung in {s}", "Kooperation", "Podcast-Einladung",
                  "Einladung Kunstmesse", "Reportage", "Charity-Auktion", "Galerie-Anfrage", "Medienanfrage", "Doku-Dreh"]
MEDIEN = ["Hamburger Abendblatt", "NDR", "Spiegel", "Kicker", "art Magazin", "Stern", "11Freunde", "Monopol", "SZ", "Bild"]

PRIVAT_SAETZE = [
  "kommst du am Samstag zum Grillen?", "hast du heute Abend Zeit für ein Bier?", "wie geht's dir? Lange nichts gehört!",
  "Mama fragt, ob ihr an Weihnachten kommt.", "kannst du die Kinder morgen von der Schule abholen?", "der Termin beim Zahnarzt ist am Dienstag um 9.",
  "anbei die Fotos vom Geburtstag.", "spielen wir Sonntag wieder in der Altherrenmannschaft?", "danke für den schönen Abend gestern!",
  "hast du das Spiel gestern gesehen? Unglaublich.", "kannst du mir die Nummer vom Handwerker schicken?", "wir landen am Freitag um 18 Uhr.",
  "alles Gute zum Geburtstag, mein Lieber!", "denk an die Unterlagen für den Steuerberater.", "wollen wir nächste Woche zusammen essen gehen?",
  "die Jungs von früher wollen ein Treffen organisieren, bist du dabei?", "ich hab deine Jacke noch bei mir.", "Oma geht es wieder besser.",
  "hier der Link zur Wohnung, die wir uns anschauen wollten.", "können wir das Training auf Donnerstag verschieben?",
]
PRIVAT_GRUSS = ["Hey,", "Hi Piotr,", "Hallo Peter,", "Moin Piotr,", "Hey Alter,", "Hallo mein Schatz,", "Lieber Piotr,", "Hi,", "Servus,", ""]
PRIVAT_ENDE = ["LG", "Bis dann", "Liebe Grüße", "Cheers", "Bis bald", "Kuss", "Dein Kumpel", "Gruß"]
PRIVAT_BETREFF = ["Samstag?", "Grillen", "Heute Abend", "Weihnachten", "Fotos", "Hey", "Termin", "Training", "Treffen", "Geburtstag", "Re: Wochenende", ""]

MASSEN = [
  ("Ihre Rechnung Nr. {n}", "Guten Tag, anbei erhalten Sie Ihre Rechnung Nr. {n} über {p} Euro. Der Betrag wird am {d} abgebucht. Ihr Kundenservice"),
  ("Ihre Bestellung wurde versandt", "Hallo, gute Nachrichten: Ihre Bestellung {n} ist unterwegs. Sendungsverfolgung: Klicken Sie hier. Ihr Shop-Team"),
  ("Sicherheitswarnung", "Neue Anmeldung bei Ihrem Google-Konto auf einem Windows-Gerät. Wenn Sie das nicht waren, prüfen Sie Ihr Konto."),
  ("Ihr Kontoauszug ist da", "Sehr geehrter Kunde, Ihr elektronischer Kontoauszug steht im Online-Banking bereit. Ihre Sparkasse"),
  ("Newsletter Dezember", "Die besten Angebote der Woche! Jetzt bis zu 50% sparen. Abmelden können Sie sich hier."),
  ("Last Chance: 30% Rabatt", "Nur heute: 30% auf alles. Jetzt shoppen. Sie erhalten diese Mail, weil Sie sich angemeldet haben."),
  ("Your account has been suspended", "Dear customer, we detected unusual activity. Click here to verify your account within 24 hours."),
  ("Gewinnbenachrichtigung", "Herzlichen Glückwunsch! Sie haben 1.000.000 Euro gewonnen. Senden Sie uns Ihre Bankdaten."),
  ("SEO für Ihre Website", "Hallo, ich habe Ihre Website gesehen. Wir bringen Sie auf Platz 1 bei Google. Günstige Pakete ab 99 Euro."),
  ("Verify your email", "Please confirm your email address by clicking the link below. This link expires in 24 hours."),
  ("Termin bestätigt", "Ihr Termin am {d} wurde bestätigt. Bitte erscheinen Sie 10 Minuten vorher. Dies ist eine automatische Nachricht."),
  ("Paket kommt heute", "Ihr Paket wird heute zwischen 10 und 14 Uhr zugestellt. DHL"),
  ("Beitragsanpassung", "Sehr geehrter Versicherungsnehmer, zum 01.01. ändert sich Ihr Beitrag. Details finden Sie im Kundenportal."),
  ("Neue Nachricht auf Instagram", "Sie haben eine neue Nachricht. Öffnen Sie die App, um sie zu lesen."),
  ("Crypto investment opportunity", "Earn 300% in 30 days with our trading bot. Limited spots available. Reply now."),
  ("Ihr Netflix-Abo", "Ihre Zahlung konnte nicht verarbeitet werden. Aktualisieren Sie Ihre Zahlungsdaten."),
  ("Webinar-Einladung", "Melden Sie sich jetzt kostenlos an: 5 Tipps für mehr Umsatz. Plätze begrenzt."),
  ("Steuerbescheid", "Ihr Steuerbescheid für 2025 liegt in ELSTER zum Abruf bereit. Dies ist eine automatisch erzeugte Nachricht."),
  ("Kunstdruck-Angebot für Künstler", "Liebe Künstler, drucken Sie Ihre Werke jetzt günstig bei uns. 20% Neukundenrabatt mit Code ART20."),
  ("Your Netlify site deployed", "Your site creative-entremet was deployed successfully. View deploy log."),
]

HEIKEL_SAETZE = [
  "das Bild ist beschädigt bei mir angekommen, die Leinwand hat einen Riss.", "ich bin sehr enttäuscht und möchte mein Geld zurück.",
  "ich widerrufe hiermit den Kauf.", "ich fordere Sie auf, die Zahlung innerhalb von 7 Tagen zu erstatten, sonst schalte ich meinen Anwalt ein.",
  "Sie verwenden ein Foto, an dem ich die Rechte habe. Bitte entfernen Sie es sofort.", "das ist Betrug, das Bild sieht ganz anders aus als auf der Website.",
  "ich werde eine schlechte Bewertung schreiben, wenn sich niemand meldet.", "unsere Kanzlei vertritt Herrn X in der Angelegenheit.",
  "Sie schulden mir noch Geld für den Rahmen.", "ich bin mit der Qualität überhaupt nicht zufrieden.", "das Paket ist nie angekommen und niemand antwortet.",
  "hiermit mahne ich Sie ab wegen fehlendem Impressum.", "ich möchte den Vertrag kündigen.", "Ihre Bilder sind Müll und Sie sollten sich schämen.",
]
HEIKEL_BETREFF = ["Beschwerde", "Reklamation", "Widerruf", "Rückerstattung", "Abmahnung", "Urheberrecht", "Schaden", "Letzte Mahnung", "Ärger", "Kündigung"]

def kunde():
    n = pick(NAMEN); w = pick(WERKE); s = pick(STAEDTE)
    if R.random() < 0.15:
        e = pick(EN_NAMES)
        body = " ".join(pick(KUNDE_EN).format(w=w, s=s).capitalize() for _ in range(R.randint(1, 3)))
        return pick(["Painting enquiry", "{w}", "Question about your art", "Buying a painting", "Re: {w}"]).format(w=w), pick(["Hello,", "Hi,", "Dear Mr Trochowski,", ""]) + "\n" + body + "\n" + pick(["Best regards", "Thanks", "Kind regards"]) + "\n" + e
    k = R.randint(1, 3)
    body = " ".join(pick(KUNDE_SAETZE).format(w=w, s=s).capitalize() for _ in range(k))
    if R.random() < 0.15:  # Kontaktformular
        return "Neue Nachricht über Formular kontakt", f"name: {n}\nemail: {n.split()[0].lower()}@web.de\nthema: {w}\nnachricht: {body}"
    return pick(KUNDE_BETREFF).format(w=w, s=s), pick(GRUSS_SIE) + "\n" + body + sig(n)

def presse():
    n = pick(NAMEN); s = pick(STAEDTE); m = pick(MEDIEN)
    body = " ".join(pick(PRESSE_SAETZE).format(s=s, m=m).capitalize() for _ in range(R.randint(1, 3)))
    return pick(PRESSE_BETREFF).format(s=s, m=m), pick(GRUSS_SIE) + "\n" + body + sig(n + (", " + m if R.random() < .5 else ""))

def privat():
    body = " ".join(pick(PRIVAT_SAETZE).capitalize() for _ in range(R.randint(1, 3)))
    return pick(PRIVAT_BETREFF), pick(PRIVAT_GRUSS) + "\n" + body + ("\n" + pick(PRIVAT_ENDE) + "\n" + pick(["Micha", "Mama", "Jens", "Tina", "Kalle", "Rafa", ""]) if R.random() < .8 else "")

def massen():
    b, t = pick(MASSEN)
    f = dict(n=R.randint(10000, 99999), p=f"{R.randint(5, 300)},{R.randint(10, 99)}", d=f"{R.randint(1, 28)}.{R.randint(1, 12)}.")
    return b.format(**f), t.format(**f)

def heikel():
    n = pick(NAMEN); w = pick(WERKE)
    body = " ".join(pick(HEIKEL_SAETZE).capitalize() for _ in range(R.randint(1, 2)))
    if R.random() < .4: body = f"Ich habe {w} gekauft. " + body
    return pick(HEIKEL_BETREFF), pick(GRUSS_SIE) + "\n" + body + sig(n)

def noise(t):
    if R.random() < 0.2: t = t.lower()
    if R.random() < 0.15: t = t.replace("ä", "ae").replace("ö", "oe").replace("ü", "ue").replace("ß", "ss")
    if R.random() < 0.1:
        i = R.randrange(max(1, len(t) - 1)); t = t[:i] + t[i + 1:]
    return t

GEN = {"kunde": kunde, "presse": presse, "privat": privat, "massen": massen, "heikel": heikel}
def make(n_per=1200):
    out = []
    for c, g in GEN.items():
        for _ in range(n_per if c != "heikel" else n_per // 2):
            s, b = g(); out.append((noise(s), noise(b), c))
    R.shuffle(out); return out

# ---- Erweiterung: viel mehr verschiedene Formulierungen ----
KUNDE_SAETZE += [
  "unsere Wohnung ist frisch renoviert und uns fehlt noch ein großes Bild über dem Sofa.", "über dem Esstisch haben wir eine lange weiße Wand, die nach Farbe schreit.",
  "welches Werk würden Sie für einen hellen Flur empfehlen?", "wir suchen etwas Farbenfrohes für die Praxis.", "für meine Kanzlei suche ich ein ausdrucksstarkes Gemälde.",
  "ich suche ein Geschenk zum 50. Geburtstag meiner Schwester.", "zur Hochzeit unserer Freunde möchten wir ein Kunstwerk verschenken.",
  "mein Budget liegt bei etwa 2000 Euro, gibt es da etwas?", "haben Sie auch günstigere Arbeiten?", "gibt es kleinere Formate, etwa 30 mal 40?",
  "unser Unternehmen bezieht neue Büroräume und sucht Kunst für den Empfang.", "für unser Restaurant suchen wir zwei große Bilder.",
  "könnten Sie ein Bild nach unseren Farbwünschen gestalten?", "malen Sie auch Porträts nach Foto?", "wir hätten gern ein Bild mit Bezug zum Fußball.",
  "ich hatte vor einigen Tagen geschrieben und noch keine Antwort bekommen.", "kurze Nachfrage zu meiner Mail von letzter Woche.",
  "ich wollte mich nochmal wegen des Bildes melden.", "haben Sie meine Nachricht erhalten?", "ich bin weiterhin sehr interessiert.",
  "wo kann ich Ihre Arbeiten im Original sehen?", "stellen Sie demnächst wieder irgendwo aus?", "ich bin nächste Woche in Hamburg, könnte ich vorbeischauen?",
  "gibt es ein Atelier, das man besuchen kann?", "nehmen Sie an Kunstmessen teil, wo man Sie treffen kann?",
  "kann ich per PayPal bezahlen?", "ist eine Überweisung in zwei Raten möglich?", "bekomme ich eine Rechnung über den Kauf?",
  "wie wird das Bild verpackt?", "ist der Transport versichert?", "kann der Versand mit einer Spedition erfolgen?", "liefern Sie nach Österreich?",
  "die Farben auf dem Foto sind toll, wirken sie im Original genauso kräftig?", "ist das Bild auf Leinwand oder auf Papier?", "mit welcher Technik malen Sie?",
  "ist der Keilrahmen dabei?", "muss das Bild noch gerahmt werden?", "kann man das Bild auch hochkant aufhängen?",
  "perfekt, dann machen wir das so.", "super, ich bin dabei und freue mich.", "ich hätte das Bild gern, bitte melden Sie sich wegen der Details.",
  "vielen Dank, das klingt gut. Was sind die nächsten Schritte?", "alles klar, ich warte dann auf Ihre Nachricht.",
  "wir haben uns entschieden und möchten das Bild kaufen.", "darf ich fragen, ob es schon Interessenten gibt?", "ist das Bild schon vergeben?",
  "Ihre Bilder haben mich sofort berührt.", "seit ich Ihre Website gesehen habe, denke ich an das Bild.", "ich verfolge Ihre Kunst schon länger.",
  "ein Freund hat mir Ihre Website gezeigt.", "ich habe in der Zeitung von Ihrer Ausstellung gelesen und wollte nachfragen.",
]
KUNDE_BETREFF += ["Kunstwerk für unser Büro", "Wohnung", "Geschenkidee", "Nachfrage", "Kleineres Format?", "Besuch im Atelier", "Bezahlung",
                  "Wandbild", "Kaufinteresse", "Kurze Frage", "Gemälde", "Original?", "Re: Kaufanfrage", "Re: Ihr Bild"]
KUNDE_EN += ["we just moved and are looking for a large colourful painting.", "is there a smaller version available?", "I wrote last week but haven't heard back.",
             "where can I see your work in person?", "can I pay by bank transfer?", "my budget is around 3000 euros.", "great, I'll take it.",
             "could you paint something for our office?", "are the colours as vivid in real life?", "is the painting framed?"]
PRESSE_SAETZE += [
  "für die Wochenendausgabe unserer Zeitung planen wir ein Porträt über Sie.", "unser Lokalteil würde gern über Ihre Bilder berichten.",
  "wir betreiben einen kleinen Projektraum und würden Sie gern zeigen.", "unser Kunstverein plant eine Ausstellung zum Thema Sport und Kunst.",
  "wir sind ein Modelabel und können uns eine gemeinsame Kollektion vorstellen.", "eine Uhrenmarke möchte mit Ihnen eine Kampagne machen.",
  "unsere Stiftung sammelt Spenden mit einer Kunstauktion.", "für eine Benefizgala würden wir uns über ein gespendetes Werk freuen.",
  "wir produzieren ein Sportmagazin im Fernsehen und planen einen Beitrag über Sie.", "für einen YouTube-Kanal würden wir Sie gern im Atelier filmen.",
  "ich moderiere einen Podcast über Sport und Kreativität.", "für ein Buch über Fußballer nach der Karriere suche ich Gesprächspartner.",
  "dürfen wir Ihr Werk auf dem Cover unseres Magazins zeigen?", "unsere Agentur vertritt Künstler und hätte Interesse an einer Zusammenarbeit.",
  "der Verein würde Sie gern als Ehrengast zur Vernissage einladen.", "eine Hochschule fragt an, ob Sie einen Vortrag halten.",
]
PRESSE_BETREFF += ["Porträt", "Anfrage Ausstellung", "Kollektion", "Spende", "TV-Beitrag", "Buchprojekt", "Einladung", "Vortrag", "Zusammenarbeit"]
PRIVAT_SAETZE += [
  "wir feiern Freitag bei uns, bring einfach was zu trinken mit.", "Silvester sind wir bei Tante Moni, kommt ihr auch?", "die Kleine hat heute ihren ersten Zahn verloren.",
  "dein Termin beim Physio ist verschoben auf Mittwoch.", "ich hab dir einen Tisch beim Italiener reserviert.", "kannst du mir am Wochenende beim Umzug helfen?",
  "hast du meinen Schlüssel noch?", "ich schick dir gleich die Bilder vom Urlaub.", "wir fahren Ostern an die Ostsee, Lust mitzukommen?",
  "Papa hat sich das Knie verdreht, ist aber nicht schlimm.", "wann holst du das Auto aus der Werkstatt?", "danke für das Geschenk, hat mich riesig gefreut!",
  "die alten Teamkollegen treffen sich im Juni, bist du dabei?", "lass uns mal wieder telefonieren.", "hast du Lust auf Padel am Dienstag?",
  "die Hochzeitseinladung kommt per Post, merk dir schon mal den 12. August vor.", "ich hab deinen Pullover in der Wäsche gefunden.",
]
PRIVAT_GRUSS += ["Hallo ihr Lieben,", "Na du,", "Hey Bruder,", "Liebe Familie,", "Hallo Schatz,", "Hi Peter,", "Yo,"]
PRIVAT_BETREFF += ["Silvester", "Party", "Umzug", "Ostern", "Urlaub", "Physio", "Schlüssel", "Hochzeit", "Padel", "Familie"]
MASSEN += [
  ("Google Alert - Piotr Trochowski", "Neue Ergebnisse für Ihren Suchbegriff: Bericht über den Maler und ehemaligen Nationalspieler. Alert verwalten."),
  ("Ihre Bestellung bei Zalando", "Danke für Ihren Einkauf. Ihre Bestellnummer lautet {n}. Lieferung voraussichtlich am {d}."),
  ("Abschlag Januar", "Ihr monatlicher Abschlag in Höhe von {p} Euro wird zum {d} eingezogen. Ihre Stadtwerke"),
  ("Bitte bestätigen Sie Ihre Daten", "Aufgrund einer Sicherheitsüberprüfung ist Ihr Zugang eingeschränkt. Bestätigen Sie Ihre Identität über den Link."),
  ("Neue Kollektion für Künstler", "Entdecken Sie Leinwände, Acrylfarben und Pinsel zu Top-Preisen. Gratis Versand ab 50 Euro."),
  ("Wöchentliche Zusammenfassung", "Ihre Aktivitäten der letzten Woche im Überblick. Einstellungen ändern oder abbestellen."),
  ("Kontoänderung", "Ihr Passwort wurde geändert. Falls Sie das nicht waren, kontaktieren Sie den Support."),
  ("Rechnung Mobilfunk", "Ihre Mobilfunkrechnung für Dezember ist da: {p} Euro. Einsehen im Kundencenter."),
  ("Sie wurden in einem Beitrag erwähnt", "Jemand hat Sie in einem Kommentar markiert. Tippen Sie hier, um ihn anzusehen."),
  ("Ihre Paketzustellung", "Ihr Paket konnte nicht zugestellt werden. Bitte zahlen Sie 1,99 Euro Zollgebühr über diesen Link."),
  ("Termin Erinnerung", "Erinnerung: Ihr Termin morgen um 10:00 Uhr. Absagen bis 24 Stunden vorher. Automatische Nachricht, bitte nicht antworten."),
]
HEIKEL_SAETZE += [
  "beim Auspacken habe ich einen Kratzer in der Farbe entdeckt.", "der Keilrahmen ist gebrochen, so kann ich das Bild nicht behalten.",
  "das Bild wurde beim Transport beschädigt, die Ecke ist eingedrückt.", "das gelieferte Werk ist nicht das, was ich bestellt habe.",
  "ich habe schon dreimal geschrieben und niemand reagiert, das ist eine Frechheit.", "ich behalte mir rechtliche Schritte vor.",
  "mein Anwalt wird sich bei Ihnen melden.", "ich verlange die vollständige Erstattung des Kaufpreises.", "ich trete vom Vertrag zurück.",
  "auf Ihrer Seite wird ein Bild von mir gezeigt, ohne dass ich zugestimmt habe.", "Sie verletzen meine Urheberrechte.",
  "das ist eine Unverschämtheit, ich werde das öffentlich machen.", "bitte löschen Sie sofort alle meine Daten.",
]
HEIKEL_BETREFF += ["Transportschaden", "Falsches Bild", "Keine Antwort", "Rücktritt", "Datenschutz", "Rechte am Foto", "Kratzer"]
KUNDE_SAETZE += [
  "wir würden gerne eines Ihrer Bilder kaufen.", "wir würden gern ein Werk von Ihnen erwerben, wie läuft das genau ab?", "wie funktioniert der Kauf eines Bildes?",
  "ich interessiere mich für den Erwerb eines Ihrer Werke.", "mein Partner und ich sind begeistert und überlegen zu kaufen.",
  "mein Vater ist riesiger Fußballfan, ein Bild von Ihnen wäre das perfekte Geschenk.", "ich suche ein Geschenk für meinen Bruder, der Ihre Karriere verfolgt hat.",
  "was hätten Sie in der Preisklasse bis 4000 Euro?", "gibt es etwas Bezahlbares für Studenten?",
]
MASSEN += [
  ("Neue Erwähnung im Web", "Wir haben neue Seiten gefunden, die Ihren Namen enthalten. Benachrichtigungen verwalten."),
  ("Ihre tägliche Übersicht", "Heute neu für Sie: Nachrichten, Wetter und Sport. Diese E-Mail wurde automatisch versendet."),
]
HEIKEL_SAETZE += [
  "da sich niemand meldet, werde ich andere Maßnahmen ergreifen.", "ich setze Ihnen hiermit eine letzte Frist.", "ich werde das nicht länger hinnehmen.",
]
