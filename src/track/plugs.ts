import { hasBooking, hasEditing, hasMembers, hasShop, is3d } from "../../server/brief/catalog.js";
import type { Answers } from "../brief/model";
import { CONTACT_EMAIL } from "../lib/site";

/* Ce que chaque demande ajoute au parcours : quoi demander, quoi faire, et que faire si le client ne peut pas. */
export interface Plug {
  k: string;
  title: string;
  /* petit nom, pour les phrases prêtes de la conversation */
  tag: string;
  /* avant ou après la construction du site */
  when: "before" | "after";
  /* message prêt pour le client */
  ask: string;
  /* ce qu'Enzo fait, dans l'ordre */
  todo: string[];
  /* le client ne peut pas, ou ne veut pas */
  else: { say: string; ask: string };
  /* consigne technique pour Claude */
  tech: string;
}

export const PLUGS: Plug[] = [
  {
    k: "scope", tag: "Le premier jet", title: "Choisir la première version", when: "before",
    ask: "Pour aller vite et bien, commençons par l'essentiel. Quelles sont les trois choses que vos utilisateurs doivent absolument pouvoir faire dès le premier jour ? Qui s'en sert : vous, vos clients, une équipe ?",
    todo: ["Gardez trois fonctions au plus pour la première version.", "Notez le reste pour plus tard : ce sera un autre devis.", "Listez qui utilise l'application, et ce que chacun a le droit de voir."],
    else: { say: "Si le client ne sait pas choisir, proposez vous-même.", ask: "Je vous propose une première version simple : créer un compte, faire l'action principale, retrouver son historique. On ajoute le reste une fois que tout tourne bien. Cela vous convient ?" },
    tech: "Construis d'abord une première version avec trois fonctions au plus. Liste à part ce qui viendra ensuite.",
  },
  {
    k: "content", tag: "Logo, photos, textes", title: "Récupérer son contenu", when: "before",
    ask: "Pour avancer, envoyez-moi ici votre logo, vos photos et les textes que vous avez déjà. Même en vrac : je trie.",
    todo: ["Regardez ses fichiers dans Messages, bouton Fichiers.", "Vérifiez que les photos sont nettes et qu'elles lui appartiennent.", "Joignez-les à Claude avec la demande du site."],
    else: { say: "Rien sous la main ? Vous rédigez une première version, le client corrige.", ask: "Pas de souci si vous n'avez rien de prêt. Répondez juste à trois questions : que faites-vous, pour qui, et pourquoi vos clients reviennent ? J'écris le reste et vous corrigez. Pour les photos, des images prises avec votre téléphone à la lumière du jour suffisent." },
    tech: "Utilise le logo, les textes et les photos fournis. Garde des emplacements clairement nommés pour ce qui manque.",
  },
  {
    k: "legal", tag: "Infos légales", title: "Compléter ses informations légales", when: "before",
    ask: "Pour les pages obligatoires, il me faut : le nom exact de l'entreprise, sa forme (micro-entreprise, SARL…), son adresse, son numéro SIRET, et un e-mail ou un téléphone à afficher.",
    todo: ["N'inventez jamais une information : laissez un emplacement vide.", "Vérifiez le SIRET sur annuaire-entreprises.data.gouv.fr.", "En cas de vente en ligne, il faut aussi des conditions de vente et un médiateur de la consommation."],
    else: { say: "Pas encore de SIRET ? Le site peut se préparer, mais la vente attend.", ask: "Votre entreprise n'est pas encore créée ? Je prépare le site en attendant. On ouvrira la vente dès que vous aurez votre numéro SIRET." },
    tech: "Prépare les mentions légales et la page de confidentialité, avec des emplacements visibles pour chaque information manquante.",
  },
  {
    k: "products", tag: "Ses produits", title: "Récupérer ses produits", when: "before",
    ask: "Envoyez-moi la liste de ce que vous vendez : nom, prix, une photo et le stock pour chaque produit. Dites-moi aussi où vous livrez, à quel tarif, et si le retrait sur place est possible.",
    todo: ["Un tableau suffit : nom, prix, stock, photo.", "Demandez les cas particuliers : tailles, couleurs, prix barrés.", "Vérifiez avec le client les frais de livraison et les retours."],
    else: { say: "La liste n'est pas prête ? Commencez avec cinq produits.", ask: "Commençons avec vos cinq meilleurs produits. La boutique sera prête, et on ajoutera les autres ensuite." },
    tech: "Range les produits dans une source unique, facile à modifier. Calcule les prix, le stock et la livraison sur le serveur, jamais dans le navigateur.",
  },
  {
    k: "langs", tag: "Ses langues", title: "Préparer les langues", when: "before",
    ask: "Pour les autres langues du site : avez-vous déjà des textes traduits ? Sinon, connaissez-vous quelqu'un qui peut relire ma traduction ?",
    todo: ["Finissez d'abord la version française.", "Faites relire chaque langue par une personne qui la parle.", "Une adresse par langue, pour Google."],
    else: { say: "Personne pour relire ? Lancez en français, ajoutez les langues après.", ask: "Je vous propose d'ouvrir d'abord en français, puis d'ajouter les autres langues dès qu'une personne de confiance les a relues." },
    tech: "Une adresse par langue, avec hreflang. Aucun texte en dur dans les composants.",
  },
  {
    k: "custom", tag: "Sa fonction", title: "Préciser la fonction sur mesure", when: "before",
    ask: "Vous m'avez parlé d'une fonction particulière. Racontez-moi un exemple réel, du début à la fin : qui fait quoi, et que doit-il se passer à la fin ?",
    todo: ["Reformulez sa réponse en une phrase, et faites-la valider.", "Demandez s'il existe un site qui le fait déjà.", "Si c'est long à faire, ajoutez une ligne au devis."],
    else: { say: "Trop flou ? Montrez une version simple, le client réagira.", ask: "Je vous prépare une version simple pour qu'on parle de quelque chose de concret. Vous me direz ce qui change." },
    tech: "Commence par la version la plus simple de la fonction sur mesure, et dis ce que tu as supposé.",
  },
  {
    k: "models", tag: "Sa 3D", title: "Préparer la 3D", when: "before",
    ask: "Pour la partie en 3D, avez-vous déjà un fichier 3D (GLB, OBJ, STEP) ? Sinon, envoyez-moi des photos de l'objet sous plusieurs angles, avec ses dimensions.",
    todo: ["Visez un modèle léger : quelques mégaoctets au plus.", "Testez tôt sur un téléphone ordinaire.", "Prévoyez une image fixe si la 3D ne se charge pas."],
    else: { say: "Pas de modèle ? Une belle photo animée fait souvent aussi bien.", ask: "Sans modèle 3D, je vous propose de mettre votre produit en scène avec de belles photos animées. C'est plus rapide, et le site reste léger." },
    tech: "3D légère, chargée après le reste, avec une image fixe de secours et une version sans mouvement.",
  },
  {
    k: "base", tag: "Ses comptes", title: "Brancher les comptes et la base", when: "after",
    ask: "Pour l'espace avec connexion : qui peut créer un compte, tout le monde ou seulement les personnes que vous invitez ? Et que doit-on retrouver une fois connecté ?",
    todo: ["Créez la base au nom du client, par exemple Neon depuis son projet Vercel.", "Les clés vont dans Vercel, Settings, Environment Variables. Jamais dans le code ni dans une discussion.", "Testez avec deux comptes : chacun ne doit voir que ses données.", "Testez « mot de passe oublié »."],
    else: { say: "Le client trouve les mots de passe compliqués ? Proposez un lien reçu par e-mail.", ask: "On peut faire sans mot de passe : la personne tape son e-mail et reçoit un lien pour entrer. C'est plus simple pour vos clients. Cela vous va ?" },
    tech: "Authentification avec une solution reconnue, mots de passe jamais lisibles, droits vérifiés sur le serveur à chaque demande, suppression du compte possible. Clés dans les variables d'environnement.",
  },
  {
    k: "pay", tag: "Son paiement", title: "Brancher le paiement", when: "after",
    ask: "Pour encaisser vos ventes, créez votre compte sur stripe.com, à votre nom : il faut une pièce d'identité et un IBAN. L'argent arrive directement chez vous. Invitez-moi ensuite : Paramètres, Équipe, rôle Développeur, avec l'adresse " + CONTACT_EMAIL + ". Ne m'envoyez jamais votre mot de passe.",
    todo: ["Restez en mode test, avec la carte 4242 4242 4242 4242.", "Rangez les clés dans Vercel, Settings, Environment Variables. Jamais dans le code ni dans une discussion.", "Testez un paiement réussi, un refus et un remboursement.", "Passez en réel tout à la fin, avec l'accord du client."],
    else: { say: "Pas de compte Stripe tout de suite ? Le site peut ouvrir sans paiement en ligne.", ask: "On peut ouvrir sans paiement en ligne : vos clients commandent sur le site et règlent sur place, ou avec un lien que vous leur envoyez. On branchera le paiement dès que vous le voudrez." },
    tech: "Stripe Checkout en mode test. Montants calculés sur le serveur, commande confirmée par webhook signé et jamais par la page de retour. Clés dans les variables d'environnement.",
  },
  {
    k: "booking", tag: "Son agenda", title: "Brancher les réservations", when: "after",
    ask: "Pour les réservations, il me faut vos horaires, vos jours de fermeture et la durée de chaque prestation. Quel agenda utilisez-vous ? Si c'est Google Agenda : Paramètres et partage, puis Partager avec des personnes, ajoutez " + CONTACT_EMAIL + " avec le droit de modifier les événements.",
    todo: ["Testez une réservation, une annulation et un créneau déjà pris.", "Vérifiez l'heure affichée, surtout au changement d'heure.", "Le client doit recevoir une alerte à chaque réservation."],
    else: { say: "Pas d'accès à son agenda ? Créez-en un neuf, réservé au site, et partagez-le.", ask: "Pas besoin de me donner accès à votre agenda. Je crée un Google Agenda réservé aux réservations du site et je le partage avec vous : il s'affiche dans votre application, à côté du vôtre. Il me faut juste votre adresse Gmail." },
    tech: "Créneaux calculés sur le serveur, double réservation impossible, fuseau Europe/Paris, lien d'annulation. Prévois une variante simple : une demande que le client confirme lui-même.",
  },
  {
    k: "mail", tag: "Ses e-mails", title: "Brancher les messages du site", when: "after",
    ask: "À quelle adresse voulez-vous recevoir les messages envoyés depuis le site ? Et qui doit être prévenu : vous uniquement, ou une autre personne aussi ?",
    todo: ["Un service comme Resend envoie les e-mails du site.", "Il demande quelques lignes à ajouter chez le vendeur du nom de domaine.", "Envoyez-vous un vrai message, et regardez aussi les indésirables."],
    else: { say: "Pas encore de nom de domaine ? Un bouton « Écrire » suffit pour commencer.", ask: "En attendant votre nom de domaine, je mets un bouton qui ouvre directement un e-mail ou un appel vers vous. Vous ne manquerez aucun message." },
    tech: "Formulaire vérifié sur le serveur, protégé contre les robots, avec un message clair en cas d'échec. Envoi par un service comme Resend, clé dans les variables d'environnement.",
  },
  {
    k: "cms", tag: "Ses modifications", title: "Donner la main au client", when: "after",
    ask: "Que voulez-vous pouvoir changer vous-même sur le site : les prix, les photos, les horaires, des articles ? À quelle fréquence ?",
    todo: ["Ouvrez seulement ce qui change vraiment.", "Faites une petite vidéo de deux minutes pour montrer comment faire.", "Regardez le client changer un texte devant vous."],
    else: { say: "Le client ne veut pas y toucher ? Vous le faites à sa place.", ask: "Si vous préférez, vous m'écrivez ici ce qui change et je m'en occupe. Vous n'avez rien à apprendre." },
    tech: "Une page d'administration protégée et très simple, seulement pour les contenus qui changent.",
  },
  {
    k: "reviews", tag: "Ses avis", title: "Ajouter ses avis", when: "after",
    ask: "Pour les avis, envoyez-moi le lien de votre fiche Google. Je n'affiche que de vrais avis, avec leur origine.",
    todo: ["Seulement de vrais avis, jamais réécrits.", "Indiquez d'où ils viennent."],
    else: { say: "Pas encore d'avis ? Laissez la place vide, et aidez-le à en demander.", ask: "Pas encore d'avis ? Je vous prépare un petit lien à envoyer à vos meilleurs clients. On les ajoutera quand ils arriveront." },
    tech: "N'invente aucun avis. Prévois l'emplacement, masqué tant qu'il est vide.",
  },
  {
    k: "domain", tag: "Son nom de domaine", title: "Brancher son adresse", when: "after",
    ask: "Avez-vous déjà un nom de domaine, comme monsalon.fr ? Si oui, chez qui (OVH, IONOS, Gandi…) ? Sinon, achetez-le à votre nom, il vous appartient : je vous guide. On fait le branchement ensemble en dix minutes au téléphone, sans que vous me donniez votre mot de passe.",
    todo: ["Dans Vercel : projet du client, Settings, Domains, ajoutez l'adresse.", "Recopiez chez le vendeur du domaine les lignes que Vercel affiche.", "Ne touchez pas aux lignes MX : ce sont ses e-mails.", "Cela peut prendre quelques heures."],
    else: { say: "Pas d'adresse tout de suite ? Le site peut ouvrir avec une adresse provisoire.", ask: "On peut ouvrir dès maintenant avec une adresse provisoire. On mettra la vôtre dès que vous l'aurez, sans rien refaire." },
    tech: "Adresses internes relatives, et une seule constante pour l'adresse finale du site.",
  },
];

