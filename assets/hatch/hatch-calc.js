/*
 * Hatch date calculator.
 *
 * Species data mirrors the Hatch Day app (hatch_day/lib/domain/species.dart):
 * forced-air targets, day 0 = the day the eggs go in.
 *
 * Mount: <div id="hatch-calc"></div> on a page whose <html lang> is en, pt, de, es, fr, it, nl, pl, cs, tr or id.
 */
(() => {
  const SPECIES = [
    { id: "chicken", days: 21, lockdown: 18, candle: [7, 14], temp: 37.5, rhSet: [45, 50], rhLock: [65, 70] },
    { id: "duck", days: 28, lockdown: 25, candle: [7, 14, 21], temp: 37.5, rhSet: [50, 55], rhLock: [65, 75], cool: 10 },
    { id: "muscovy", days: 35, lockdown: 32, candle: [7, 14, 21, 28], temp: 37.5, rhSet: [50, 55], rhLock: [65, 75], cool: 10 },
    { id: "goose", days: 30, lockdown: 27, candle: [7, 14, 21], temp: 37.4, rhSet: [50, 55], rhLock: [70, 75], cool: 10 },
    { id: "turkey", days: 28, lockdown: 25, candle: [7, 14, 21], temp: 37.5, rhSet: [50, 55], rhLock: [65, 70] },
    { id: "quail", days: 17, lockdown: 14, candle: [7], temp: 37.5, rhSet: [45, 50], rhLock: [65, 70] },
    { id: "bobwhite", days: 23, lockdown: 20, candle: [7, 14], temp: 37.5, rhSet: [45, 50], rhLock: [65, 70] },
    { id: "guinea", days: 27, lockdown: 24, candle: [7, 14, 21], temp: 37.5, rhSet: [45, 55], rhLock: [65, 70] },
    { id: "pheasant", days: 24, lockdown: 21, candle: [7, 14], temp: 37.5, rhSet: [45, 50], rhLock: [65, 70] },
    { id: "partridge", days: 23, lockdown: 20, candle: [7, 14], temp: 37.5, rhSet: [45, 50], rhLock: [65, 70] },
    { id: "peafowl", days: 28, lockdown: 25, candle: [7, 14, 21], temp: 37.5, rhSet: [50, 55], rhLock: [65, 70] }
  ];

  /* Days after hatch day that still count as the hatch window (same as the app). */
  const GRACE = 2;

  const T = {
    en: {
      locale: "en-US",
      species: {
        chicken: "Chicken", duck: "Duck", muscovy: "Muscovy duck", goose: "Goose",
        turkey: "Turkey", quail: "Coturnix quail", bobwhite: "Bobwhite quail",
        guinea: "Guinea fowl", pheasant: "Pheasant", partridge: "Partridge (chukar)", peafowl: "Peafowl"
      },
      modeSet: "I set my eggs on", modeDue: "I want chicks on",
      fSpecies: "Species", fSetDate: "Date the eggs went in", fDueDate: "Date you want chicks", fUnits: "Units",
      hatchDay: "Hatch day", setOn: "Set your eggs on",
      daysWord: n => (n === 1 ? "1 day" : `${n} days`),
      summary: (sp, n) => `${sp}: ${n} days of incubation.`,
      today: (d, n) => `Today is day ${d} of ${n}.`,
      future: n => `The eggs go in ${n === 1 ? "tomorrow" : `in ${n} days`}.`,
      hatching: d => `Hatching now (day ${d}). Most chicks hatch within 48 hours of the first pip.`,
      past: "This hatch window has passed. Candle unhatched eggs before you discard them.",
      tTemp: "Temperature (forced air)", tStill: "Still air (top of eggs)",
      tRhSet: l => `Humidity, day 0–${l - 1}`, tRhLock: l => `Humidity from day ${l}`,
      day: d => `Day ${d}`,
      setT: "Set the eggs", setS: "Let them warm up slowly. Start turning today.",
      turnT: "Turn 3–5 times a day", turnS: "Always an odd number, so the egg rests on alternating sides overnight. Automatic turners do this for you.",
      candleT: "Candle the eggs", candle1S: "Look for veins and a dark spot. Remove clear (infertile) eggs and eggs with a blood ring.",
      candleNS: "Remove eggs that have stopped developing. The air cell should be growing.",
      coolT: "Start daily cooling and misting", coolS: "Once a day until lockdown: cool the eggs for 10–15 minutes and mist them with lukewarm water.",
      lockT: "Lockdown: stop turning", lockS: (a, b) => `Raise humidity to ${a}–${b} % and keep the lid shut until the hatch is over.`,
      hatchT: "Hatch day", hatchS: "Leave the chicks in until they are dry and fluffy.",
      endT: "End of the hatch window", endS: "Most viable eggs have hatched by now.",
      ics: "Add to calendar", print: "Print", copy: "Copy link", copied: "Link copied.",
      icsDone: "Calendar file downloaded. Open it to add the dates.",
      calPrefix: sp => `${sp} hatch: `
    },
    pt: {
      locale: "pt-BR",
      species: {
        chicken: "Galinha", duck: "Pato", muscovy: "Pato-do-mato", goose: "Ganso",
        turkey: "Peru", quail: "Codorna japonesa", bobwhite: "Codorna bobwhite",
        guinea: "Galinha-d'angola", pheasant: "Faisão", partridge: "Perdiz (chukar)", peafowl: "Pavão"
      },
      modeSet: "Coloquei os ovos em", modeDue: "Quero pintinhos em",
      fSpecies: "Espécie", fSetDate: "Data em que os ovos entraram", fDueDate: "Data em que quer os pintinhos", fUnits: "Unidade",
      hatchDay: "Dia do nascimento", setOn: "Coloque os ovos em",
      daysWord: n => (n === 1 ? "1 dia" : `${n} dias`),
      summary: (sp, n) => `${sp}: ${n} dias de incubação.`,
      today: (d, n) => `Hoje é o dia ${d} de ${n}.`,
      future: n => `Os ovos entram ${n === 1 ? "amanhã" : `daqui a ${n} dias`}.`,
      hatching: d => `Nascendo agora (dia ${d}). A maioria dos pintinhos nasce até 48 horas depois da primeira bicada.`,
      past: "A janela de nascimento já passou. Faça a ovoscopia dos ovos que não nasceram antes de descartá-los.",
      tTemp: "Temperatura (com ventilador)", tStill: "Sem ventilador (topo dos ovos)",
      tRhSet: l => `Umidade, dia 0–${l - 1}`, tRhLock: l => `Umidade a partir do dia ${l}`,
      day: d => `Dia ${d}`,
      setT: "Colocar os ovos", setS: "Deixe-os aquecer devagar. A viragem começa hoje.",
      turnT: "Virar 3 a 5 vezes por dia", turnS: "Sempre um número ímpar, para o ovo descansar em lados alternados à noite. A viragem automática faz isso por você.",
      candleT: "Ovoscopia", candle1S: "Procure vasos e um ponto escuro. Retire ovos claros (inférteis) e ovos com anel de sangue.",
      candleNS: "Retire os ovos que pararam de se desenvolver. A câmara de ar deve estar crescendo.",
      coolT: "Começar a resfriar e borrifar", coolS: "Uma vez por dia até o travamento: resfrie os ovos por 10–15 minutos e borrife com água morna.",
      lockT: "Travamento: parar de virar", lockS: (a, b) => `Aumente a umidade para ${a}–${b} % e não abra a tampa até o fim do nascimento.`,
      hatchT: "Dia do nascimento", hatchS: "Deixe os pintinhos dentro até secarem e ficarem fofos.",
      endT: "Fim da janela de nascimento", endS: "A maioria dos ovos viáveis já nasceu.",
      ics: "Adicionar à agenda", print: "Imprimir", copy: "Copiar link", copied: "Link copiado.",
      icsDone: "Arquivo de agenda baixado. Abra-o para adicionar as datas.",
      calPrefix: sp => `Chocagem ${sp}: `
    },
    de: {
      locale: "de-DE",
      species: {
        chicken: "Huhn", duck: "Ente", muscovy: "Warzenente", goose: "Gans",
        turkey: "Pute", quail: "Japanwachtel", bobwhite: "Virginiawachtel",
        guinea: "Perlhuhn", pheasant: "Fasan", partridge: "Rebhuhn (Chukar)", peafowl: "Pfau"
      },
      modeSet: "Eier eingelegt am", modeDue: "Küken gewünscht am",
      fSpecies: "Art", fSetDate: "Tag des Einlegens", fDueDate: "Gewünschter Schlupftag", fUnits: "Einheit",
      hatchDay: "Schlupftag", setOn: "Eier einlegen am",
      daysWord: n => (n === 1 ? "1 Tag" : `${n} Tage`),
      summary: (sp, n) => `${sp}: ${n} Bruttage.`,
      today: (d, n) => `Heute ist Bruttag ${d} von ${n}.`,
      future: n => `Die Eier kommen ${n === 1 ? "morgen" : `in ${n} Tagen`} in den Brüter.`,
      hatching: d => `Schlupf läuft (Tag ${d}). Die meisten Küken schlüpfen innerhalb von 48 Stunden nach dem ersten Anpicken.`,
      past: "Das Schlupffenster ist vorbei. Nicht geschlüpfte Eier vor dem Entsorgen schieren.",
      tTemp: "Temperatur (Motorbrüter)", tStill: "Flächenbrüter (Eioberseite)",
      tRhSet: l => `Luftfeuchte, Tag 0–${l - 1}`, tRhLock: l => `Luftfeuchte ab Tag ${l}`,
      day: d => `Tag ${d}`,
      setT: "Eier einlegen", setS: "Langsam anwärmen lassen. Ab heute wenden.",
      turnT: "3–5-mal täglich wenden", turnS: "Immer eine ungerade Anzahl, damit das Ei nachts abwechselnd auf beiden Seiten liegt. Wendeautomaten übernehmen das.",
      candleT: "Schieren", candle1S: "Achte auf Adern und einen dunklen Punkt. Klare (unbefruchtete) Eier und Eier mit Blutring entfernen.",
      candleNS: "Eier entfernen, die sich nicht weiterentwickelt haben. Die Luftblase sollte wachsen.",
      coolT: "Tägliches Kühlen und Besprühen beginnt", coolS: "Einmal täglich bis zur Schlupfruhe: Eier 10–15 Minuten abkühlen lassen und mit lauwarmem Wasser besprühen.",
      lockT: "Schlupfruhe: nicht mehr wenden", lockS: (a, b) => `Luftfeuchte auf ${a}–${b} % erhöhen und den Deckel bis zum Ende des Schlupfs geschlossen lassen.`,
      hatchT: "Schlupftag", hatchS: "Küken im Brüter lassen, bis sie trocken und flauschig sind.",
      endT: "Ende des Schlupffensters", endS: "Die meisten lebensfähigen Eier sind jetzt geschlüpft.",
      ics: "In Kalender eintragen", print: "Drucken", copy: "Link kopieren", copied: "Link kopiert.",
      icsDone: "Kalenderdatei heruntergeladen. Öffne sie, um die Termine einzutragen.",
      calPrefix: sp => `Brut ${sp}: `
    },
    es: {
      locale: "es-ES",
      species: {
        chicken: "Gallina", duck: "Pato", muscovy: "Pato criollo", goose: "Oca",
        turkey: "Pavo", quail: "Codorniz japonesa", bobwhite: "Codorniz cotuí",
        guinea: "Gallina de Guinea", pheasant: "Faisán", partridge: "Perdiz (chukar)", peafowl: "Pavo real"
      },
      modeSet: "Puse los huevos el", modeDue: "Quiero pollitos el",
      fSpecies: "Especie", fSetDate: "Fecha en que entraron los huevos", fDueDate: "Fecha en que quieres los pollitos", fUnits: "Unidades",
      hatchDay: "Día de eclosión", setOn: "Pon los huevos el",
      daysWord: n => (n === 1 ? "1 día" : `${n} días`),
      summary: (sp, n) => `${sp}: ${n} días de incubación.`,
      today: (d, n) => `Hoy es el día ${d} de ${n}.`,
      future: n => `Los huevos entran ${n === 1 ? "mañana" : `dentro de ${n} días`}.`,
      hatching: d => `Eclosión en curso (día ${d}). La mayoría de los pollitos nacen en las 48 horas siguientes al primer picado.`,
      past: "Esta ventana de eclosión ya ha pasado. Ovoscopia los huevos sin eclosionar antes de desecharlos.",
      tTemp: "Temperatura (aire forzado)", tStill: "Aire quieto (parte superior del huevo)",
      tRhSet: l => `Humedad, días 0–${l - 1}`, tRhLock: l => `Humedad desde el día ${l}`,
      day: d => `Día ${d}`,
      setT: "Pon los huevos", setS: "Deja que se calienten despacio. Empieza a voltearlos hoy.",
      turnT: "Voltea 3–5 veces al día", turnS: "Siempre un número impar, para que el huevo pase cada noche sobre un lado distinto. Los volteadores automáticos lo hacen por ti.",
      candleT: "Ovoscopia", candle1S: "Busca venas y un punto oscuro. Retira los huevos claros (infértiles) y los que tengan un anillo de sangre.",
      candleNS: "Retira los huevos que han dejado de desarrollarse. La cámara de aire debería crecer.",
      coolT: "Empieza a enfriar y pulverizar a diario", coolS: "Una vez al día hasta el bloqueo: deja enfriar los huevos 10–15 minutos y pulverízalos con agua tibia.",
      lockT: "Bloqueo: deja de voltear", lockS: (a, b) => `Sube la humedad al ${a}–${b} % y no abras la tapa hasta que termine la eclosión.`,
      hatchT: "Día de eclosión", hatchS: "Deja los pollitos dentro hasta que estén secos y esponjosos.",
      endT: "Fin de la ventana de eclosión", endS: "La mayoría de los huevos viables ya han eclosionado.",
      ics: "Añadir al calendario", print: "Imprimir", copy: "Copiar enlace", copied: "Enlace copiado.",
      icsDone: "Archivo de calendario descargado. Ábrelo para añadir las fechas.",
      calPrefix: sp => `Incubación de ${sp}: `
    },
    fr: {
      locale: "fr-FR",
      species: {
        chicken: "Poule", duck: "Canard", muscovy: "Canard de Barbarie", goose: "Oie",
        turkey: "Dinde", quail: "Caille japonaise", bobwhite: "Colin de Virginie",
        guinea: "Pintade", pheasant: "Faisan", partridge: "Perdrix (choukar)", peafowl: "Paon"
      },
      modeSet: "J'ai mis mes œufs le", modeDue: "Je veux des poussins le",
      fSpecies: "Espèce", fSetDate: "Date de mise en incubation", fDueDate: "Date souhaitée pour les poussins", fUnits: "Unités",
      hatchDay: "Jour d'éclosion", setOn: "Mettez vos œufs le",
      daysWord: n => (n === 1 ? "1 jour" : `${n} jours`),
      summary: (sp, n) => `${sp} : ${n} jours d'incubation.`,
      today: (d, n) => `Aujourd'hui, c'est le jour ${d} sur ${n}.`,
      future: n => `Les œufs entrent en incubation ${n === 1 ? "demain" : `dans ${n} jours`}.`,
      hatching: d => `Éclosion en cours (jour ${d}). La plupart des poussins éclosent dans les 48 heures qui suivent le premier bêchage.`,
      past: "Cette période d'éclosion est passée. Mirez les œufs non éclos avant de les jeter.",
      tTemp: "Température (air pulsé)", tStill: "Air calme (haut des œufs)",
      tRhSet: l => `Humidité, jours 0–${l - 1}`, tRhLock: l => `Humidité à partir du jour ${l}`,
      day: d => `Jour ${d}`,
      setT: "Mettre les œufs", setS: "Laissez-les se réchauffer lentement. Commencez à les retourner aujourd'hui.",
      turnT: "Retourner 3 à 5 fois par jour", turnS: "Toujours un nombre impair, pour que l'œuf ne passe pas deux nuits de suite sur le même côté. Les retourneurs automatiques le font pour vous.",
      candleT: "Mirer les œufs", candle1S: "Cherchez des vaisseaux et un point sombre. Retirez les œufs clairs (non fécondés) et ceux qui présentent un anneau de sang.",
      candleNS: "Retirez les œufs qui ne se développent plus. La chambre à air doit grandir.",
      coolT: "Début du refroidissement et de la brumisation quotidiens", coolS: "Une fois par jour jusqu'au blocage : laissez refroidir les œufs 10 à 15 minutes et brumisez-les à l'eau tiède.",
      lockT: "Blocage : arrêter de retourner", lockS: (a, b) => `Montez l'humidité à ${a}–${b} % et gardez le couvercle fermé jusqu'à la fin de l'éclosion.`,
      hatchT: "Jour d'éclosion", hatchS: "Laissez les poussins dans l'incubateur jusqu'à ce qu'ils soient secs et duveteux.",
      endT: "Fin de la période d'éclosion", endS: "La plupart des œufs viables ont éclos à ce stade.",
      ics: "Ajouter au calendrier", print: "Imprimer", copy: "Copier le lien", copied: "Lien copié.",
      icsDone: "Fichier calendrier téléchargé. Ouvrez-le pour ajouter les dates.",
      calPrefix: sp => `Éclosion ${sp} : `
    },
    it: {
      locale: "it-IT",
      species: {
        chicken: "Gallina", duck: "Anatra", muscovy: "Anatra muta", goose: "Oca",
        turkey: "Tacchino", quail: "Quaglia giapponese", bobwhite: "Colino della Virginia",
        guinea: "Faraona", pheasant: "Fagiano", partridge: "Pernice (chukar)", peafowl: "Pavone"
      },
      modeSet: "Ho messo le uova il", modeDue: "Voglio i pulcini il",
      fSpecies: "Specie", fSetDate: "Data di inizio incubazione", fDueDate: "Data in cui vuoi i pulcini", fUnits: "Unità",
      hatchDay: "Giorno della schiusa", setOn: "Metti le uova il",
      daysWord: n => (n === 1 ? "1 giorno" : `${n} giorni`),
      summary: (sp, n) => `${sp}: ${n} giorni di incubazione.`,
      today: (d, n) => `Oggi è il giorno ${d} di ${n}.`,
      future: n => `Le uova entrano in incubatrice ${n === 1 ? "domani" : `tra ${n} giorni`}.`,
      hatching: d => `Schiusa in corso (giorno ${d}). La maggior parte dei pulcini nasce entro 48 ore dal primo becchettamento.`,
      past: "Questa finestra di schiusa è passata. Speratura delle uova non schiuse prima di eliminarle.",
      tTemp: "Temperatura (ventilata)", tStill: "Statica (sopra le uova)",
      tRhSet: l => `Umidità, giorni 0–${l - 1}`, tRhLock: l => `Umidità dal giorno ${l}`,
      day: d => `Giorno ${d}`,
      setT: "Metti le uova", setS: "Lasciale riscaldare lentamente. Inizia a girarle oggi.",
      turnT: "Gira 3–5 volte al giorno", turnS: "Sempre un numero dispari, così l'uovo passa le notti alternando i lati. Le incubatrici con girauova automatico lo fanno per te.",
      candleT: "Speratura", candle1S: "Cerca i vasi sanguigni e un punto scuro. Togli le uova chiare (non fecondate) e quelle con un anello di sangue.",
      candleNS: "Togli le uova che hanno smesso di svilupparsi. La camera d'aria dovrebbe crescere.",
      coolT: "Inizia il raffreddamento e la nebulizzazione giornalieri", coolS: "Una volta al giorno fino al blocco: lascia raffreddare le uova per 10–15 minuti e nebulizzale con acqua tiepida.",
      lockT: "Blocco: smetti di girare", lockS: (a, b) => `Porta l'umidità al ${a}–${b} % e tieni il coperchio chiuso fino alla fine della schiusa.`,
      hatchT: "Giorno della schiusa", hatchS: "Lascia i pulcini dentro finché sono asciutti e soffici.",
      endT: "Fine della finestra di schiusa", endS: "A questo punto la maggior parte delle uova vitali si è schiusa.",
      ics: "Aggiungi al calendario", print: "Stampa", copy: "Copia link", copied: "Link copiato.",
      icsDone: "File del calendario scaricato. Aprilo per aggiungere le date.",
      calPrefix: sp => `Schiusa ${sp}: `
    },
    nl: {
      locale: "nl-NL",
      species: {
        chicken: "Kip", duck: "Eend", muscovy: "Muskuseend", goose: "Gans",
        turkey: "Kalkoen", quail: "Japanse kwartel", bobwhite: "Boomkwartel",
        guinea: "Parelhoen", pheasant: "Fazant", partridge: "Patrijs (chukar)", peafowl: "Pauw"
      },
      modeSet: "Ik heb de eieren ingelegd op", modeDue: "Ik wil kuikens op",
      fSpecies: "Soort", fSetDate: "Datum van inleggen", fDueDate: "Gewenste uitkomstdatum", fUnits: "Eenheden",
      hatchDay: "Uitkomstdag", setOn: "Leg de eieren in op",
      daysWord: n => (n === 1 ? "1 dag" : `${n} dagen`),
      summary: (sp, n) => `${sp}: ${n} broeddagen.`,
      today: (d, n) => `Vandaag is dag ${d} van ${n}.`,
      future: n => `De eieren gaan ${n === 1 ? "morgen" : `over ${n} dagen`} in de broedmachine.`,
      hatching: d => `Uitkomst bezig (dag ${d}). De meeste kuikens komen binnen 48 uur na het eerste pikken uit.`,
      past: "Deze uitkomstperiode is voorbij. Schouw niet-uitgekomen eieren voordat je ze weggooit.",
      tTemp: "Temperatuur (geforceerde lucht)", tStill: "Stilstaande lucht (bovenkant ei)",
      tRhSet: l => `Luchtvochtigheid, dag 0–${l - 1}`, tRhLock: l => `Luchtvochtigheid vanaf dag ${l}`,
      day: d => `Dag ${d}`,
      setT: "Eieren inleggen", setS: "Laat ze langzaam opwarmen. Begin vandaag met keren.",
      turnT: "3–5 keer per dag keren", turnS: "Altijd een oneven aantal, zodat het ei 's nachts afwisselend op een andere kant ligt. Automatische keerders doen dit voor je.",
      candleT: "Schouwen", candle1S: "Let op adertjes en een donkere stip. Haal heldere (onbevruchte) eieren en eieren met een bloedring eruit.",
      candleNS: "Haal eieren eruit die niet verder ontwikkelen. De luchtkamer hoort te groeien.",
      coolT: "Begin met dagelijks koelen en besproeien", coolS: "Eén keer per dag tot de lockdown: laat de eieren 10–15 minuten afkoelen en besproei ze met lauw water.",
      lockT: "Lockdown: stop met keren", lockS: (a, b) => `Verhoog de luchtvochtigheid naar ${a}–${b} % en houd het deksel dicht tot de uitkomst voorbij is.`,
      hatchT: "Uitkomstdag", hatchS: "Laat de kuikens erin tot ze droog en pluizig zijn.",
      endT: "Einde van de uitkomstperiode", endS: "De meeste levensvatbare eieren zijn nu uitgekomen.",
      ics: "Toevoegen aan agenda", print: "Afdrukken", copy: "Link kopiëren", copied: "Link gekopieerd.",
      icsDone: "Agendabestand gedownload. Open het om de datums toe te voegen.",
      calPrefix: sp => `Broed ${sp}: `
    },
    pl: {
      locale: "pl-PL",
      species: {
        chicken: "Kura", duck: "Kaczka", muscovy: "Kaczka piżmowa", goose: "Gęś",
        turkey: "Indyk", quail: "Przepiórka japońska", bobwhite: "Przepiórka wirginijska",
        guinea: "Perliczka", pheasant: "Bażant", partridge: "Kuropatwa (góropatwa azjatycka)", peafowl: "Paw"
      },
      modeSet: "Od daty włożenia jaj", modeDue: "Od daty wylęgu",
      fSpecies: "Gatunek", fSetDate: "Data włożenia jaj", fDueDate: "Data, na kiedy chcesz pisklęta", fUnits: "Jednostki",
      hatchDay: "Dzień wylęgu", setOn: "Włóż jaja",
      daysWord: n => (n === 1 ? "1 dzień" : `${n} dni`),
      summary: (sp, n) => `${sp}: ${n} dni inkubacji.`,
      today: (d, n) => `Dziś jest dzień ${d} z ${n}.`,
      future: n => `Jaja trafią do inkubatora ${n === 1 ? "jutro" : `za ${n} dni`}.`,
      hatching: d => `Trwa wylęg (dzień ${d}). Większość piskląt wykluwa się w ciągu 48 godzin od pierwszego nadziobania.`,
      past: "To okno wylęgu już minęło. Prześwietl niewyklute jaja, zanim je wyrzucisz.",
      tTemp: "Temperatura (wymuszony obieg)", tStill: "Bez wentylatora (góra jaj)",
      tRhSet: l => `Wilgotność, dni 0–${l - 1}`, tRhLock: l => `Wilgotność od dnia ${l}`,
      day: d => `Dzień ${d}`,
      setT: "Włóż jaja", setS: "Pozwól im powoli się nagrzać. Od dziś zacznij je obracać.",
      turnT: "Obracaj 3–5 razy dziennie", turnS: "Zawsze nieparzystą liczbę razy, żeby jajo każdej nocy leżało na innym boku. Automatyczne obracarki robią to za ciebie.",
      candleT: "Prześwietlanie jaj", candle1S: "Szukaj naczyń krwionośnych i ciemnej plamki. Usuń jaja czyste (niezapłodnione) i jaja z pierścieniem krwi.",
      candleNS: "Usuń jaja, które przestały się rozwijać. Komora powietrzna powinna rosnąć.",
      coolT: "Zacznij codzienne schładzanie i zraszanie", coolS: "Raz dziennie aż do zamknięcia: schładzaj jaja przez 10–15 minut i zraszaj je letnią wodą.",
      lockT: "Zamknięcie: przestań obracać", lockS: (a, b) => `Podnieś wilgotność do ${a}–${b} % i nie otwieraj pokrywy do końca wylęgu.`,
      hatchT: "Dzień wylęgu", hatchS: "Zostaw pisklęta w środku, aż będą suche i puszyste.",
      endT: "Koniec okna wylęgu", endS: "Większość żywotnych jaj już się wykluła.",
      ics: "Dodaj do kalendarza", print: "Drukuj", copy: "Kopiuj link", copied: "Link skopiowany.",
      icsDone: "Pobrano plik kalendarza. Otwórz go, aby dodać daty.",
      calPrefix: sp => `Wylęg – ${sp}: `
    },
    cs: {
      locale: "cs-CZ",
      species: {
        chicken: "Slepice", duck: "Kachna", muscovy: "Pižmovka", goose: "Husa",
        turkey: "Krůta", quail: "Křepelka japonská", bobwhite: "Křepelka virginská",
        guinea: "Perlička", pheasant: "Bažant", partridge: "Orebice (horská)", peafowl: "Páv"
      },
      modeSet: "Od data založení", modeDue: "Od data líhnutí",
      fSpecies: "Druh", fSetDate: "Datum založení vajec", fDueDate: "Kdy chcete mít kuřata", fUnits: "Jednotky",
      hatchDay: "Den líhnutí", setOn: "Založte vejce",
      daysWord: n => (n === 1 ? "1 den" : n >= 2 && n <= 4 ? `${n} dny` : `${n} dní`),
      summary: (sp, n) => `${sp}: ${n} dní inkubace.`,
      today: (d, n) => `Dnes je ${d}. den z ${n}.`,
      future: n => `Vejce jdou do líhně ${n === 1 ? "zítra" : `za ${n} ${n >= 2 && n <= 4 ? "dny" : "dní"}`}.`,
      hatching: d => `Líhnutí probíhá (${d}. den). Většina kuřat se vylíhne do 48 hodin od prvního naklovnutí.`,
      past: "Toto okno líhnutí už skončilo. Nevylíhnutá vejce před vyhozením prosvěťte.",
      tTemp: "Teplota (s ventilátorem)", tStill: "Bez ventilátoru (horní strana vajec)",
      tRhSet: l => `Vlhkost, dny 0–${l - 1}`, tRhLock: l => `Vlhkost od ${l}. dne`,
      day: d => `${d}. den`,
      setT: "Založte vejce", setS: "Nechte je pomalu prohřát. Ode dneška je začněte obracet.",
      turnT: "Obracejte 3–5krát denně", turnS: "Vždy lichý počet, aby vejce každou noc leželo na jiné straně. Automatické obracení to udělá za vás.",
      candleT: "Prosvěcování", candle1S: "Hledejte cévy a tmavou skvrnu. Vyřaďte čirá (neoplozená) vejce a vejce s krevním prstencem.",
      candleNS: "Vyřaďte vejce, která přestala růst. Vzduchová bublina by se měla zvětšovat.",
      coolT: "Začněte denní chlazení a rosení", coolS: "Jednou denně až do klidové fáze: vejce 10–15 minut chlaďte a postříkejte je vlažnou vodou.",
      lockT: "Klidová fáze: přestaňte obracet", lockS: (a, b) => `Zvyšte vlhkost na ${a}–${b} % a víko nechte zavřené až do konce líhnutí.`,
      hatchT: "Den líhnutí", hatchS: "Nechte kuřata uvnitř, dokud nejsou suchá a načechraná.",
      endT: "Konec okna líhnutí", endS: "Většina životaschopných vajec se už vylíhla.",
      ics: "Přidat do kalendáře", print: "Tisk", copy: "Kopírovat odkaz", copied: "Odkaz zkopírován.",
      icsDone: "Soubor kalendáře stažen. Otevřete ho a data se přidají.",
      calPrefix: sp => `Líhnutí – ${sp}: `
    },
    tr: {
      locale: "tr-TR",
      species: {
        chicken: "Tavuk", duck: "Ördek", muscovy: "Muscovy ördeği", goose: "Kaz",
        turkey: "Hindi", quail: "Japon bıldırcını", bobwhite: "Virginia bıldırcını",
        guinea: "Beç tavuğu", pheasant: "Sülün", partridge: "Keklik (çukar)", peafowl: "Tavus kuşu"
      },
      modeSet: "Yumurtaları koyduğum tarih", modeDue: "Civciv istediğim tarih",
      fSpecies: "Tür", fSetDate: "Yumurtaların konduğu tarih", fDueDate: "Civciv istediğin tarih", fUnits: "Birimler",
      hatchDay: "Çıkış günü", setOn: "Yumurtaları koyma tarihi",
      daysWord: n => `${n} gün`,
      summary: (sp, n) => `${sp}: ${n} günlük kuluçka.`,
      today: (d, n) => `Bugün ${n} günün ${d}. günü.`,
      future: n => `Yumurtalar ${n === 1 ? "yarın" : `${n} gün sonra`} makineye giriyor.`,
      hatching: d => `Çıkış sürüyor (${d}. gün). Civcivlerin çoğu ilk gagalamadan sonraki 48 saat içinde çıkar.`,
      past: "Bu çıkış dönemi geçti. Çıkmayan yumurtaları atmadan önce ışığa tutup kontrol et.",
      tTemp: "Sıcaklık (fanlı)", tStill: "Fansız (yumurtanın üstü)",
      tRhSet: l => `Nem, 0–${l - 1}. günler`, tRhLock: l => `${l}. günden itibaren nem`,
      day: d => `${d}. gün`,
      setT: "Yumurtaları koy", setS: "Yavaşça ısınmalarını bekle. Bugün çevirmeye başla.",
      turnT: "Günde 3–5 kez çevir", turnS: "Her zaman tek sayıda çevir; böylece yumurta geceleri sırayla farklı yüzü üzerinde durur. Otomatik çeviriciler bunu senin yerine yapar.",
      candleT: "Işığa tutma kontrolü", candle1S: "Damarlara ve koyu bir noktaya bak. Berrak (döllenmemiş) yumurtaları ve kan halkası olanları çıkar.",
      candleNS: "Gelişimi duran yumurtaları çıkar. Hava boşluğu büyüyor olmalı.",
      coolT: "Günlük soğutma ve nemlendirmeye başla", coolS: "Kilitlemeye kadar günde bir kez: yumurtaları 10–15 dakika soğut ve ılık suyla püskürt.",
      lockT: "Kilitleme: çevirmeyi bırak", lockS: (a, b) => `Nemi %${a}–${b} seviyesine çıkar ve çıkış bitene kadar kapağı açma.`,
      hatchT: "Çıkış günü", hatchS: "Civcivleri kuruyup kabarana kadar makinede bırak.",
      endT: "Çıkış döneminin sonu", endS: "Sağlıklı yumurtaların çoğu artık çıkmış olur.",
      ics: "Takvime ekle", print: "Yazdır", copy: "Bağlantıyı kopyala", copied: "Bağlantı kopyalandı.",
      icsDone: "Takvim dosyası indirildi. Tarihleri eklemek için aç.",
      calPrefix: sp => `${sp} kuluçkası: `
    },
    id: {
      locale: "id-ID",
      species: {
        chicken: "Ayam", duck: "Bebek", muscovy: "Entok", goose: "Angsa",
        turkey: "Kalkun", quail: "Puyuh Jepang", bobwhite: "Puyuh bobwhite",
        guinea: "Ayam mutiara", pheasant: "Kuau", partridge: "Ayam hutan chukar", peafowl: "Merak"
      },
      modeSet: "Saya memasukkan telur pada", modeDue: "Saya ingin anak ayam pada",
      fSpecies: "Jenis", fSetDate: "Tanggal telur dimasukkan", fDueDate: "Tanggal kamu ingin anak ayam", fUnits: "Satuan",
      hatchDay: "Hari menetas", setOn: "Masukkan telur pada",
      daysWord: n => `${n} hari`,
      summary: (sp, n) => `${sp}: ${n} hari inkubasi.`,
      today: (d, n) => `Hari ini hari ke-${d} dari ${n}.`,
      future: n => `Telur masuk mesin tetas ${n === 1 ? "besok" : `${n} hari lagi`}.`,
      hatching: d => `Sedang menetas (hari ke-${d}). Sebagian besar anak ayam menetas dalam 48 jam setelah patukan pertama.`,
      past: "Masa menetas ini sudah lewat. Teropong telur yang belum menetas sebelum dibuang.",
      tTemp: "Suhu (dengan kipas)", tStill: "Tanpa kipas (bagian atas telur)",
      tRhSet: l => `Kelembapan, hari 0–${l - 1}`, tRhLock: l => `Kelembapan mulai hari ke-${l}`,
      day: d => `Hari ke-${d}`,
      setT: "Masukkan telur", setS: "Biarkan telur menghangat perlahan. Mulai bolak-balik hari ini.",
      turnT: "Bolak-balik 3–5 kali sehari", turnS: "Selalu dalam jumlah ganjil, agar telur bergantian sisi setiap malam. Pemutar otomatis melakukannya untukmu.",
      candleT: "Teropong telur", candle1S: "Cari pembuluh darah dan titik gelap. Buang telur yang bening (tidak dibuahi) dan telur dengan cincin darah.",
      candleNS: "Buang telur yang berhenti berkembang. Rongga udaranya seharusnya membesar.",
      coolT: "Mulai pendinginan dan penyemprotan harian", coolS: "Sekali sehari sampai lockdown: dinginkan telur 10–15 menit dan semprot dengan air hangat kuku.",
      lockT: "Lockdown: berhenti membalik", lockS: (a, b) => `Naikkan kelembapan ke ${a}–${b} % dan jangan buka tutupnya sampai penetasan selesai.`,
      hatchT: "Hari menetas", hatchS: "Biarkan anak ayam di dalam sampai kering dan mengembang bulunya.",
      endT: "Akhir masa menetas", endS: "Sebagian besar telur yang hidup sudah menetas.",
      ics: "Tambahkan ke kalender", print: "Cetak", copy: "Salin tautan", copied: "Tautan disalin.",
      icsDone: "File kalender sudah diunduh. Buka untuk menambahkan tanggalnya.",
      calPrefix: sp => `Penetasan ${sp}: `
    }

  };

  const host = document.getElementById("hatch-calc");
  if (!host) return;

  const lang = (document.documentElement.lang || "en").slice(0, 2);
  const t = T[lang] || T.en;
  const useF = t === T.en && /^en-US/i.test(navigator.language || "");

  /* ---------- dates: whole calendar days in UTC, so DST never shifts a day ---------- */

  const DAY = 86400000;
  const todayUtc = () => {
    const n = new Date();
    return Date.UTC(n.getFullYear(), n.getMonth(), n.getDate());
  };
  const parse = v => {
    const m = /^(\d{4})-(\d{2})-(\d{2})$/.exec(v || "");
    return m ? Date.UTC(+m[1], +m[2] - 1, +m[3]) : null;
  };
  const iso = ms => new Date(ms).toISOString().slice(0, 10);
  const fmt = new Intl.DateTimeFormat(t.locale, {
    weekday: "short", day: "numeric", month: "short", year: "numeric", timeZone: "UTC"
  });
  const fmtLong = new Intl.DateTimeFormat(t.locale, {
    weekday: "long", day: "numeric", month: "long", year: "numeric", timeZone: "UTC"
  });
  const show = ms => fmt.format(new Date(ms));

  const esc = s => String(s).replace(/[&<>"']/g, c => ({ "&": "&amp;", "<": "&lt;", ">": "&gt;", '"': "&quot;", "'": "&#39;" }[c]));

  const store = {
    get(k) { try { return localStorage.getItem(k); } catch (e) { return null; } },
    set(k, v) { try { localStorage.setItem(k, v); } catch (e) { /* private mode */ } }
  };

  /* ---------- form ---------- */

  const params = new URLSearchParams(location.search);
  const initialSpecies = params.get("species") || store.get("hatchcalc.species") || host.dataset.species || "chicken";
  const initialMode = params.get("mode") === "due" ? "due" : "set";
  const initialDate = parse(params.get("date")) != null ? params.get("date") : iso(todayUtc());

  host.classList.add("calc");
  host.innerHTML = `
    <div class="calc-mode" role="radiogroup">
      <label><input type="radio" name="mode" value="set"><span>${esc(t.modeSet)}</span></label>
      <label><input type="radio" name="mode" value="due"><span>${esc(t.modeDue)}</span></label>
    </div>
    <div class="calc-fields">
      <label class="field">${esc(t.fSpecies)}
        <select name="species">
          ${SPECIES.map(s => `<option value="${s.id}">${esc(t.species[s.id])} (${esc(t.daysWord(s.days))})</option>`).join("")}
        </select>
      </label>
      <label class="field"><span data-date-label></span>
        <input type="date" name="date" required>
      </label>
      <label class="field">${esc(t.fUnits)}
        <select name="units">
          <option value="c">°C</option>
          <option value="f">°F</option>
        </select>
      </label>
    </div>
    <div class="calc-result" aria-live="polite"></div>
  `;

  const $ = sel => host.querySelector(sel);
  const speciesSel = $('select[name="species"]');
  const dateIn = $('input[name="date"]');
  const unitsSel = $('select[name="units"]');
  const out = $(".calc-result");

  speciesSel.value = SPECIES.some(s => s.id === initialSpecies) ? initialSpecies : "chicken";
  host.querySelector(`input[name="mode"][value="${initialMode}"]`).checked = true;
  dateIn.value = initialDate;
  unitsSel.value = store.get("hatchcalc.units") || (useF ? "f" : "c");

  const num1 = new Intl.NumberFormat(t.locale, { minimumFractionDigits: 1, maximumFractionDigits: 1 });
  const temp = c => (unitsSel.value === "f" ? `${num1.format(c * 9 / 5 + 32)} °F` : `${num1.format(c)} °C`);

  /* ---------- schedule ---------- */

  function schedule(sp, setMs) {
    const at = d => setMs + d * DAY;
    const rows = [{ day: 0, title: t.setT, sub: t.setS }];
    rows.push({ day: 1, to: sp.lockdown - 1, title: t.turnT, sub: t.turnS, range: true });
    sp.candle.forEach((d, i) => rows.push({ day: d, title: t.candleT, sub: i === 0 ? t.candle1S : t.candleNS }));
    if (sp.cool) rows.push({ day: sp.cool, title: t.coolT, sub: t.coolS });
    rows.push({ day: sp.lockdown, title: t.lockT, sub: t.lockS(sp.rhLock[0], sp.rhLock[1]) });
    rows.push({ day: sp.days, title: t.hatchT, sub: t.hatchS, key: true });
    rows.push({ day: sp.days + GRACE, title: t.endT, sub: t.endS });
    rows.sort((a, b) => a.day - b.day || (a.range ? 1 : 0) - (b.range ? 1 : 0));
    return rows.map(r => ({ ...r, ms: at(r.day), endMs: r.range ? at(r.to) : null }));
  }

  let current = null;

  function render() {
    const sp = SPECIES.find(s => s.id === speciesSel.value) || SPECIES[0];
    const mode = host.querySelector('input[name="mode"]:checked').value;
    $("[data-date-label]").textContent = mode === "set" ? t.fSetDate : t.fDueDate;

    const picked = parse(dateIn.value);
    if (picked == null) {
      out.innerHTML = "";
      return;
    }

    const setMs = mode === "set" ? picked : picked - sp.days * DAY;
    const hatchMs = setMs + sp.days * DAY;
    const now = todayUtc();
    const dayNow = Math.round((now - setMs) / DAY);
    const rows = schedule(sp, setMs);
    current = { sp, rows };

    let status;
    if (dayNow < 0) status = t.future(-dayNow);
    else if (dayNow < sp.days) status = t.today(dayNow, sp.days);
    else if (dayNow <= sp.days + GRACE) status = t.hatching(dayNow);
    else status = t.past;

    const pct = Math.max(0, Math.min(100, (dayNow / sp.days) * 100));
    const heroLabel = mode === "set" ? t.hatchDay : t.setOn;
    const heroMs = mode === "set" ? hatchMs : setMs;

    out.innerHTML = `
      <div class="result-hero">
        <span class="label">${esc(heroLabel)}</span>
        <span class="date">${esc(fmtLong.format(new Date(heroMs)))}</span>
      </div>
      <p class="result-sub">${esc(t.summary(t.species[sp.id], sp.days))} ${esc(status)}</p>
      <div class="progress" aria-hidden="true"><div style="width:${pct.toFixed(1)}%"></div></div>

      <div class="targets">
        <div class="target"><div class="k">${esc(t.tTemp)}</div><div class="v">${esc(temp(sp.temp))}</div>
          <div class="k">${esc(t.tStill)}: ${esc(temp(sp.temp + 1))}</div></div>
        <div class="target"><div class="k">${esc(t.tRhSet(sp.lockdown))}</div><div class="v">${sp.rhSet[0]}–${sp.rhSet[1]} %</div></div>
        <div class="target"><div class="k">${esc(t.tRhLock(sp.lockdown))}</div><div class="v">${sp.rhLock[0]}–${sp.rhLock[1]} %</div></div>
      </div>

      <ol class="timeline">
        ${rows.map(r => {
          const last = r.range ? r.to : r.day;
          const cls = last < dayNow ? "past" : (r.day <= dayNow && dayNow <= last ? "today" : "");
          const dayTxt = r.range ? `${r.day}–${r.to}` : String(r.day);
          const when = r.range ? `${show(r.ms)} – ${show(r.endMs)}` : show(r.ms);
          return `
            <li class="${cls}">
              <span class="day">${esc(t.day(dayTxt))}</span>
              <span class="what">${esc(r.title)}<small>${esc(r.sub)}</small></span>
              <span class="when">${esc(when)}</span>
            </li>`;
        }).join("")}
      </ol>

      <div class="calc-actions">
        <button class="btn" type="button" data-act="ics">${esc(t.ics)}</button>
        <button class="btn ghost" type="button" data-act="print">${esc(t.print)}</button>
        <button class="btn ghost" type="button" data-act="copy">${esc(t.copy)}</button>
      </div>
      <p class="calc-status" role="status"></p>
    `;

    const q = new URLSearchParams({ species: sp.id, date: dateIn.value });
    if (mode === "due") q.set("mode", "due");
    try { history.replaceState(null, "", `${location.pathname}?${q}`); } catch (e) { /* file:// */ }
    store.set("hatchcalc.species", sp.id);
    store.set("hatchcalc.units", unitsSel.value);
  }

  /* ---------- calendar file ---------- */

  function icsFile() {
    const { sp, rows } = current;
    const stamp = new Date().toISOString().replace(/[-:]/g, "").replace(/\.\d+/, "");
    const d = ms => iso(ms).replace(/-/g, "");
    const clean = s => s.replace(/[\\;,]/g, m => "\\" + m).replace(/\n/g, "\\n");
    const prefix = t.calPrefix(t.species[sp.id]);
    const lines = ["BEGIN:VCALENDAR", "VERSION:2.0", "PRODID:-//MintWave Studio//Hatch date calculator//EN", "CALSCALE:GREGORIAN"];
    /* One event per milestone; the daily turning period would only clutter the calendar. */
    rows.forEach((r, i) => {
      if (r.range) return;
      const end = r.ms + DAY;
      lines.push(
        "BEGIN:VEVENT",
        `UID:${d(rows[0].ms)}-${sp.id}-${i}@mintwavestudio.com`,
        `DTSTAMP:${stamp}`,
        `DTSTART;VALUE=DATE:${d(r.ms)}`,
        `DTEND;VALUE=DATE:${d(end)}`,
        `SUMMARY:${clean(prefix + r.title + " (" + t.day(r.day) + ")")}`,
        `DESCRIPTION:${clean(r.sub)}`,
        "TRANSP:TRANSPARENT",
        "END:VEVENT"
      );
    });
    lines.push("END:VCALENDAR");
    return lines.join("\r\n") + "\r\n";
  }

  host.addEventListener("click", e => {
    const act = e.target.closest("[data-act]")?.dataset.act;
    if (!act || !current) return;
    const status = $(".calc-status");

    if (act === "print") window.print();

    if (act === "ics") {
      const blob = new Blob([icsFile()], { type: "text/calendar" });
      const a = document.createElement("a");
      a.href = URL.createObjectURL(blob);
      a.download = `hatch-${current.sp.id}-${iso(current.rows[0].ms)}.ics`;
      document.body.appendChild(a);
      a.click();
      a.remove();
      setTimeout(() => URL.revokeObjectURL(a.href), 1000);
      status.textContent = t.icsDone;
    }

    if (act === "copy") {
      const done = () => { status.textContent = t.copied; };
      if (navigator.clipboard) navigator.clipboard.writeText(location.href).then(done, () => {});
    }
  });

  host.addEventListener("change", render);
  host.addEventListener("input", e => { if (e.target === dateIn) render(); });
  render();
})();
