/* Le compagnon, image par image : 32 carrés sur 28, huit images par seconde. */
export type Mood = "hello" | "listen" | "ready" | "work" | "read" | "mail" | "call" | "done" | "love" | "dance" | "oops" | "coffee" | "sleep";

export const WIDE = 32;
export const HIGH = 28;
/* Y corps, D ombre, L reflet, K trait, W blanc, G gris, S gris foncé, A joues */
export const INK: Record<string, string> = { Y: "#fff010", D: "#d2c000", L: "#fffcb8", K: "#0e0e10", W: "#ffffff", G: "#a3a39e", S: "#55554f", A: "#f0b400" };

type Eyes = "open" | "shut" | "happy" | "wide" | "cross";
type Arm = "down" | "up" | "out" | "front" | "tap";
type Pose = { y?: number; x?: number; flat?: number; eyes?: Eyes; look?: [number, number]; mouth?: "smile" | "o" | "flat" | ""; left?: Arm; right?: Arm; tip?: number; step?: number };

const Z = ["WWWW", "..W.", ".W..", "WWWW"];
const ASK = [".WWW.", "W...W", "...W.", "..W..", ".....", "..W.."];
const HEY = ["WW", "WW", "WW", "WW", "..", "WW"];

export function frame(mood: Mood, t: number): string[] {
  const g = Array.from({ length: HIGH }, () => Array<string>(WIDE).fill("."));
  const box = (x: number, y: number, w: number, h: number, c: string) => {
    for (let j = Math.round(y); j < Math.round(y) + h; j++) for (let i = Math.round(x); i < Math.round(x) + w; i++) if (g[j]?.[i]) g[j][i] = c;
  };
  const stamp = (x: number, y: number, rows: string[]) => rows.forEach((r, j) => [...r].forEach((c, i) => c !== "." && box(x + i, y + j, 1, 1, c)));
  const beat = (every: number, long = 1, from = 0) => (((t - from) % every) + every) % every < long;

  const body = ({ y = 0, x = 0, flat = 0, eyes = "open", look = [0, 0], mouth = "smile", left = "down", right = "down", tip = 0, step = 0 }: Pose) => {
    const top = 9 + y + flat;
    const end = 24 + y;
    const l = 7 + x - (flat > 0 ? 1 : 0);
    const w = 18 + (flat > 0 ? 2 : 0);
    /* pieds */
    box(l + 3, end, 4, step === 1 ? 1 : 2, "D");
    box(l + w - 7, end, 4, step === 2 ? 1 : 2, "D");
    /* antenne */
    box(15 + x, top - 3, 2, 3, "D");
    box(14 + x + tip, top - 6, 4, 3, "Y");
    box(14 + x + tip, top - 6, 2, 1, "L");
    /* corps aux coins doux */
    box(l + 2, top, w - 4, 1, "Y");
    box(l + 1, top + 1, w - 2, 1, "Y");
    box(l, top + 2, w, end - top - 4, "Y");
    box(l + 1, end - 2, w - 2, 1, "D");
    box(l + 2, end - 1, w - 4, 1, "D");
    box(l + w - 1, top + 3, 1, end - top - 6, "D");
    box(l + 2, top + 1, 5, 1, "L");
    box(l + 1, top + 2, 1, 3, "L");
    /* visage */
    const ey = top + 4 + look[1];
    for (const ex of [11 + x + look[0], 18 + x + look[0]]) {
      if (eyes === "open") {
        box(ex, ey, 3, 4, "K");
        box(ex, ey, 1, 1, "W");
      } else if (eyes === "wide") {
        box(ex, ey - 1, 3, 5, "K");
        box(ex, ey - 1, 2, 2, "W");
      } else if (eyes === "shut") box(ex, ey + 2, 3, 1, "K");
      else if (eyes === "happy") stamp(ex - 1, ey + 1, [".KKK.", "K...K"]);
      else stamp(ex, ey, ex < 16 + x ? ["K..", ".K.", "..K", ".K.", "K.."] : ["..K", ".K.", "K..", ".K.", "..K"]);
    }
    if (eyes !== "cross") {
      box(9 + x, ey + 5, 2, 1, "A");
      box(21 + x, ey + 5, 2, 1, "A");
    }
    const my = ey + 5;
    if (mouth === "smile") stamp(14 + x + look[0], my, ["K..K", ".KK."]);
    if (mouth === "o") box(15 + x + look[0], my, 2, 2, "K");
    if (mouth === "flat") box(14 + x + look[0], my + 1, 4, 1, "K");
    /* bras */
    const arm = (a: Arm, side: -1 | 1) => {
      const ax = side < 0 ? l - 3 : l + w;
      if (a === "down") box(ax, end - 8, 3, 4, "D");
      if (a === "tap") box(ax, end - 7, 3, 4, "D");
      if (a === "front") box(side < 0 ? ax : ax - 1, end - 6, 4, 3, "D");
      if (a === "up") {
        box(ax, top + 2, 3, 4, "D");
        box(ax + side, top - 2, 3, 4, "Y");
      }
      if (a === "out") {
        box(ax, top + 3, 3, 3, "D");
        box(ax + side * 2, top + 1, 3, 3, "Y");
      }
    };
    arm(left, -1);
    arm(right, 1);
  };
  const lid = beat(26, 1, 14) || beat(26, 1, 16);

  switch (mood) {
    case "hello":
      body({ right: beat(4, 2) ? "up" : "out", eyes: lid ? "shut" : beat(48, 12, 24) ? "happy" : "open", tip: beat(8, 4) ? 1 : -1 });
      break;
    case "listen": {
      const far = t % 40;
      body({ look: far < 14 ? [0, 0] : far < 26 ? [-1, 1] : [1, 1], eyes: lid ? "shut" : "open", mouth: far < 14 ? "o" : "smile", tip: beat(12, 6) ? 1 : 0, });
      if (far < 14) stamp(26, beat(4, 2) ? 1 : 2, ASK);
      break;
    }
    case "ready": {
      const far = t % 48;
      body({ look: far < 14 ? [2, 1] : far < 22 ? [0, 0] : far < 32 ? [-1, 0] : [2, 1], eyes: lid ? "shut" : "open", right: "front", step: beat(6, 2) && far > 21 ? 1 : 0, tip: beat(10, 5) ? 1 : 0 });
      /* sa liste, une ligne cochée après l'autre */
      box(24, 11, 8, 12, "W");
      box(26, 10, 4, 2, "G");
      for (let i = 0; i < 3; i++) {
        box(25, 14 + i * 3, 2, 2, far > 8 + i * 10 ? "D" : "G");
        box(28, 14 + i * 3, 3, 1, "S");
      }
      break;
    }
    case "work": {
      body({ y: beat(4, 2) ? 0 : 1, look: [beat(24, 12) ? -1 : 1, 2], eyes: lid ? "shut" : "open", mouth: "flat", left: beat(4, 2) ? "front" : "tap", right: beat(4, 2) ? "tap" : "front", tip: beat(6, 3) ? 1 : -1 });
      /* son ordinateur, vu de dos */
      box(8, 18, 16, 8, "W");
      box(8, 18, 16, 1, "G");
      box(14, 21, 4, 2, beat(8, 4) ? "Y" : "G");
      box(5, 26, 22, 2, "G");
      /* des bouts de code qui montent */
      for (let i = 0; i < 3; i++) {
        const up = (t + i * 7) % 21;
        if (up < 14) box([1, 28, 2][i], 14 - up, [3, 4, 2][i], 1, up > 9 ? "S" : i === 1 ? "Y" : "W");
      }
      break;
    }
    case "read": {
      const far = t % 32;
      const at = far < 16 ? far / 2 : (31 - far) / 2;
      body({ x: -4, look: [1, 1], eyes: lid ? "shut" : "open", mouth: beat(32, 10, 20) ? "o" : "smile", right: "front", tip: beat(8, 4) ? 1 : 0 });
      [5, 8, 12].forEach((h, i) => box(24 + i * 3, 26 - Math.min(h, 2 + (t % 64)), 2, Math.min(h, 2 + (t % 64)), i === 2 ? "Y" : "W"));
      /* la loupe */
      stamp(21 + at / 2, 7 + at / 2, [".GGG..", "G...G.", "G...G.", "G...G.", ".GGG..", "....GG"]);
      break;
    }
    case "mail": {
      const up = beat(8, 4) ? 0 : 1;
      body({ eyes: lid ? "shut" : "wide", mouth: "smile", left: "front", right: "front", tip: beat(6, 3) ? 1 : -1 });
      box(9, 17 + up, 14, 9, "W");
      stamp(9, 17 + up, ["GGGGGGGGGGGGGG", ".GG........GG.", "...GG....GG...", ".....GGGG....."]);
      box(9, 25 + up, 14, 1, "G");
      box(9, 18 + up, 1, 7, "G");
      box(22, 18 + up, 1, 7, "G");
      if (beat(8, 5)) for (const [x, y] of [[4, 13], [2, 17], [26, 13], [28, 17]]) box(x, y, 2, 1, "W");
      break;
    }
    case "call":
      body({ eyes: lid ? "shut" : "wide", mouth: "o", left: beat(4, 2) ? "up" : "out", right: beat(4, 2) ? "out" : "up", tip: beat(4, 2) ? 1 : -1 });
      if (beat(8, 5)) stamp(28, 1, HEY);
      break;
    case "done": {
      const far = t % 24;
      body({ eyes: "happy", left: "up", right: "up", tip: beat(4, 2) ? 1 : -1 });
      if (far < 14) for (const [x, y, c] of [[2, 6, "Y"], [6, 2, "W"], [25, 2, "Y"], [29, 7, "W"], [1, 14, "W"], [30, 15, "Y"]] as const) {
        const go = Math.min(3, far / 2);
        box(x < 16 ? x + 3 - go : x - 3 + go, y + 3 - go + (far > 8 ? far - 8 : 0), far > 9 ? 1 : 2, far > 9 ? 1 : 2, c);
      }
      break;
    }
    case "love":
      body({ eyes: "happy", left: "out", right: "out", tip: beat(8, 4) ? 1 : -1 });
      for (let i = 0; i < 3; i++) {
        const up = (t + i * 6) % 18;
        if (up < 15) stamp([1, 26, 3][i] + (beat(6, 3, i) ? 1 : 0), 15 - up, up > 11 ? ["W.W", ".W."] : ["WW.WW", "WWWWW", ".WWW.", "..W.."]);
      }
      break;
    case "dance": {
      const side = beat(8, 4);
      body({ x: side ? -1 : 1, eyes: beat(16, 8) ? "happy" : "open", look: side ? [-1, 0] : [1, 0], left: side ? "up" : "down", right: side ? "down" : "up", step: side ? 1 : 2, tip: side ? -1 : 1 });
      stamp(side ? 1 : 27, beat(4, 2) ? 3 : 4, ["..WW", "..W.", "..W.", "WWW.", "WW.."]);
      break;
    }
    case "oops":
      body({ x: t % 20 < 8 ? (beat(4, 2) ? 1 : -1) : 0, eyes: t % 20 < 12 ? "cross" : "open", mouth: "flat", left: "down", right: "out", tip: -1 });
      stamp(26, 4 + (t % 10) / 2, [".W.", "WWW", "WWW", ".W."]);
      break;
    case "coffee": {
      const sip = beat(40, 10, 24);
      body({ look: sip ? [1, -1] : [0, 0], eyes: sip || lid ? "shut" : "open", mouth: sip ? "" : "smile", right: "front", tip: beat(16, 8) ? 1 : 0 });
      const cy = sip ? 15 : 18;
      const cx = sip ? 17 : 24;
      box(cx, cy, 6, 6, "W");
      box(cx, cy, 6, 1, "S");
      box(cx + 6, cy + 1, 2, 1, "W");
      box(cx + 7, cy + 2, 1, 2, "W");
      box(cx + 6, cy + 4, 1, 1, "W");
      if (!sip) for (let i = 0; i < 2; i++) for (let j = 0; j < 4; j++) if ((t + j) % 8 < 6) box(cx + 1 + i * 3 + ((j + (t >> 2)) % 2), cy - 3 - j, 1, 1, "G");
      break;
    }
    case "sleep": {
      const slow = t % 32;
      body({ y: 2, flat: slow < 16 ? 4 : 3, eyes: "shut", mouth: slow < 16 ? "o" : "flat", tip: 2 });
      for (let i = 0; i < 2; i++) {
        const up = (t + i * 16) % 32;
        if (up < 26) stamp(23 + ((up >> 3) % 2) + i * 3, 11 - up / 2.6, up > 18 ? ["GG", "GG"] : Z);
      }
      break;
    }
  }
  return g.map((r) => r.join(""));
}
/* L'image montrée quand la personne ne veut pas d'animation. */
export const STILL: Record<Mood, number> = { hello: 8, listen: 6, ready: 20, work: 8, read: 20, mail: 9, call: 8, done: 7, love: 6, dance: 2, oops: 9, coffee: 6, sleep: 10 };