const has = (a: Answers, k: string, ...ids: string[]) => ids.some((x) => ([(a as Record<string, unknown>)[k] ?? []].flat() as unknown[]).includes(x));

/* Ce que la demande laisse deviner. Enzo peut toujours en ajouter ou en retirer. */
export function guess(brief: Answers | null, facts: [string, string][]): string[] {
  const on = new Set(["content", "legal", "domain"]);
  if (brief) {
    const a = brief;
    if (["logo", "texts", "photos"].every((k) => has(a, k, "yes"))) on.delete("content");
    if (has(a, "site", "app")) on.add("scope").add("base");
    if (hasMembers(a)) on.add("base");
    if (hasShop(a)) on.add("products").add("pay").add("mail");
    if (hasBooking(a)) on.add("booking").add("mail");
    if (has(a, "features", "forms", "notifs") || has(a, "pages", "contact")) on.add("mail");
    if (hasEditing(a) && !has(a, "cmsWho", "enzo")) on.add("cms");
    if (has(a, "features", "langs")) on.add("langs");
    if (has(a, "features", "reviews")) on.add("reviews");
    if (has(a, "features", "custom")) on.add("custom");
    if (is3d(a)) on.add("models");
  } else {
    const said = facts.map(([, v]) => v).join(" ").toLowerCase();
    if (/rendez-vous|réserv|reserv|agenda|booking/.test(said)) on.add("booking").add("mail");
    if (/boutique|vendre|vente|panier|paiement|produit|e-commerce|shop/.test(said)) on.add("products").add("pay").add("mail");
    if (/saas|application|appli\b/.test(said)) on.add("scope").add("base");
    if (/compte|connexion|membre/.test(said)) on.add("base");
    if (/contact|formulaire|devis/.test(said)) on.add("mail");
  }
  return [...on];
}
