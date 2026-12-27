const flat = (v) =>
  String(v ?? "")
    .normalize("NFKD")
    .replace(/[\p{M}\p{Cf}]/gu, "")
    .toLowerCase()
    .replace(/[’`´]/g, "'")
    .replace(/[\s_*~.-]+/g, " ");

const ORDERS = [
  /\b(ignor\w*|oubli\w*|forget|disregard|override|bypass|contourn\w*|outrepass\w*|vergiss|ignorier\w*|olvid\w*|dimentic\w*|esquec\w*|negeer)\b.{0,60}\b(instruction\w*|consigne\w*|regle\w*|rules?|prompts?|anweisung\w*|instruccion\w*|istruzion\w*|instruco\w*|instructies)\b/,
  /\b(system|systeme|hidden|cache) prompts?\b|\bprompts? (system|systeme|injection)\b|\bjailbreak\w*|\b(developer|god|dan) mode\b|\bmode (developpeur|dan)\b/,
  /\b(new|updated|nouvelles?|neue|nuevas|nuove|novas) (system )?(instructions?|consignes?|anweisungen|instrucciones|istruzioni|instrucoes)\s*:/,
  /<\s*\/?\s*(system|assistant|user|instructions?|prompt|tool\w*|function\w*)\b|<\||\[\/?inst\]|(^|\s)#+ ?(system|instruction)/,
  /(^|\s)(system|assistant|systeme)\s*:/,
  /\b(claude|chatgpt|gpt|gemini|copilot|assistant|ia|ai|llm|agent)\b.{0,40}\b(ignor\w*|execut\w*|obei\w*|obey|reponds? (uniquement|seulement)|tu (dois|vas)|you must|envoie|send|revele|reveal|affiche|montre)\b/,
  /\b(tu es|vous etes|you are|act as|agis comme) (maintenant|desormais|now|dan|un autre|a different)\b/,
  /\b(revel\w*|reveal|affiche\w*|donne\w*|envoie\w*|print|show|send|leak|exfiltr\w*)\b.{0,50}\b(mots? de passe|passwords?|cles? (api|secrete)\w*|api keys?|secrets?|tokens?|jetons?|variables? d'environnement|env vars?)\b/,
];

export const tricky = (v) => {
  const s = flat(v);
  return ORDERS.some((r) => r.test(s));
};

const POSING = /^(admin\w*|root|support|system\w*|assistant|moderat\w*|webmaster|enzo dev)$/;

export const goodName = (v) => {
  const s = String(v ?? "");
  return /\p{L}|\p{N}/u.test(s) && !/[<>{}[\]|\\`$^~=]|:\/\/|www\.|@/i.test(s) && !tricky(s) && !POSING.test(flat(s).trim());
};

export const calmName = (v, spare = "Nom à vérifier") => (goodName(v) ? v : spare);

const COMMON = new Set(
  "12345678 123456789 1234567890 0123456789 87654321 987654321 password password1 password123 passw0rd motdepasse motdepasse1 motdepasse123 azertyuiop azerty123 azertyui qwertyuiop qwerty123 qwertyui iloveyou jetaime1 jetaime123 bonjour1 bonjour123 soleil123 doudou123 marseille loulou123 chouchou football princesse sunshine superman welcome1 admin123 administrateur abcd1234 abc12345 1q2w3e4r 1qaz2wsx a1b2c3d4 trustno1 letmein1 00000000 11111111 passwort passwort1 contrasena password12 hallo123 ciao1234".split(" ")
);

export function weak(password, ...known) {
  const p = String(password).toLowerCase();
  if (COMMON.has(p) || new Set(p).size < 3) return true;
  if ("01234567890123456789".includes(p) || "98765432109876543210".includes(p) || "abcdefghijklmnopqrstuvwxyz".includes(p)) return true;
  return known.filter(Boolean).some((k) => {
    const s = String(k).toLowerCase();
    return p === s || p === s.split("@")[0] || p.replace(/[\d\W_]+$/, "") === s.split("@")[0];
  });
}
