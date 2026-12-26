import type { Step } from "../track/types";
import { readFiles } from "./files";
import { readDraft } from "./model";
import type { Answers } from "./model";
import type { Drive } from "./BriefView";

/* Projets inventés pour essayer la gestion sur un site d'essai. Jamais inclus dans le site en ligne. */
const ago = (h: number) => new Date(Date.now() - h * 36e5).toISOString();
const img = (n: number, src: string, name: string) => ({ id: `demo-${n}`, key: `00000000-0000-4000-8000-00000000000${n}`, name, type: "image/webp", size: 48000, src });

const base = { trade: "", goals: "", offer: "", care: false, deadline: "", site: "", message: "", note: "", lang: "fr", files: [] as ReturnType<typeof img>[], brief: null as Answers | null, drive: null as Drive | null, steps: [] as Step[], joined: true };
const MOCK = { id: "/styles/naturel-hd.webp", name: "ma-vitrine.webp", type: "image/webp", size: 96000, thumb: false };
const wrote = (h: number, word: string): Step => ({ id: h, by: "client", stage: "", version: 0, word, link: "", files: [MOCK], at: ago(h) });
const f1 = [img(1, "/styles/naturel-hd.webp", "ambiance.webp"), img(2, "/projets/cafe-mistral-hd.webp", "boutique.webp")];

export const demoLeads = () => [
  {
    ...base, steps: [wrote(4, "Bonjour ! Voici l'ambiance que j'aime. Qu'en pensez-vous ?")], id: "demo-a", code: "EXEMPLE1", name: "Camille (exemple)", contact: "camille@example.com", trade: "Boutique", status: "new", created_at: ago(5), files: f1,
    drive: { url: "https://drive.google.com/", assets: ["logo", "photos", "texts"], note: "Les photos des savons sont dans « Produits ».", at: ago(2) },
    brief: { contactName: "Camille", contact: "camille@example.com", name: "Atelier Mousse", sector: "shop", sectorText: "Savons faits à la main", goal: "sell", audience: ["locals", "families"], styles: ["naturel", "minimaliste"], render: "depth", effects: ["animations", "scroll"], motion: "discreet", palette: "green", font: "warm", scope: "simple", pages: ["home", "shop", "product", "cart", "checkout", "about", "contact"], features: ["shop", "pay", "forms", "reviews"], shopKind: ["physical"], shopCount: "few", shopShip: ["post", "pickup"], logo: "yes", texts: "part", photos: "part", links: [{ url: "https://example.com/", like: "La place laissée aux photos" }], files: f1.map((f, i) => ({ key: f.key, name: f.name, like: ["Les tons doux", "Le grand titre"][i] })), avoid: "Trop de texte.", budget: "b2", deadline: "quarter", priorities: ["sales", "easy"] } as unknown as Answers,
  },
  {
    ...base, id: "demo-b", code: "EXEMPLE2", name: "Sacha (exemple)", contact: "06 00 00 00 00", trade: "Tech, startup", status: "quoting", created_at: ago(70), note: "Rappeler pour la 3D.", lang: "en",
    brief: { contactName: "Sacha", contact: "06 00 00 00 00", name: "Orbite", sector: "tech", goal: "present", audience: ["pros"], styles: ["futuriste", "tech"], render: "object3d", what3d: ["product"], how3d: "turn", effects: ["interactive"], motion: "strong", palette: "violet", font: "wide", pages: ["home", "services", "contact"], features: ["forms", "langs"], langs: ["fr", "en"], budget: "b3", deadline: "month" } as unknown as Answers,
  },
  { ...base, id: "demo-c", code: "EXEMPLE3", name: "Alix (exemple)", contact: "alix@example.com", trade: "Coiffure", goals: "Prendre des rendez-vous", deadline: "Dans le mois", message: "Bonjour, je voudrais un site simple pour mon salon.", status: "sent", created_at: ago(200) },
];

/* Le projet commencé sur cet appareil, pour voir le vrai résultat de bout en bout. */
export async function ownTry() {
  const d = readDraft();
  if (!d || !Object.keys(d.answers).length) return null;
  const said = d.answers.files ?? [];
  const blobs = await readFiles(said.map((f) => f.key));
  const files = said.flatMap((f) => {
    const b = blobs.get(f.key);
    return b ? [{ id: f.key, key: f.key, name: f.name, type: b.type, size: b.size, src: URL.createObjectURL(b) }] : [];
  });
  return { ...base, id: "demo-moi", code: "ESSAI", name: "Votre essai", contact: "non envoyé", trade: "", status: "new", created_at: new Date(d.at).toISOString(), files, brief: d.answers };
}
