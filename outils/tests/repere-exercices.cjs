// Tests de Repère (version iPhone construite dans repere/) : mises en situation R01 à R10,
// mode « je formule moi-même », bilan qualitatif, 4 niveaux de besoin, onglet Carnet.
// Usage, depuis la racine du dépôt (après python3 outils/repere-pwa/construire.py) :
//   node outils/tests/repere-exercices.cjs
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
const test = async (nom, fn) => { try { await fn(); ok.push(nom); } catch (e) { fail.push(nom + ' → ' + (e.message || e).toString().slice(0, 400)); } };
const INVENTE = /\d+\s?%|\d[\d\s]*€|garanti|certifi|beaucoup de (caves|clients)/i;

(async () => {
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/repere/`;
  const b = await chromium.launch(), c = await b.newContext({...devices['iPhone 13'], serviceWorkers: 'block'}), p = await c.newPage();
  p.setDefaultTimeout(4000); const erreurs = []; p.on('pageerror', e => erreurs.push(e.message));
  p.on('dialog', d => d.accept());
  await p.goto(base); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  const ev = (fn, a) => p.evaluate(fn, a);

  await test('Navigation : onglets Exercices et Carnet, mode guidé conservé', async () => {
    const nav = await p.$$eval('.app-nav .nav-item', l => l.map(x => x.textContent));
    assert.deepStrictEqual(nav, ['Accueil', 'Découverte', 'Exercices', 'Pitch', 'Carnet']);
    await p.click('.nav-item[data-view="discovery"]'); await p.waitForTimeout(150);
    assert(await p.isVisible('text=Le prospect répond'));
    const n = await p.$$eval('.dv-stack', l => l[l.length - 1].children.length); assert(n > 1, 'choix visibles en mode guidé');
    await p.click('.nav-item[data-view="notes"]'); await p.waitForTimeout(150);
    assert(await p.isVisible('h1:has-text("Mon carnet")'));
  });

  const ex = await ev(() => EXERCICES.map(e => ({id: e.id, titre: e.titre, choix: e.choix.map(x => [x[0], x[1], x[2]]), retenir: e.retenir})));
  for (const e of ex) {
    await test(`${e.id} · ${e.titre} : retours qualitatifs expliqués, rien d’inventé`, async () => {
      assert.strictEqual(e.choix.filter(x => x[1] === 'juste').length, 1, 'une seule réponse juste');
      assert(e.choix.some(x => x[1] !== 'juste'), 'réponses ambiguës présentes');
      const juste = e.choix.find(x => x[1] === 'juste');
      assert(!INVENTE.test(juste[0] + ' ' + e.retenir), 'chiffre ou référence inventés dans la bonne réponse');
      await p.click('.nav-item[data-view="exercices"]'); await p.waitForTimeout(100);
      if (await p.isVisible('text=← Tous les exercices')) { await p.click('text=← Tous les exercices'); await p.waitForTimeout(100); }
      await p.click(`button:has-text("${e.id} · ")`); await p.waitForTimeout(100);
      // les propositions restent cachées tant que l'on n'a pas demandé à les voir
      assert(!(await p.isVisible(`button:has-text(${JSON.stringify(juste[0].slice(0, 25))})`)), 'propositions visibles trop tôt');
      await p.fill('.autonome textarea', 'Si je comprends bien, qu’est-ce qui compte le plus pour vous ?');
      await p.click('button:has-text("Voir les propositions")'); await p.waitForTimeout(100);
      const mauvais = e.choix.findIndex(x => x[1] !== 'juste');
      await p.click(`.dv-stack button >> nth=${mauvais}`); await p.waitForTimeout(100);
      const txt = await p.textContent('.retour');
      assert(txt.includes(e.choix[mauvais][2]), 'explication absente');
      assert(/Les indices dans l’échange/.test(txt) && /Une réponse plus juste/.test(txt) && /Votre phrase/.test(txt));
      const ij = e.choix.findIndex(x => x[1] === 'juste');
      await p.click(`.dv-stack button >> nth=${ij}`); await p.waitForTimeout(100);
      assert(/Juste/.test(await p.textContent('.retour h3')));
    });
  }

  await test('Formulation libre : repères indicatifs sur chiffre, promesse, qualification', async () => {
    const r = await ev(() => reperesFormulation('Vous économiserez 50 % et je trouverai tous les défauts, garanti.').map(x => x[0]));
    assert(r.filter(x => x === 'warn').length >= 3, JSON.stringify(r));
    const r2 = await ev(() => reperesFormulation('Si je résume : la priorité, c’est le fond des cuves ?').map(x => x[0]));
    assert(!r2.includes('warn'), JSON.stringify(r2));
  });

  await test('Bilan pédagogique : qualitatif, expliqué, sans note chiffrée', async () => {
    await ev(() => { exCourant = null; go('exercices'); }); await p.waitForTimeout(100);
    const t = await p.textContent('.bilan');
    assert(/Acquis/.test(t), t.slice(0, 200)); assert(!/\/\s?100|\d+\s?%|score/i.test(t));
    assert(/Admettre l’absence de besoin \(R01\)/.test(t));
  });

  await test('Mode « je formule moi-même » dans la découverte : réponses cachées puis révélées, phrase gardée au carnet', async () => {
    await p.click('.nav-item[data-view="discovery"]'); await p.waitForTimeout(150);
    await p.check('.autonome-toggle input'); await p.waitForTimeout(150);
    const cachee = await p.$$eval('.dv-stack', l => l[l.length - 1].hidden); assert(cachee, 'choix non masqués');
    await p.fill('.autonome textarea', 'Comment faites-vous aujourd’hui ?'); await p.click('button:has-text("Voir les propositions")'); await p.waitForTimeout(100);
    assert(!(await p.$$eval('.dv-stack', l => l[l.length - 1].hidden)));
    await p.uncheck('.autonome-toggle input'); await p.waitForTimeout(100);
    assert(!(await p.$$eval('.dv-stack', l => l[l.length - 1].hidden)), 'mode guidé non rétabli');
    await p.click('.nav-item[data-view="notes"]'); await p.waitForTimeout(150);
    assert(await p.isVisible('text=« Comment faites-vous aujourd’hui ? »'));
  });

  await test('Vocabulaire : 4 niveaux de besoin et 5 familles, carte par prospect', async () => {
    await p.click('.nav-item[data-view="home"]'); await p.waitForTimeout(100);
    await p.click('summary:has-text("Les 4 niveaux du besoin")');
    const t = await p.textContent('details:has(summary:has-text("Les 4 niveaux du besoin"))');
    for (const m of ['Demande exprimée', 'Besoin réel', 'Besoin prioritaire', 'Déclencheur d’achat', 'Fonctionnel', 'Économique', 'Sécurité', 'Confort, simplicité', 'Psychologique, relationnel']) assert(t.includes(m), m);
    await ev(() => { path = [{node: 'depart', question: 'Q', text: 'Entrer nous inquiète.', signal: 'sécurité', next: 'fin:securite'}]; node = 'fin:securite'; resetReview(); reviewedNeed = 'securite'; go('discovery'); });
    await p.waitForTimeout(150);
    const n = await p.textContent('.niveaux');
    assert(/Entrer nous inquiète/.test(n) && /à faire confirmer/.test(n) && /Famille : Sécurité/.test(n), n);
  });

  await test('Aucune erreur JavaScript', () => assert.deepStrictEqual(erreurs, []));
  await b.close(); server.close();
  console.log(ok.map(x => 'OK   ' + x).join('\n'));
  if (fail.length) { console.log(fail.map(x => 'ÉCHEC ' + x).join('\n')); process.exitCode = 1; }
  console.log(`\n${ok.length} réussis, ${fail.length} en échec.`);
})().catch(e => { console.error(e); process.exitCode = 1; server.close(); });
