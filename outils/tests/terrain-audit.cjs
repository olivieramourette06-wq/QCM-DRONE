// Tests de non-régression de l'audit du 6 novembre 2026 (Terrain + données personnelles + caches).
// Usage, depuis la racine du dépôt :  node outils/tests/terrain-audit.cjs
// Nécessite Playwright (Chromium). Lance un petit serveur local, rien n'est envoyé en ligne.
'use strict';
const http = require('http'), fs = require('fs'), path = require('path'), assert = require('assert');
const {chromium, devices} = require('playwright');
const ROOT = path.resolve(__dirname, '..', '..');
const TYPES = {'.html': 'text/html', '.js': 'text/javascript', '.css': 'text/css', '.json': 'application/json', '.webmanifest': 'application/manifest+json', '.png': 'image/png', '.svg': 'image/svg+xml'};
const server = http.createServer((req, res) => {
  let p = decodeURIComponent(req.url.split('?')[0]); if (p.endsWith('/')) p += 'index.html';
  const f = path.join(ROOT, p); if (!f.startsWith(ROOT) || !fs.existsSync(f)) { res.writeHead(404); return res.end(); }
  res.writeHead(200, {'Content-Type': TYPES[path.extname(f)] || 'application/octet-stream'}); fs.createReadStream(f).pipe(res);
});
const ok = [], fail = [];
const test = async (nom, fn) => { try { await fn(); ok.push(nom); } catch (e) { fail.push(nom + ' → ' + (e.message || e)); } };

