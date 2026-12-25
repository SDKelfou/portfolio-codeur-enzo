export type Rue = { id: number; a: number; b: number; metres: number };

export function chemins(rues: Rue[], total: number, commerce: number) {
  const voisins: Rue[][] = Array.from({ length: total }, () => []);
  for (const rue of rues) {
    voisins[rue.a].push(rue);
    voisins[rue.b].push(rue);
  }

  const distance = new Float64Array(total).fill(Infinity);
  const retour = new Int32Array(total).fill(-1);
  const attente = [[0, commerce]];
  distance[commerce] = 0;

  while (attente.length) {
    const [parcouru, ici] = sortir(attente);
    if (parcouru > distance[ici]) continue;
    for (const rue of voisins[ici]) {
      const suivant = rue.a === ici ? rue.b : rue.a;
      const essai = parcouru + rue.metres;
      if (essai >= distance[suivant]) continue;
      distance[suivant] = essai;
      retour[suivant] = rue.id;
      ranger(attente, [essai, suivant]);
    }
  }
  return { distance, retour };
}

function ranger(tas: number[][], x: number[]) {
  let i = tas.push(x) - 1;
  while (i > 0) {
    const parent = (i - 1) >> 1;
    if (tas[parent][0] <= x[0]) break;
    tas[i] = tas[parent];
    i = parent;
  }
  tas[i] = x;
}

function sortir(tas: number[][]) {
  const premier = tas[0];
  const x = tas.pop()!;
  if (!tas.length) return premier;
  let i = 0;
  for (;;) {
    let fils = 2 * i + 1;
    if (fils + 1 < tas.length && tas[fils + 1][0] < tas[fils][0]) fils++;
    if (fils >= tas.length || tas[fils][0] >= x[0]) break;
    tas[i] = tas[fils];
    i = fils;
  }
  tas[i] = x;
  return premier;
}
