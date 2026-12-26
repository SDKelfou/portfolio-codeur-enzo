import { config, pagePath } from "./config.js";
import { siteLink } from "./link.js";

/* E-mails envoyés aux clients, dans leur langue. Les alertes d'Enzo restent en français. */
const W = {
  fr: {
    rest: "Solde, commande {x}",
    hello: "Bonjour", deposit: "acompte", offers: ["Site Essentiel", "Site Direction artistique"], quote: "Devis",
    lead: ["Votre demande {ref} est bien reçue", "Votre demande de devis {ref} est bien arrivée. Je vous réponds sous 48 h.\n\nCe que vous avez indiqué :\n{recap}\n\nPour ajouter quelque chose, répondez simplement à cet e-mail.\nSi vous n'êtes pas à l'origine de ce message, ignorez-le."],
    paid: ["Commande {ref} confirmée", "Votre paiement de {amount} est bien reçu.\n\nCommande : {ref}\nObjet : {label}\nDate : {date}\n\nLa suite : je vous écris sous 48 h pour préparer votre site.\n\nSuivre votre commande : {track}\n\nParticulier : vous avez 14 jours pour renoncer au contrat, sur {cancel}\nConditions de vente : {terms}"],
    refund: ["Remboursement, commande {ref}", "Un remboursement a été lancé sur votre commande {ref}. Total remboursé : {amount}.\nIl apparaît en général sur votre compte sous 5 à 10 jours ouvrés."],
    offer: ["Votre devis {ref}", "Voici votre devis : {label}\n{detail}\nÀ régler : {amount}\nValable jusqu'au {date}\n\nLe consulter et le régler : {link}\n\nUne question, une modification ? Répondez à cet e-mail."],
    withdraw: ["Votre rétractation est bien reçue", "Accusé de réception\n\nDéclaration : je renonce au contrat ci-dessous.\nContrat : {ref}\nNom : {name}\nE-mail : {email}\nReçue le {date}, heure de Paris.\n\nJe vous réponds rapidement."],
    talk: ["Message d'Enzo, demande {ref}", "Enzo vous a écrit au sujet de votre demande {ref}.\n{word}\nLire et répondre : {link}"],
    step: ["Commande {ref} : {title}", "Du nouveau sur votre site : {title}.\n{word}\nVoir votre suivi : {link}"],
    access: ["Votre lien de suivi", "Voici le lien pour choisir un nouveau mot de passe et retrouver votre commande : {link}\n\nIl marche 30 jours, une seule fois. Si vous n'avez rien demandé, ignorez ce message."],
  },
  en: {
    rest: "Balance, order {x}",
    hello: "Hello", deposit: "deposit", offers: ["Essential website", "Art direction website"], quote: "Quote",
    lead: ["Your request {ref} has been received", "Your quote request {ref} has arrived. I will reply within 48 hours.\n\nWhat you told me:\n{recap}\n\nTo add something, just reply to this email.\nIf you did not send this request, please ignore this message."],
    paid: ["Order {ref} confirmed", "Your payment of {amount} has been received.\n\nOrder: {ref}\nItem: {label}\nDate: {date}\n\nNext: I will write to you within 48 hours to prepare your website.\n\nTrack your order: {track}\n\nConsumers have 14 days to withdraw from the contract: {cancel}\nTerms of sale: {terms}"],
    refund: ["Refund, order {ref}", "A refund has been issued on your order {ref}. Total refunded: {amount}.\nIt usually reaches your account within 5 to 10 business days."],
    offer: ["Your quote {ref}", "Here is your quote: {label}\n{detail}\nTo pay: {amount}\nValid until {date}\n\nView and pay: {link}\n\nA question or a change? Just reply to this email."],
    withdraw: ["Your withdrawal has been received", "Acknowledgement of receipt\n\nStatement: I withdraw from the contract below.\nContract: {ref}\nName: {name}\nEmail: {email}\nReceived on {date}, Paris time.\n\nI will reply shortly."],
    talk: ["Message from Enzo, request {ref}", "Enzo wrote to you about your request {ref}.\n{word}\nRead and reply: {link}"],
    step: ["Order {ref}: {title}", "News about your website: {title}.\n{word}\nSee your tracking page: {link}"],
    access: ["Your tracking link", "Here is the link to choose a new password and find your order: {link}\n\nIt works for 30 days, once only. If you did not ask for it, ignore this message."],
  },
  es: {
    rest: "Saldo, pedido {x}",
    hello: "Hola", deposit: "anticipo", offers: ["Web Esencial", "Web Dirección artística"], quote: "Presupuesto",
    lead: ["Hemos recibido su solicitud {ref}", "Su solicitud de presupuesto {ref} ha llegado. Le respondo en 48 horas.\n\nLo que nos ha indicado:\n{recap}\n\nPara añadir algo, responda a este correo.\nSi usted no ha enviado esta solicitud, ignore este mensaje."],
    paid: ["Pedido {ref} confirmado", "Hemos recibido su pago de {amount}.\n\nPedido: {ref}\nConcepto: {label}\nFecha: {date}\n\nSiguiente paso: le escribo en 48 horas para preparar su web.\n\nSeguir su pedido: {track}\n\nLos consumidores disponen de 14 días para desistir del contrato: {cancel}\nCondiciones de venta: {terms}"],
    refund: ["Reembolso, pedido {ref}", "Se ha emitido un reembolso de su pedido {ref}. Total reembolsado: {amount}.\nSuele aparecer en su cuenta en 5 a 10 días laborables."],
    offer: ["Su presupuesto {ref}", "Este es su presupuesto: {label}\n{detail}\nA pagar: {amount}\nVálido hasta el {date}\n\nVerlo y pagarlo: {link}\n\n¿Una pregunta o un cambio? Responda a este correo."],
    withdraw: ["Hemos recibido su desistimiento", "Acuse de recibo\n\nDeclaración: desisto del contrato indicado abajo.\nContrato: {ref}\nNombre: {name}\nCorreo: {email}\nRecibido el {date}, hora de París.\n\nLe respondo en breve."],
    talk: ["Mensaje de Enzo, solicitud {ref}", "Enzo le ha escrito sobre su solicitud {ref}.\n{word}\nLeer y responder: {link}"],
    step: ["Pedido {ref}: {title}", "Novedades de su web: {title}.\n{word}\nVer su seguimiento: {link}"],
    access: ["Su enlace de seguimiento", "Este es el enlace para elegir una nueva contraseña y ver su pedido: {link}\n\nFunciona 30 días, una sola vez. Si no lo ha pedido, ignore este mensaje."],
  },
  de: {
    rest: "Restbetrag, Bestellung {x}",
    hello: "Guten Tag", deposit: "Anzahlung", offers: ["Website Essential", "Website Art Direction"], quote: "Angebot",
    lead: ["Ihre Anfrage {ref} ist angekommen", "Ihre Angebotsanfrage {ref} ist angekommen. Ich antworte innerhalb von 48 Stunden.\n\nIhre Angaben:\n{recap}\n\nMöchten Sie etwas ergänzen? Antworten Sie einfach auf diese E-Mail.\nFalls die Anfrage nicht von Ihnen stammt, ignorieren Sie diese Nachricht."],
    paid: ["Bestellung {ref} bestätigt", "Ihre Zahlung von {amount} ist eingegangen.\n\nBestellung: {ref}\nGegenstand: {label}\nDatum: {date}\n\nWie es weitergeht: Ich schreibe Ihnen innerhalb von 48 Stunden, um Ihre Website vorzubereiten.\n\nIhre Bestellung verfolgen: {track}\n\nVerbraucher können den Vertrag innerhalb von 14 Tagen widerrufen: {cancel}\nVerkaufsbedingungen: {terms}"],
    refund: ["Erstattung, Bestellung {ref}", "Für Ihre Bestellung {ref} wurde eine Erstattung veranlasst. Insgesamt erstattet: {amount}.\nSie erscheint in der Regel innerhalb von 5 bis 10 Werktagen auf Ihrem Konto."],
    offer: ["Ihr Angebot {ref}", "Hier ist Ihr Angebot: {label}\n{detail}\nZu zahlen: {amount}\nGültig bis {date}\n\nAnsehen und bezahlen: {link}\n\nEine Frage oder eine Änderung? Antworten Sie auf diese E-Mail."],
    withdraw: ["Ihr Widerruf ist eingegangen", "Eingangsbestätigung\n\nErklärung: Ich widerrufe den unten genannten Vertrag.\nVertrag: {ref}\nName: {name}\nE-Mail: {email}\nEingegangen am {date}, Pariser Zeit.\n\nIch antworte Ihnen in Kürze."],
    talk: ["Nachricht von Enzo, Anfrage {ref}", "Enzo hat Ihnen zu Ihrer Anfrage {ref} geschrieben.\n{word}\nLesen und antworten: {link}"],
    step: ["Bestellung {ref}: {title}", "Neues zu Ihrer Website: {title}.\n{word}\nZum aktuellen Stand: {link}"],
    access: ["Ihr Link zum Projektstand", "Mit diesem Link wählen Sie ein neues Passwort und finden Ihre Bestellung wieder: {link}\n\nEr gilt 30 Tage und nur einmal. Falls Sie ihn nicht angefordert haben, ignorieren Sie diese Nachricht."],
  },
  it: {
    rest: "Saldo, ordine {x}",
    hello: "Buongiorno", deposit: "acconto", offers: ["Sito Essenziale", "Sito Direzione artistica"], quote: "Preventivo",
    lead: ["La Sua richiesta {ref} è arrivata", "La Sua richiesta di preventivo {ref} è arrivata. Le rispondo entro 48 ore.\n\nCosa ci ha indicato:\n{recap}\n\nPer aggiungere qualcosa, risponda a questa e-mail.\nSe non è stato Lei a inviare la richiesta, ignori questo messaggio."],
    paid: ["Ordine {ref} confermato", "Abbiamo ricevuto il Suo pagamento di {amount}.\n\nOrdine: {ref}\nOggetto: {label}\nData: {date}\n\nIl prossimo passo: Le scrivo entro 48 ore per preparare il Suo sito.\n\nSeguire il Suo ordine: {track}\n\nI consumatori hanno 14 giorni per recedere dal contratto: {cancel}\nCondizioni di vendita: {terms}"],
    refund: ["Rimborso, ordine {ref}", "È stato emesso un rimborso per il Suo ordine {ref}. Totale rimborsato: {amount}.\nDi solito arriva sul conto entro 5-10 giorni lavorativi."],
    offer: ["Il Suo preventivo {ref}", "Ecco il Suo preventivo: {label}\n{detail}\nDa pagare: {amount}\nValido fino al {date}\n\nVederlo e pagarlo: {link}\n\nUna domanda o una modifica? Risponda a questa e-mail."],
    withdraw: ["Il Suo recesso è arrivato", "Conferma di ricezione\n\nDichiarazione: recedo dal contratto indicato sotto.\nContratto: {ref}\nNome: {name}\nE-mail: {email}\nRicevuto il {date}, ora di Parigi.\n\nLe rispondo a breve."],
    talk: ["Messaggio di Enzo, richiesta {ref}", "Enzo Le ha scritto sulla Sua richiesta {ref}.\n{word}\nLeggere e rispondere: {link}"],
    step: ["Ordine {ref}: {title}", "Novità sul Suo sito: {title}.\n{word}\nVedere l'avanzamento: {link}"],
    access: ["Il Suo link di accesso", "Ecco il link per scegliere una nuova password e ritrovare il Suo ordine: {link}\n\nFunziona per 30 giorni, una sola volta. Se non l'ha richiesto, ignori questo messaggio."],
  },
  pt: {
    rest: "Saldo, encomenda {x}",
    hello: "Olá", deposit: "sinal", offers: ["Site Essencial", "Site Direção artística"], quote: "Orçamento",
    lead: ["O seu pedido {ref} foi recebido", "O seu pedido de orçamento {ref} chegou. Respondo em 48 horas.\n\nO que indicou:\n{recap}\n\nPara acrescentar algo, responda a este e-mail.\nSe não foi o autor deste pedido, ignore esta mensagem."],
    paid: ["Encomenda {ref} confirmada", "Recebemos o seu pagamento de {amount}.\n\nEncomenda: {ref}\nObjeto: {label}\nData: {date}\n\nO que se segue: escrevo-lhe em 48 horas para preparar o seu site.\n\nAcompanhar a sua encomenda: {track}\n\nOs consumidores têm 14 dias para desistir do contrato: {cancel}\nCondições de venda: {terms}"],
    refund: ["Reembolso, encomenda {ref}", "Foi emitido um reembolso da sua encomenda {ref}. Total reembolsado: {amount}.\nEm geral, aparece na sua conta em 5 a 10 dias úteis."],
    offer: ["O seu orçamento {ref}", "Aqui está o seu orçamento: {label}\n{detail}\nA pagar: {amount}\nVálido até {date}\n\nVer e pagar: {link}\n\nUma pergunta ou uma alteração? Responda a este e-mail."],
    withdraw: ["A sua desistência foi recebida", "Aviso de receção\n\nDeclaração: desisto do contrato indicado abaixo.\nContrato: {ref}\nNome: {name}\nE-mail: {email}\nRecebida em {date}, hora de Paris.\n\nRespondo em breve."],
    talk: ["Mensagem do Enzo, pedido {ref}", "O Enzo escreveu-lhe sobre o seu pedido {ref}.\n{word}\nLer e responder: {link}"],
    step: ["Encomenda {ref}: {title}", "Novidades do seu site: {title}.\n{word}\nVer o andamento: {link}"],
    access: ["O seu link de acesso", "Aqui está o link para escolher uma nova palavra-passe e encontrar a sua encomenda: {link}\n\nFunciona 30 dias, uma única vez. Se não o pediu, ignore esta mensagem."],
  },
  nl: {
    rest: "Restbedrag, bestelling {x}",
    hello: "Goedendag", deposit: "aanbetaling", offers: ["Website Essentieel", "Website Art direction"], quote: "Offerte",
    lead: ["Uw aanvraag {ref} is ontvangen", "Uw offerteaanvraag {ref} is aangekomen. Ik antwoord binnen 48 uur.\n\nWat u heeft ingevuld:\n{recap}\n\nIets toevoegen? Beantwoord deze e-mail.\nHeeft u deze aanvraag niet gedaan, negeer dan dit bericht."],
    paid: ["Bestelling {ref} bevestigd", "Uw betaling van {amount} is ontvangen.\n\nBestelling: {ref}\nOmschrijving: {label}\nDatum: {date}\n\nHoe het verdergaat: ik schrijf u binnen 48 uur om uw website voor te bereiden.\n\nUw bestelling volgen: {track}\n\nConsumenten hebben 14 dagen om van de overeenkomst af te zien: {cancel}\nVerkoopvoorwaarden: {terms}"],
    refund: ["Terugbetaling, bestelling {ref}", "Er is een terugbetaling gedaan voor uw bestelling {ref}. Totaal terugbetaald: {amount}.\nMeestal staat het binnen 5 tot 10 werkdagen op uw rekening."],
    offer: ["Uw offerte {ref}", "Hier is uw offerte: {label}\n{detail}\nTe betalen: {amount}\nGeldig tot {date}\n\nBekijken en betalen: {link}\n\nEen vraag of een wijziging? Beantwoord deze e-mail."],
    withdraw: ["Uw herroeping is ontvangen", "Ontvangstbevestiging\n\nVerklaring: ik zie af van onderstaande overeenkomst.\nOvereenkomst: {ref}\nNaam: {name}\nE-mail: {email}\nOntvangen op {date}, Parijse tijd.\n\nIk antwoord u snel."],
    talk: ["Bericht van Enzo, aanvraag {ref}", "Enzo schreef u over uw aanvraag {ref}.\n{word}\nLezen en antwoorden: {link}"],
    step: ["Bestelling {ref}: {title}", "Nieuws over uw website: {title}.\n{word}\nDe voortgang bekijken: {link}"],
    access: ["Uw link", "Met deze link kiest u een nieuw wachtwoord en vindt u uw bestelling terug: {link}\n\nHij werkt 30 dagen, één keer. Heeft u hier niet om gevraagd, negeer dan dit bericht."],
  },
};