(async () => {
  // Données personnelles : aucune dans les fichiers publiés.
  await test('P0 · aucune donnée personnelle dans le code publié', () => {
    // motifs encodés pour ne pas les écrire en clair dans le dépôt public
    const interdits = ['YnVmZm9u', 'YW1vdXJldHRl', 'YWJlaWxsZQ=='].map(s => new RegExp(Buffer.from(s, 'base64').toString(), 'i'));
    const fichiers = [];
    const parcourir = d => fs.readdirSync(d, {withFileTypes: true}).forEach(e => {
      if (['.git', 'node_modules'].includes(e.name)) return;
      const p = path.join(d, e.name);
      if (e.isDirectory()) parcourir(p); else if (/\.(js|html|css|json|webmanifest|py|md|txt|cjs|mjs)$/.test(e.name) && !p.endsWith('communes.js')) fichiers.push(p);
    });
    parcourir(ROOT);
    const trouves = fichiers.flatMap(f => { const t = fs.readFileSync(f, 'utf8'); return interdits.filter(r => r.test(t)).map(r => path.relative(ROOT, f) + ' ' + r); });
    assert.deepStrictEqual(trouves, []);
  });
  await test('P0 · le service worker du QCM n’efface que ses caches', () => {
    const t = fs.readFileSync(path.join(ROOT, 'sw.js'), 'utf8');
    assert(/k\.startsWith\('qcm-'\)/.test(t), 'filtre qcm- absent');
  });

  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}`;
  const b = await chromium.launch(), c = await b.newContext(devices['iPhone 13']), p = await c.newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(e.message));
  await p.goto(base + '/terrain/'); await p.waitForTimeout(400);
  const ev = (fn, a) => p.evaluate(fn, a);

  // Faisabilité : T01 à T09 (règles internes actuelles)
  const F = (sect, a) => ev(([s, a]) => { const f = faisabilite(s, a); return {niveau: f.niveau, executable: f.executable, n: f.bloquants.length}; }, [sect, a]);
  const complet = {q1: 'Oui', q2: 'Oui', q3: 'Non', q4: 'Oui', q5: 'Oui', sinistre: 'Non', attente: 'Non', delai: 'plus d’un mois', route: 'moins de 1 h 30', vendredi: 'Oui', qty: {proc: 2}, ouv: {l: 60, h: 60}};
  await test('Base · dossier industriel complet = vert et exécutable', async () => { const r = await F('indus', complet); assert.strictEqual(r.niveau, 'ok'); assert(r.executable); });
  await test('T01 · ouverture 39 cm = rouge', async () => { const r = await F('indus', {...complet, ouv: {l: 39, h: 60}}); assert.strictEqual(r.niveau, 'bad'); assert(!r.executable); });
  await test('T02 · ouverture 42 cm = orange, à valider sur place', async () => { const r = await F('indus', {...complet, ouv: {l: 42, h: 60}}); assert.strictEqual(r.niveau, 'warn'); });
  await test('T03 · 50 cm mais questions de sécurité vides = non exécutable', async () => { const r = await F('indus', {ouv: {l: 50, h: 50}, qty: {proc: 1}}); assert(!r.executable); });
  await test('T04 · ATEX = rouge', async () => { const r = await F('indus', {...complet, q3: 'Oui'}); assert.strictEqual(r.niveau, 'bad'); });
  await test('T05 · ouvrage non arrêté / non consigné = rouge', async () => { const r = await F('indus', {...complet, q4: 'Non'}); assert.strictEqual(r.niveau, 'bad'); });
  await test('T06 · personne du site absente = orange BLOQUANT', async () => { const r = await F('indus', {...complet, q5: 'Non'}); assert.strictEqual(r.niveau, 'warn'); assert(!r.executable); });
  await test('T07 · sinistre = rouge', async () => { const r = await F('indus', {...complet, sinistre: 'Oui'}); assert.strictEqual(r.niveau, 'bad'); });
  await test('T08 · 41 °C = rouge', async () => { const r = await F('indus', {...complet, temp: '41'}); assert.strictEqual(r.niveau, 'bad'); });
  await test('T09 · MASE exigé = rouge', async () => { const r = await F('indus', {...complet, habil: ['MASE']}); assert.strictEqual(r.niveau, 'bad'); });
  await test('Orange informatif (route longue) reste exécutable', async () => { const r = await F('indus', {...complet, route: '1 h 30 à 3 h'}); assert.strictEqual(r.niveau, 'warn'); assert(r.executable); });

  // Signature d'un dossier rouge : uniquement un constat, jamais un bon d'intervention
  await test('P0 · une signature ne rend pas exécutable un dossier rouge', async () => {
    const id = await ev(() => { const d = nouveau('indus'); Object.assign(d.q, {q1: 'Non'}); save(true); return d.id; });
    await p.goto(base + '/terrain/#/d/' + id + '/bon'); await p.waitForTimeout(400);
    assert(await p.isVisible('text=constat de visite'), 'bandeau constat absent');
    await ev(id => { const d = S.dossiers.find(x => x.id === id); d.bon.sigPilote = {img: 'data:,', at: Date.now()}; save(true); }, id);
    await p.goto(base + '/terrain/#/'); await p.goto(base + '/terrain/#/d/' + id + '/bon'); await p.waitForTimeout(300);
    // simule la validation de la signature client par le même chemin que l'appli
    await ev(() => { signer = (t, cb) => cb('data:,'); });
    await p.click('[data-sig="client"]'); await p.waitForTimeout(200);
    const b = await ev(id => S.dossiers.find(x => x.id === id).bon, id);
    assert.strictEqual(b.mode, 'constat'); assert(b.faisSign.bloquants.length > 0);
    const html = await ev(id => htmlBon(S.dossiers.find(x => x.id === id)), id);
    assert(/Constat de visite/.test(html) && /ne vaut pas autorisation/.test(html), 'PDF sans mention constat');
  });

  // Chiffrage : exemples de l'audit + alertes indépendantes du rapport (T10)
  const A = (pp, o = {}) => ev(([pp, o]) => calcAgri({p: pp, g: 0, ...o}).total, [pp, o]);
  const I = (qty, o = {}) => ev(([qty, o]) => { const r = calcIU({qty, days: 'auto', ...o}, {secteur: 'indus'}); return {total: r.total, al: r.al.map(a => a[0] + ':' + a[1])}; }, [qty, o]);
  await test('Prix · agricole 4 / 6 / 12 petites cuves = 1 000 / 1 120 / 1 840 € HT', async () => { assert.deepStrictEqual([await A(4), await A(6), await A(12)], [1000, 1120, 1840]); });
  await test('Prix · industriel 1 / 8 cuves de process = 1 300 / 1 880 € HT', async () => { assert.deepStrictEqual([(await I({proc: 1})).total, (await I({proc: 8})).total], [1300, 1880]); });
  await test('T10 · rapport sur une journée sous-occupée : l’alerte rouge reste', async () => {
    const r = await I({proc: 3}, {days: '1', rap: true});
    assert(r.al.some(a => a.startsWith('bad:Moins de 5 unités')), JSON.stringify(r.al));
    assert(r.al.some(a => a.includes('Localisation')));
  });
  await test('T10 bis · rapport sur une journée surchargée : l’alerte reste', async () => { const r = await I({proc: 12}, {days: '1', rap: true}); assert(r.al.some(a => a.includes('Plus de 10 unités'))); });

  // Restauration : un dossier plus récent dans le fichier est proposé et appliqué en fusion
  await test('P1 · restauration : le plus récent gagne, copie de sécurité, annulation', async () => {
    const r = await ev(() => {
      const d = nouveau('agri'); d.q.client = 'Ancien'; d.maj = 1000; save(true);
      const signe = nouveau('agri'); signe.q.client = 'Signé'; signe.bon.signe = true; signe.maj = 1000; save(true);
      const fichier = JSON.parse(JSON.stringify({format: 'terrain-sauvegarde', version: 2, ...S}));
      fichier.dossiers.find(x => x.id === d.id).q.client = 'Récent'; fichier.dossiers.find(x => x.id === d.id).maj = 5000;
      const fs2 = fichier.dossiers.find(x => x.id === signe.id); fs2.bon.signe = false; fs2.maj = 5000;
      fichier.dossiers.push({id: 'casse'});
      const cmp = comparerSauvegarde(fichier);
      appliquerSauvegarde(fichier, 'fusion');
      const apres = [S.dossiers.find(x => x.id === d.id).q.client, S.dossiers.find(x => x.id === signe.id).bon.signe];
      annulerRestauration();
      return {cmp, apres, annule: S.dossiers.find(x => x.id === d.id).q.client};
    });
    assert.strictEqual(r.cmp.plusRecents, 1); assert.strictEqual(r.cmp.proteges, 1); assert.strictEqual(r.cmp.invalides, 1);
    assert.deepStrictEqual(r.apres, ['Récent', true]);
    assert.strictEqual(r.annule, 'Ancien');
  });
  await test('P1 · restauration d’une sauvegarde à l’ancien format', async () => {
    const n = await ev(() => { const old = {reglages: {}, dossiers: [{id: 'vieux1', secteur: 'agri', q: {}, bon: {}, maj: 1}]}; return comparerSauvegarde(old).nouveaux; });
    assert.strictEqual(n, 1);
  });
  await test('Aucune erreur JavaScript', () => assert.deepStrictEqual(erreurs, []));

  await b.close(); server.close();
  console.log(ok.map(x => 'OK   ' + x).join('\n'));
  if (fail.length) { console.log(fail.map(x => 'ÉCHEC ' + x).join('\n')); process.exitCode = 1; }
  console.log(`\n${ok.length} réussis, ${fail.length} en échec.`);
})().catch(e => { console.error(e); process.exitCode = 1; server.close(); });
