// Cas tarifaires de Terrain (BI), repris des fiches tarifaires 2028 du BP V17 (agricole, industrielle,
// bâtiments et ouvrages, 6 novembre 2026). Chaque exemple imprimé sur une fiche doit tomber juste dans BI.
// Usage, depuis la racine du dépôt :  node outils/tests/terrain-tarifs.cjs
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const {chromium} = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json'};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(res);
});

// [nom, secteur, valeurs du calcul, total attendu sans rapport, total attendu avec rapport]
const AGRI = [
  ['4 petites cuves', {p: 4}, 1000, 1450],
  ['10 petites cuves', {p: 10}, 1600, 2500],
  ['5 petites + 5 grandes', {p: 5, g: 5}, 1800, 2700],
  ['8 grandes cuves', {g: 8}, 1680, 2400],
  ['6 petites cuves', {p: 6}, 1120, 1660],
  ['12 petites cuves', {p: 12}, 1840, 2920],
  ['10 petites, Carnet −10 % sur les cuves', {p: 10, carnet: true}, 1480, 2380],
  ['2 petites, 200 km facturés au-delà de 1 h 30', {p: 2, loin: true, km: 200}, 1120, 1570],
  ['1 grande + charpente 400 m² (2 tranches, sans second forfait)', {g: 1, bat: 2}, 1000, 1450],
  ['10 petites + 2 salles de cave voûtée', {p: 10, bat: 2}, 1920, 2820]
];
const INDUS = [
  ['8 cuves de process', {proc: 8}, {}, 1880, 2600],
  ['6 cuves neuves, fabricant', {neuve: 6}, {}, 1560, 2100],
  ['Foyer de chaudière, avant arrêt', {chaud: 1}, {arret: true}, 2530, 3430],
  ['Un réservoir sprinkler', {spr: 1}, {}, 1300, 1750],
  ['8 cuves de laiterie, hygiène', {proc: 8}, {hyg: true}, 2040, 2760],
  ['10 cuves et 1 chaudière, 2 jours', {proc: 10, chaud: 1}, {days: '2'}, 4400, 6200],
  ['1 cuve de process seule', {proc: 1}, {}, 1300, 1750],
  ['8 cuves, Carnet −10 % (2 journées par an)', {proc: 8}, {contrat: '0.1'}, 1692, 2412],
  ['3 cuves par trappe de 42 cm (+ 0,5 unité chacune)', {proc: 3}, {acces: 3}, 1320, 1770]
];
const BAT = [
  ['Pont à 4 piles creuses', {pile: 4}, {}, 1300, 1750],
  ['Pont caisson, 6 travées et 2 piles', {trav: 6, pile: 2}, {}, 1880, 2600],
  ['Viaduc, 12 piles creuses, 2 jours', {pile: 12}, {days: '2'}, 3120, 4200],
  ['Charpente d’entrepôt, 1 200 m²', {charp: 6}, {}, 1560, 2100],
  ['Caves voûtées, 3 salles', {cave: 3}, {}, 1300, 1750],
  ['Galerie technique, 200 m', {gal: 4}, {}, 1300, 1750]
];

(async () => {
  await new Promise(r => server.listen(0, r));
  const b = await chromium.launch(), p = await b.newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(e.message));
  await p.goto(`http://localhost:${server.address().port}/terrain/`); await p.waitForTimeout(300);
  const ok = [], fail = [];
  const verif = (nom, obtenu, attendu) => { try { assert.deepStrictEqual(obtenu, attendu); ok.push(nom); } catch (e) { fail.push(`${nom} → obtenu ${JSON.stringify(obtenu)}, attendu ${JSON.stringify(attendu)}`); } };
  for (const [nom, v, sans, avec] of AGRI) {
    const r = await p.evaluate(v => [calcAgri({g: 0, p: 0, ...v}).total, calcAgri({g: 0, p: 0, ...v, rapport: true}).total], v);
    verif('Agricole · ' + nom, r, [sans, avec]);
  }
  for (const [sect, cas] of [['indus', INDUS], ['bat', BAT]]) for (const [nom, qty, o, sans, avec] of cas) {
    const r = await p.evaluate(([s, qty, o]) => [calcIU({qty, days: 'auto', ...o}, {secteur: s}).total, calcIU({qty, days: 'auto', ...o, rap: true}, {secteur: s}).total].map(x => Math.round(x)), [sect, qty, o]);
    verif((sect === 'indus' ? 'Industriel · ' : 'Bâtiments · ') + nom, r, [sans, avec]);
  }
  verif('Aucune erreur JavaScript', erreurs, []);
  await b.close(); server.close();
  console.log(ok.map(x => 'OK   ' + x).join('\n'));
  if (fail.length) { console.log(fail.map(x => 'ÉCHEC ' + x).join('\n')); process.exitCode = 1; }
  console.log(`\n${ok.length} réussis, ${fail.length} en échec.`);
})().catch(e => { console.error(e); process.exitCode = 1; server.close(); });
