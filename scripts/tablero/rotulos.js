// Rótulos de muestra, en SVG. Los de los locales de verdad no van en el repositorio: se pasan con --rotulos
const S = (w, h, t) => `<svg xmlns="http://www.w3.org/2000/svg" width="${w}" height="${h}" viewBox="0 0 ${w} ${h}" font-family="Liberation Sans, Arial, sans-serif" font-weight="700" text-anchor="middle">${t}</svg>`
export default {
  'kebab-cartel': S(200, 56, '<rect width="200" height="56" fill="#fff"/><text x="100" y="40" font-size="36" fill="#1c1c1e">KEBAB</text>'),
  'kebab-toldo': S(200, 24, '<rect width="200" height="24" fill="#2b2f3a"/><text x="100" y="18" font-size="16" fill="#fff">KEBAB</text>'),
  'pizza-cartel': S(200, 120, '<ellipse cx="100" cy="60" rx="98" ry="58" fill="#fff"/><text x="100" y="73" font-size="38" fill="#d8232a">PIZZA</text>'),
  'pizza-carta': S(200, 70, `<rect width="200" height="70" fill="#a81f33"/>${[0, 1, 2, 3].map((i) => `<rect x="${6 + i * 48}" y="6" width="44" height="7" fill="#3f6bc4"/>${[0, 1, 2, 3, 4, 5].map((k) => `<rect x="${9 + i * 48}" y="${18 + k * 8}" width="${26 + ((i * 7 + k * 5) % 12)}" height="2.500" fill="#f3d9d2"/>`).join('')}`).join('')}`),
}
