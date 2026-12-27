import type { Dict } from "./fr";

const it: Dict = {
  meta: {
    title: "Creazione siti web per attività da 799\u00a0€ | Enzo",
    description: "Siti web su misura per negozi, artigiani e professionisti: veloci, chiari, pronti in 1-3 settimane. Da 799\u00a0€, preventivo gratuito entro 48 ore.",
    locale: "it_IT",
  },
  pages: {
    work: {
      title: "Esempi di siti web: ristorante, salone, negozio | Enzo",
      description: "18 siti da visitare su computer e telefono: ristorante, macelleria, parrucchiere, negozio, piscine. Un cliente reale, un software e 16 demo.",
    },
    method: {
      title: "Metodo | Enzo, sviluppatore web",
      description: "Come nasce il suo sito: un confronto, da 1 a 3 settimane di creazione, una messa online accompagnata. E cosa preparare.",
    },
    pricing: {
      title: "Quanto costa un sito web? Prezzi chiari da 799\u00a0€ | Enzo",
      description: "Prezzi di un sito web: Essenziale da 799\u00a0€, su misura da 990\u00a0€, negozio online da 2\u00a0490\u00a0€. Hosting e dominio: 30\u00a0€/mese.",
    },
    notFound: {
      title: "Pagina non trovata | enzo.dev",
      description: "Questa pagina non esiste.",
    },
  },
  home: {
    pricingLead: "Tre formule, prezzi chiari. Il preventivo è gratuito.",
  },
  skip: "Vai al contenuto",
  nav: {
    homeLabel: "enzo.dev, home",
    home: "Home",
    work: "Progetti",
    pricing: "Tariffe",
    cta: "Richiedere il mio sito",
    menu: "Menu",
    language: "Lingua",
    toLight: "Passa al tema chiaro",
    toDark: "Passa al tema scuro",
  },
  tryit: {
    lead: "Scriva il nome della sua attività: il suo sito appare.",
    job: "Il suo mestiere",
    nav: [
      "Home",
      "Prenota",
      "Dove siamo",
    ],
    jobs: [
      {
        name: "Ristorante",
        verb: "Prenota",
        act: "Prenota un tavolo",
        line: "Cucina di mercato, a pranzo e a cena.",
        items: [
          "Pesce del giorno",
          "Da condividere",
          "Brunch",
        ],
      },
      {
        name: "Parrucchiere",
        verb: "Prenota",
        act: "Prendi appuntamento",
        line: "Taglio, colore e tutto il tempo che serve.",
        items: [
          "Taglio",
          "Raccolto",
          "Ricci",
        ],
      },
      {
        name: "Macelleria",
        verb: "Ordina",
        act: "Ordina per domani",
        line: "Carni scelte, tagliate davanti a lei.",
        items: [
          "Costata",
          "Entrecôte",
          "Spiedini",
        ],
      },
      {
        name: "Ortofrutta",
        verb: "Ordina",
        act: "Prepara il cesto",
        line: "Raccolto ieri, da lei oggi.",
        items: [
          "Fragole",
          "Pomodori",
          "Carote",
        ],
      },
    ],
    note: "Un'anteprima. Il suo sarà disegnato per lei, con le sue foto.",
    see: "Vedi il codice",
    hide: "Nascondi il codice",
    map: {
      walk: "a piedi",
      from: "Punto di partenza",
      move: "Sposta il punto di partenza",
      off: "Impossibile caricare la mappa.",
    },
    book: {
      day: "Giorno",
      hour: "Ora",
      done: "Prenotato.",
      hint: "Dimostrazione: non viene inviato nulla.",
    },
  },
  viewer: {
    close: "Chiudi",
    desk: "Computer",
    phone: "Telefono",
    like: "Vorrei un sito nello spirito del suo esempio «{x}».",
    open: "Provare",
  },
  withdraw: {
    link: "Recedere dal contratto",
    title: "Recedere dal contratto.",
    sub: "Se è un privato, ha 14 giorni per ripensarci, senza motivazione.",
    name: "Il suo nome",
    email: "La sua e-mail",
    ref: "Numero d'ordine o di preventivo",
    refHint: "Per esempio C-00012, nell'e-mail di conferma.",
    next: "Controlla la richiesta",
    check: "È tutto corretto?",
    statement: "Recedo dal contratto {x}.",
    confirm: "Conferma il recesso",
    edit: "Modifica",
    okT: "Registrato.",
    okS: "Il suo recesso è stato ricevuto il {x}.",
    mailed: "Una conferma di ricezione viene inviata a {x}.",
    keep: "Conservi uno screenshot di questa pagina come prova.",
    err: "Controlli i tre campi e riprovi.",
    mail: "Scrivere il recesso via e-mail",
  },
  pay: {
    track: "Seguire il mio sito",
    restS: "Ho ricevuto il Suo pagamento di {x}. Grazie!",
    find: "Mostra il mio preventivo",
    quoteNo: "Il numero inizia con D-. È nell'e-mail del preventivo.",
    unknown: "Questo numero di preventivo non esiste. Lo controlli o mi scriva.",
    closed: "Questo preventivo non è più valido. Mi scriva e ne preparo un altro.",
    already: "Già pagato. Non le verrà addebitato due volte.",
    until: "Valido fino al {x}",
    test: "Modalità di prova: nessuna carta viene addebitata.",
    order: "Ordine {x}",
    processing: "Il pagamento è in fase di conferma. Le scrivo appena è confermato.",
    failed: "Il pagamento non è andato a buon fine. Può riprovare.",
    retry: "Riprova",
    unsure: "Ora non riesco a verificare il pagamento. Non paghi due volte: ricarichi la pagina o mi scriva.",
    refunded: "Questo ordine è stato rimborsato.",
    slow: "Troppi tentativi. Attenda qualche minuto.",
    title: "Pagare il preventivo.",
    ref: "Numero del preventivo",
    amount: "Importo da pagare",
    accept: "Accetto le condizioni di vendita",
    pay: "Paga {x}",
    mail: "Ricevere il link di pagamento",
    mailInfo: "Si apre la sua e-mail, già scritta. Le rispondo con un link di pagamento sicuro.",
    mailBody: "Vorrei pagare {x} per: {y}. Può inviarmi il link di pagamento?",
    secure: "Carta bancaria, sulla pagina sicura di Stripe. Non vedo mai il suo numero.",
    collected: "Pagamento incassato da Impérial Boutique per conto di Enzo.",
    doneT: "Prenotato.",
    doneS: "Ho ricevuto il suo pagamento di {x}. Le scrivo entro 48 ore.",
    wait: "Verifico il pagamento…",
    err: "Il pagamento non si è aperto. Nulla è stato addebitato. Riprovi o mi scriva.",
    withdraw: "Privati: 14 giorni per ripensarci.",
    meta: "Pagare online",
  },
  simple: {
    steps: [
      [
        "Lei risponde",
        "Domande facili, con immagini. È gratis.",
      ],
      [
        "Le do un prezzo",
        "Entro 48 ore. Lei dice sì o no.",
      ],
      [
        "Creo il suo sito",
        "Da 1 a 3 settimane. Lei guarda, sistemiamo.",
      ],
    ],
    next: "Successivo",
    needs: [
      "Presentare la mia attività",
      "Distinguermi",
      "Vendere o prenotare online",
    ],
    careS: "Indirizzo web, hosting, aggiornamenti.",
  },
  hero: {
    name: "Enzo",
    role: "Sviluppatore web",
    title: "Siti web che le portano clienti.",
    sub: "Per negozi, artigiani e professionisti. Progetto, programmo e pubblico il suo sito, dall'inizio alla fine.",
    price: "Da 799\u00a0€ · pronto in 1-3 settimane",
    based: "Francia · da remoto",
    reply: "Risposta entro 48 ore",
  },
  work: {
    real: "Progetti reali",
    demos: "Siti di esempio",
    demosLead: "Queste attività non esistono, ma i loro siti funzionano davvero. Entri come un cliente.",
    filterAll: "Tutti",
    lead: "Un cliente reale, un software proprio e sedici demo. Ogni progetto è etichettato per quello che è.",
    kinds: {
      client: "Cliente reale",
      soft: "Software proprio",
      demo: "Demo · attività immaginaria",
    },
    pizza: {
      type: "Sito vetrina · pizzeria",
      text: "Pizzeria tradizionale da asporto a Saint-Paul-Trois-Châteaux: menù completo, orari, recensioni e ordine al telefono con un tocco.",
    },
    inProgress: "Progetto in corso",
    leos: {
      type: "Sito vetrina · formazione export",
      text: "Sito per un formatore e consulente export Francia–Germania: formazioni su misura, metodo, recensioni e prenotazione di un primo colloquio gratuito. Disponibile in sei lingue.",
      role: "Design, codice, 6 lingue, pubblicazione",
      gain: "Un'offerta chiara in pochi secondi e una chiamata gratuita da prenotare.",
    },
    title: "Progetti",
    example: "Esempio fittizio",
    all: "Tutti i progetti",
    items: [
      {
        type: "Software per Windows",
        text: "Software ideato e sviluppato da me per ottimizzare un PC Windows: pulizia, monitoraggio, driver, privacy e IA locale.",
        role: "Ideazione e sviluppo dall'inizio alla fine",
        gain: "Un solo strumento per pulire, monitorare e regolare un PC Windows.",
      },
      {
        type: "Sito vetrina · caffè-bar",
        text: "Un caffè-bar di paese immaginario: la pagina cambia con l'ora, caffè al mattino, piatto del giorno a mezzogiorno, aperitivo la sera. Menù completo e prenotazione di un tavolo in terrazza.",
        role: "Direzione artistica e codice",
        gain: "Menù, orari e pulsante di chiamata visibili subito.",
      },
      {
        type: "Sito vetrina · parrucchiere",
        text: "Un salone di parrucchiere immaginario: una grande eclissi in apertura, prezzi leggibili a colpo d'occhio e una prenotazione in cui la luna si riempie a ogni passo.",
        role: "Direzione artistica e codice",
        gain: "Servizio, giorno, ora: l'appuntamento si prende in tre clic.",
      },
      {
        type: "E-commerce · bevanda · 3D",
        text: "Un marchio di bibite immaginario in quattro pagine: otto gusti, una lattina 3D che ruota allo scroll, un negozio e una confezione da comporre.",
        role: "Direzione artistica, immagini 3D e codice",
        gain: "Il prodotto in 3D al centro della pagina fa venire voglia di comprarlo.",
      },
      {
        type: "E-commerce · abbigliamento · 3D",
        text: "Un marchio di abbigliamento immaginario: una t-shirt 3D da far girare e cambiare colore, un negozio completo e una guida alla taglia.",
        role: "Direzione artistica, immagini 3D e codice",
        gain: "Vedere il capo da ogni angolo e in ogni colore prima di comprare.",
      },
      {
        type: "Sito vetrina · macelleria",
        text: "Macelleria di paese: il banco in foto, i tagli del manzo disegnati a gesso con un'idea di piatto per ognuno, e ordine online con scontrino e orario di ritiro.",
        role: "Direzione artistica, illustrazione, codice",
        gain: "I clienti scelgono il taglio e prenotano la cassetta senza telefonare.",
      },
      {
        type: "Sito vetrina · fruttivendolo",
        text: "Fruttivendolo di quartiere: grandi foto di mercato, cosa è di stagione mese per mese, i produttori con i chilometri e un negozio che avvisa quando un prodotto è fuori stagione.",
        role: "Illustrazione, design, codice",
        gain: "Si vede cosa è di stagione e si prenota la cassetta in due clic.",
      },
      {
        type: "Sito vetrina · piscine",
        text: "Costruttore di piscine: vera acqua 3D che si increspa sotto il dito e un simulatore che disegna la vasca e calcola il prezzo dal vivo secondo forma, misure e opzioni.",
        role: "Shader d'acqua WebGL, simulatore, codice",
        gain: "Un prezzo credibile in 30 secondi e richieste di preventivo già qualificate.",
      },
      {
        type: "Sito vetrina · orologeria",
        text: "Una casa di orologi immaginaria: l'orologio si smonta pezzo per pezzo con lo scroll, si segue la sua fabbricazione, si compone il proprio e si sfoglia la collezione.",
        role: "Direzione artistica, immagini 3D e codice",
        gain: "Il prodotto si maneggia come in negozio, ancora prima dell'appuntamento.",
      },
      {
        type: "Radio locale",
        text: "Radio associativa: un vero suono generato nel browser, un ago da far scorrere da una stazione all'altra e una pagina il cui cielo passa dal mattino alla notte con il palinsesto.",
        role: "Sintesi audio, design, codice",
        gain: "Ascolti prima di leggere e sai cosa va in onda adesso.",
      },
      {
        type: "Galleria · mostra",
        text: "Una mostra immaginaria di dieci quadri di pubblico dominio: si cammina lungo la parete come al museo, si guarda con la lente, si confrontano le dimensioni reali e si sceglie l'immagine del biglietto.",
        role: "Direzione artistica, impaginazione, codice",
        gain: "Una mostra che invoglia a prenotare, con la fonte di ogni immagine citata.",
      },
      {
        type: "Palestra di arrampicata",
        text: "Palestra di arrampicata: una corda scende lungo la pagina di presa in presa, una parete le cui vie si accendono al tocco, prezzi in grande e una prova da prenotare online.",
        role: "Illustrazione animata, design, codice",
        gain: "In dieci secondi sai quale via fa per te e quanto costa la prima sessione.",
      },
      {
        type: "E-commerce · catalogo · arredamento",
        text: "Negozio di mobili e oggetti colorati: 81 prodotti in sette reparti, filtri per colore e prezzo, ricerca istantanea, schede prodotto, preferiti e carrello.",
        role: "Direzione artistica, catalogo, design, codice",
        gain: "Ognuno trova in fretta ciò che gli piace e riempie il carrello senza lasciare la pagina.",
      },
      {
        type: "Agenzia di viaggi",
        text: "Un'agenzia di viaggi vista dal finestrino: all'apertura scorre un'intera giornata, poi sei destinazioni in vero 3D da sorvolare liberamente, con il mouse o con il dito.",
        role: "Motore 3D, design, codice",
        gain: "Si visita il luogo prima di prenotare, e il prezzo segue la città e il mese scelti.",
      },
      {
        type: "E-commerce · oggetti per la casa",
        text: "Negozio di stoviglie e oggetti per la casa: si tira il cordino della veneziana, il sole entra nella stanza in 3D e tutto il sito passa dalla notte al giorno. 14 oggetti, schede prodotto, carrello e ordine senza account.",
        role: "Scena 3D, foto, design, codice",
        gain: "Data di consegna e totale sono noti prima di pagare, e l'ordine sta in una sola pagina.",
      },
      {
        type: "Negozio · illuminazione",
        text: "Una lampada in vetro in una stanza 3D: si tira la catenella, che si muove come una corda reale, e la luce cambia tutta la stanza. Tre vetri, due decori, vista esplosa, laboratorio animato e carrello dimostrativo.",
        role: "Modellazione 3D, luce, direzione artistica, codice",
        gain: "Ci si immagina già la lampada in casa prima ancora di vedere il prezzo.",
      },
      {
        type: "Hotel sottomarino",
        text: "Un hotel immaginario in fondo al mare: scorrendo, una capsula scende dalla cima di un fiordo fino alle camere davanti alla barriera, poi si prenota la notte.",
        role: "Mondo 3D, direzione artistica, codice",
        gain: "Il visitatore vive l'arrivo in hotel prima di scegliere la camera.",
      },
    ],
    cats: [
      "Mangiare e bere",
      "Negozi",
      "Servizi",
      "Tempo libero",
    ],
    more: "Vedi gli altri {x}",
  },
  method: {
    title: "Come funziona",
  },
  offers: {
    noteLabel: "Che cosa significa «su preventivo»?",
    title: "Tariffe",
    from: "da",
    popular: "Consigliato",
    onQuote: "Su preventivo",
    more: "Negozio online da {x}. Applicazione o SaaS da {y}.",
    note: "«Su preventivo» non significa più caro: in base alle sue esigenze, il prezzo può essere inferiore o superiore. Per scendere sotto i 799\u00a0€ con un sito più breve, mi serve il suo stile già definito: font, colori e forme che preferisce, in PDF o in qualsiasi altra forma. Altrimenti si tratta di direzione artistica, inclusa a partire dall'offerta omonima. Un negozio online o un'applicazione richiede più lavoro e parte da un prezzo più alto.",
    items: [
      {
        name: "Essenziale",
        price: "799\u00a0€",
        text: "Un sito vetrina professionale, chiaro e veloce, per essere trovati e contattati facilmente. Meno pagine? Il prezzo può essere inferiore, se mi fornisce la sua identità visiva.",
        features: [
          "Sito di una pagina o fino a 5 sezioni",
          "Adatto a cellulare, tablet e computer",
          "Posizionamento di base su Google",
          "Modulo o pulsanti di contatto",
          "Messa online assistita",
        ],
      },
      {
        name: "Direzione artistica",
        price: "990\u00a0€",
        text: "Un'identità visiva unica e animazioni curate, per un sito che le somigli davvero.",
        features: [
          "Direzione artistica completa",
          "Animazioni su misura",
          "Sito con più pagine",
          "Testi pensati per convincere",
          "Tutto ciò che include l'Essenziale",
        ],
      },
      {
        name: "Realizzazione completa",
        price: "",
        text: "App, strumento su misura, negozio o esperienza interattiva: costruiamo il suo progetto dall'inizio alla fine.",
        features: [
          "Capitolato personalizzato",
          "Funzionalità su misura",
          "Pagamento online, prenotazioni…",
          "Assistenza dall'inizio alla fine",
        ],
      },
    ],
  },
  care: {
    label: "Opzionale",
    name: "Pacchetto Serenità",
    price: "30\u00a0€",
    period: "/ mese",
    text: "Mi occupo di tutta la parte tecnica perché il suo sito resti online, veloce e sicuro. Lei si concentra sulla sua attività.",
    features: [
      "Nome di dominio standard a suo nome (.fr, .com…, fino a 20\u00a0€ l'anno): le appartiene legalmente",
      "Hosting veloce e sicuro (HTTPS)",
      "Certificato SSL e aggiornamenti di sicurezza",
      "Backup del suo sito",
      "Un unico interlocutore in caso di problemi",
    ],
  },
  about: {
    title: "Uno sviluppatore, non un'agenzia.",
    text: "Mi chiamo Enzo. Rispondo di persona a ogni messaggio e resto disponibile dopo la messa online.",
  },
  faq: {
    title: "Domande frequenti",
    items: [
      {
        q: "Il nome di dominio è sempre incluso?",
        a: "Con il Pacchetto Serenità è incluso un nome di dominio standard (.fr, .com…) fino a 20\u00a0€ l'anno. Per un dominio premium più costoso, viene fatturata solo la differenza, previo accordo.",
      },
      {
        q: "Qualcuno può copiare il mio sito mentre viene creato?",
        a: "No. Finché non è pubblicato, il suo sito resta privato e protetto da password: solo lei e io abbiamo accesso.",
      },
      {
        q: "Che cos'è il «vibe coding»?",
        a: "È un modo di sviluppare con l'aiuto di strumenti di intelligenza artificiale: descrivo con precisione ciò che voglio, l'IA mi aiuta a scrivere il codice più velocemente, e io rileggo, testo e correggo ogni riga. Il risultato: un sito su misura, consegnato più in fretta e a un prezzo più accessibile, senza rinunciare alla qualità.",
      },
      {
        q: "Quanto tempo serve per creare il mio sito?",
        a: "In genere da 1 a 3 settimane per un sito Essenziale, a seconda della rapidità degli scambi e dei contenuti (testi, foto). I progetti su preventivo hanno un calendario definito insieme.",
      },
      {
        q: "Come funziona il pagamento?",
        a: "Viene richiesto un acconto all'avvio del progetto e il saldo alla consegna. Il metodo di pagamento è indicato nel preventivo.",
      },
      {
        q: "Il mio progetto è piccolo: può costare meno di 799\u00a0€?",
        a: "Sì. Richieda un preventivo: se la sua esigenza è semplice (una pagina, un aggiornamento, un restyling leggero), il prezzo può essere inferiore all'offerta Essenziale.",
      },
      {
        q: "Non ho testi né foto, è un problema?",
        a: "Per niente. La aiuto a scrivere testi chiari e posso usare immagini libere da diritti adatte alla sua attività.",
      },
      {
        q: "Potrò modificare il mio sito dopo la consegna?",
        a: "Sì. Le modifiche richieste durante il progetto sono incluse e resto disponibile anche dopo per evoluzioni e manutenzione.",
      },
      {
        q: "Lavora da remoto?",
        a: "Sì, tutto si svolge da remoto (e-mail, videochiamata). Posso lavorare con clienti in tutta la Francia e in Europa.",
      },
      {
        q: "Il nome a dominio mi appartiene?",
        a: "Sì. Con il Pacchetto Serenità, il nome a dominio è registrato a suo nome: le appartiene legalmente. Mi occupo soltanto della parte tecnica (hosting, sicurezza, aggiornamenti).",
      },
      {
        q: "Come creo il mio account?",
        a: "Tocchi «Il mio account», poi inserisca un nome, un indirizzo e-mail e una password. È gratuito e senza impegno. Lì ritrova la Sua richiesta, i nostri messaggi e l'avanzamento del sito, su tutti i Suoi dispositivi.",
      },
      {
        q: "Come elimino il mio account?",
        a: "Apra «Il mio account», tocchi «Elimina il mio account» e confermi con la password. La Sua foto, le Sue richieste, i nostri messaggi e i Suoi file vengono cancellati subito. Un ordine già pagato viene conservato, come prova dell'acquisto.",
      },
      {
        q: "Come Le scrivo e invio le mie foto?",
        a: "In «Il mio account», apra «Messaggi». Può scrivere o inviare foto, video, documenti o un messaggio vocale. Rispondo entro 48 ore.",
      },
    ],
  },
  contact: {
    title: "Parliamo del suo progetto.",
    named: "Parliamo di {x}.",
  },
  form: {
    fail: "L'invio non è riuscito. Il testo è conservato: riprovi o usi la sua e-mail.",
    hello: "Buongiorno Enzo,",
    bye: "Grazie e a presto,",
    mailed: "Una conferma è in arrivo a {x}.",
  },
  endCta: {
    text: "Ha un progetto in mente?",
  },
  footer: {
    track: "Il mio account",
    tagline: "Siti web veloci e su misura.",
    legal: "Note legali",
    privacy: "Privacy",
    terms: "Condizioni di vendita",
    cookies: "Gestisci i cookie",
    top: "Torna su",
  },
  cookies: {
    title: "Mi aiuti a migliorare questo sito",
    text: "Con il suo consenso, seguo la sua visita su questo sito: che cosa legge e tocca, e quando. Senza nome, senza pubblicità, senza rivendita.",
    accept: "Accetta tutto",
    reject: "Rifiuta tutto",
    customize: "Personalizza",
    save: "Salva le mie scelte",
    necessary: "Essenziali",
    necessaryDesc: "Memorizzano la sua lingua, il suo tema e le sue scelte sui cookie. Sempre attivi.",
    analytics: "Misurazione del pubblico",
    analyticsDesc: "Pagine, clic, tempo trascorso, ora, difficoltà incontrate, città approssimativa, sito di provenienza e ritorno sul sito. Senza nome, senza pubblicità, senza rivendita.",
    more: "Scopri di più",
  },
  notFound: {
    title: "Questa pagina non esiste (ancora).",
    text: "Il link potrebbe essere errato, oppure la pagina è stata spostata. Torni alla home per ripartire col piede giusto.",
    back: "Torna alla home",
  },
  legalPage: {
    back: "Torna alla home",
    updated: "Ultimo aggiornamento: 25 novembre 2026",
    fallback: "Questa pagina legale è disponibile in francese e inglese; prevale la versione francese.",
  },
  desk: {
    room: {
      title: "La sua area clienti.",
      tabs: [
        [
          "Seguire",
          "Vede a che punto è il suo sito."
        ],
        [
          "Scegliere",
          "Le mostro delle bozze, lei tiene quella che preferisce."
        ],
        [
          "Scrivere",
          "Messaggi, foto e documenti nello stesso posto."
        ]
      ],
      go: "Creare il mio account",
      now: "Sto creando il suo sito",
      nowS: "Monto le pagine con i suoi testi e le sue immagini.",
      line: [
        "Info",
        "Schemi",
        "Creazione",
        "Il suo parere",
        "Online"
      ],
      mock: "Bozza {x}",
      chat: [
        "Buongiorno Enzo, ecco le mie foto.",
        "Grazie, sono molto belle. Le inserisco e le mostro il risultato.",
        "Perfetto, non vedo l'ora."
      ],
      note: "Un esempio di ciò che vedrà."
    },
    speed: {
      title: "Da lei, questo sito è apparso in",
      time: "{x} secondi",
      text: "Misurato proprio ora, sul suo computer. Creo il suo sito con la stessa cura."
    },
    compare: {
      title: "Confrontare le formule",
      yes: "Compreso",
      no: "Non compreso",
      rows: [
        [
          "Pagine",
          "Una pagina, fino a 5 sezioni",
          "Più pagine",
          "Secondo il progetto"
        ],
        [
          "Telefono, tablet e computer",
          "+",
          "+",
          "+"
        ],
        [
          "Basi per Google",
          "+",
          "+",
          "+"
        ],
        [
          "Stile creato per lei",
          "-",
          "+",
          "Secondo preventivo"
        ],
        [
          "Animazioni su misura",
          "-",
          "+",
          "Secondo preventivo"
        ],
        [
          "Pagamento e prenotazione online",
          "-",
          "-",
          "+"
        ],
        [
          "Indirizzo e hosting",
          "{x}, facoltativo",
          "{x}, facoltativo",
          "Nel preventivo"
        ]
      ]
    }
  },
  formula: {
    more: "Vedi i dettagli",
    whoT: "Fa per Lei se",
    incT: "Cosa è compreso",
    notT: "Cosa non è compreso",
    likeT: "In questo stile",
    otherT: "Le altre formule",
    items: [
      {
        title: "Sito vetrina per negozi da 799\u00a0€ | Enzo",
        desc: "Un sito chiaro e veloce per negozi e artigiani: fino a 5 sezioni, adatto al telefono, pronto in 1-3 settimane. Da 799\u00a0€.",
        h1: "Un sito chiaro, presto online.",
        lead: "Orari, prezzi, foto e un pulsante per contattarLa: quello che un cliente cerca prima di venire.",
        who: [
          "Non ha ancora un sito.",
          "Al telefono Le chiedono sempre le stesse cose.",
          "Vuole fare in fretta, senza complicazioni.",
        ],
        inc: [
          "Servizi, prezzi, foto, recensioni, indicazioni: una sezione per argomento, in una sola pagina.",
          "Verificato su tutti e tre prima della consegna.",
          "Titolo, descrizione, velocità e testi: le basi perché Google capisca la Sua pagina.",
          "Un cliente La chiama o Le scrive con un tocco.",
          "Pubblico il sito con Lei e controllo che tutto funzioni.",
        ],
        not: [
          "Pagamento e prenotazione online: è la Realizzazione completa.",
          "Hosting e dominio: 30\u00a0€ al mese, facoltativi.",
        ],
      },
      {
        title: "Sito su misura con identità visiva da 990\u00a0€ | Enzo",
        desc: "Un sito di più pagine con una propria direzione artistica: colori, caratteri, immagini e animazioni scelti per la Sua attività. Da 990\u00a0€.",
        h1: "Un sito che non si confonde.",
        lead: "Uno stile scelto per la Sua attività, e per nessun'altra.",
        who: [
          "Il Suo settore ha molti concorrenti.",
          "Il sito attuale non La rappresenta più.",
          "Il Suo mestiere merita più di un modello già pronto.",
        ],
        inc: [
          "Colori, caratteri, immagini, impaginazione: Le mostro la direzione prima di programmare.",
          "Movimenti brevi che guidano lo sguardo, senza rallentare la pagina.",
          "Una pagina per argomento: servizi, lavori, contatti…",
          "La aiuto a dire con chiarezza cosa fa e perché sceglierLa.",
          "Telefono, basi per Google, contatti e messa online.",
        ],
        not: [
          "Pagamento e prenotazione online: è la Realizzazione completa.",
          "Hosting e dominio: 30\u00a0€ al mese, facoltativi.",
        ],
      },
      {
        title: "Negozio online, prenotazioni, strumenti su misura | Enzo",
        desc: "Vendita online, appuntamenti, calcolatore o software: un progetto sviluppato per la Sua attività, con preventivo gratuito.",
        h1: "Vendere, prenotare, risparmiare tempo.",
        lead: "Il Suo sito non si limita a presentare: riceve ordini e appuntamenti, o fa funzionare uno strumento solo per Lei.",
        who: [
          "Vuole vendere o incassare online.",
          "Passa troppo tempo ad annotare appuntamenti.",
          "Lo strumento che Le serve non esiste ancora.",
        ],
        inc: [
          "Scriviamo insieme cosa deve fare il sito, prima di parlare di prezzo.",
          "Catalogo, calcolatore, area clienti, software: programmo ciò di cui ha bisogno.",
          "Pagamento con carta tramite un fornitore sicuro, calendario degli appuntamenti.",
          "Un solo interlocutore, dalla prima idea alla messa online.",
        ],
        not: [
          "Le commissioni del servizio di pagamento, trattenute su ogni vendita.",
          "Hosting e dominio, quotati nel preventivo.",
        ],
      },
    ],
  },
};

export default it;
