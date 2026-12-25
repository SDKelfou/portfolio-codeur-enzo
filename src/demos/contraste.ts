function lumiere(hex: string) {
  const [r, v, b] = [1, 3, 5].map((i) => {
    const c = parseInt(hex.slice(i, i + 2), 16) / 255;
    return c <= 0.04045 ? c / 12.92 : ((c + 0.055) / 1.055) ** 2.4;
  });
  return 0.2126 * r + 0.7152 * v + 0.0722 * b;
}

export function contraste(a: string, b: string) {
  const [clair, sombre] = [lumiere(a), lumiere(b)].sort((x, y) => y - x);
  return (clair + 0.05) / (sombre + 0.05);
}

export function encre(fond: string) {
  const noir = "#0e0e10";
  const blanc = "#ffffff";
  return contraste(fond, noir) >= contraste(fond, blanc) ? noir : blanc;
}