const of = (lang) => W[lang] ?? W.fr;
export const eur = (cents, lang = "fr") => new Intl.NumberFormat(lang, { style: "currency", currency: "EUR" }).format(cents / 100);
export const dateIn = (d, lang = "fr", time = false) => new Date(d).toLocaleString(lang === "en" ? "en-GB" : lang, { timeZone: "Europe/Paris", dateStyle: "long", ...(time ? { timeStyle: "medium" } : {}) });

/* Les valeurs du client sont posées en une seule passe : « {ref} » écrit par lui reste du texte. */
const put = (s, v) => s.replace(/\{(\w+)\}/g, (m, k) => v[k] ?? m);

export function clientMail(kind, lang, values) {
  const w = of(lang);
  const [subject, text] = w[kind];
  const v = { cancel: siteLink(pagePath(lang, "/retractation")), terms: siteLink(pagePath(lang, "/cgv")), ...values };
  const who = values.greet ? `${w.hello} ${values.greet},` : `${w.hello},`;
  return { subject: put(subject, v), body: `${who}\n\n${put(text, v)}\n\nEnzo\n${config().owner}` };
}

export const restTitle = (lang, ref) => of(lang).rest.replace("{x}", ref);

/* Ce que le client lit sur la page de paiement et dans ses e-mails. */
export function clientLabel(o) {
  const w = of(o.lang);
  return o.kind === "offer" ? `${w.offers[o.offer]}, ${w.deposit}` : o.label.replace(/^Devis/, w.quote);
}
