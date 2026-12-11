// The names a link preview uses: the built-in pieces and the painters (api/og.js, api/og-img.js).
export const PIECES = {
  liebestraum: 'Liebestraum No.3 — Liszt',
  bumblebee: 'Flight of the Bumble-Bee — Rimsky-Korsakov',
  mountainking: 'In the Hall of the Mountain King — Grieg',
  clairdelune: 'Clair de lune — Debussy',
  gymnopedie: 'Gymnopédie No.1 — Satie',
  furelise: 'Für Elise — Beethoven',
  entertainer: 'The Entertainer — Joplin',
  toccata: 'Toccata in D minor — Bach',
  fantaisie: 'Fantaisie-Impromptu — Chopin',
  promenade: 'Promenade — Mussorgsky',
  fifth: 'Symphony No.5 — Beethoven',
  silentnight: 'Silent Night — Gruber',
  jinglebells: 'Jingle Bells — Pierpont',
  otannenbaum: 'O Tannenbaum — Traditional',
  wewishyou: 'We Wish You a Merry Christmas — Traditional',
  deckthehalls: 'Deck the Halls — Traditional',
  joytotheworld: 'Joy to the World — Handel',
};
export const ARTISTS = {
  raffel: 'RafFel', lichtenstein: 'Roy Lichtenstein', klee: 'Paul Klee', delaunay: 'Robert Delaunay', picasso: 'Picasso',
  kusama: 'Kusama', pollock: 'Pollock', kandinsky: 'Kandinsky', miro: 'Miró', mondrian: 'Mondrian', bauhaus: 'Bauhaus',
  rothko: 'Rothko', matisse: 'Matisse', bulge: 'Vasarely', arcs: 'Stella', bloom: 'Sam Francis', spiral: 'Hilma af Klint',
  gold: 'Gustav Klimt', pop: 'Keith Haring', wave: 'Bridget Riley', mitchell: 'Joan Mitchell', monet: 'Claude Monet',
  hokusai: 'Katsushika Hokusai', thomas: 'Alma Thomas',
};
// the short name in a fusion's line (several painters)
export const SHORT = {
  raffel: 'RafFel', lichtenstein: 'Lichtenstein', klee: 'Klee', delaunay: 'Delaunay', picasso: 'Picasso', kusama: 'Kusama',
  pollock: 'Pollock', kandinsky: 'Kandinsky', miro: 'Miró', mondrian: 'Mondrian', bauhaus: 'Bauhaus', rothko: 'Rothko', matisse: 'Matisse',
  bulge: 'Vasarely', arcs: 'Stella', bloom: 'Sam Francis', spiral: 'af Klint', gold: 'Klimt', pop: 'Haring', wave: 'Bridget Riley',
  mitchell: 'Joan Mitchell', monet: 'Monet', hokusai: 'Hokusai', thomas: 'Alma Thomas',
};
// the painters on a link: ?artist= first, then ?with=k.v,… (known ones, each once, at most 4)
export const castOf = (q) => {
  const L = [];
  for (const k of [String(q.artist || '')].concat(String(q.with || '').split(',').map((x) => x.split('.')[0]))) if (ARTISTS[k] && !L.includes(k)) L.push(k);
  return L.slice(0, 4);
};
// the names of those who played a Spolu link (?ns=a,b,… or the older ?n= &n2=)
export const spNames = (q) => {
  const cl = (x) => String(x || '').replace(/[<>\u0000-\u001f]/g, '').trim().slice(0, 24);
  return (q.ns != null ? String(q.ns).split(',') : [q.n, q.n2]).map(cl).filter(Boolean).slice(0, 8);
};
