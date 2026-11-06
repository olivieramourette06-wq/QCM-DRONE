// Tests du module commercial de Terrain (BI) : prospects, découverte en 6 étapes, besoins, argumentaire,
// passage prospect → dossier. Scénarios C01 à C10 du prompt directeur V3.
// Usage, depuis la racine du dépôt :  node outils/tests/terrain-prospects.cjs
// Nécessite Playwright (Chromium). Petit serveur local, rien n'est envoyé en ligne.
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
  await new Promise(r => server.listen(0, r));
  const base = `http://localhost:${server.address().port}/terrain/`;
  const b = await chromium.launch(), c = await b.newContext(devices['iPhone 13']), p = await c.newPage();
  const erreurs = []; p.on('pageerror', e => erreurs.push(e.message));
  await p.goto(base); await p.evaluate(() => localStorage.clear()); await p.reload(); await p.waitForTimeout(300);
  const ev = (fn, a) => p.evaluate(fn, a);
  const aller = async h => { await p.goto(base + h); await p.waitForTimeout(250); };
  let pid;

  await test('Fiche prospect · créer, nommer, retrouver après rechargement et par la recherche', async () => {
    await p.click('text=＋ Nouveau prospect'); await p.waitForTimeout(250);
    pid = (await p.evaluate(() => location.hash)).split('/')[2];
    await p.fill('[data-pk="entreprise"]', 'Cave du Test');
    await p.fill('[data-pk="contacts.0.nom"]', 'M. Martin'); await p.fill('[data-pk="contacts.0.tel"]', '0600000000');
    await p.fill('[data-pk="cp"]', '83170'); await p.fill('[data-pk="ville"]', 'Brignoles');
    await p.reload(); await p.waitForTimeout(250);
    assert.strictEqual(await p.inputValue('[data-pk="entreprise"]'), 'Cave du Test');
    await aller('#/'); assert(await p.isVisible('.prospect >> text=Cave du Test'));
    await p.fill('#search', 'zzz'); assert(!(await p.isVisible('.prospect'))); await p.fill('#search', 'cave du'); assert(await p.isVisible('.prospect'));
  });

  await test('C02 · découverte incomplète enregistrée puis reprise', async () => {
    await aller(`#/p/${pid}/decouverte`);
    await p.fill('[data-rep="situation"]', 'Douze cuves béton, inspectées au seau et à la lampe.');
    await p.reload(); await p.waitForTimeout(250);
    assert.strictEqual(await p.inputValue('[data-rep="situation"]'), 'Douze cuves béton, inspectées au seau et à la lampe.');
    const etats = await p.$$eval('.et[data-et^="e"]', l => l.map(x => x.className));
    assert(etats[0].includes('et-ok') && etats[1].includes('et-approfondir'), etats.join('|'));
    assert.strictEqual(await ev(id => prospect(id).statut, pid), 'decouverte');
  });

  await test('C03 · navigation libre, question personnelle, état « sans objet »', async () => {
    await p.click('[data-et="e5"]'); await p.waitForTimeout(150);
    assert(await p.isVisible('h2 >> text=5.'));
    await p.click('#d-addq'); await p.fill('[data-pq="0"]', 'Qui décide du budget ?'); await p.fill('[data-pr="0"]', 'Le conseil, en mars.');
    await p.click('[data-et="e4"]'); await p.selectOption('[data-etat]', 'sansobjet'); await p.waitForTimeout(150);
    const r = await ev(id => { const dc = prospect(id).decouvertes[0]; return {perso: dc.perso.e5[0], etat: dc.etapes.e4.etat}; }, pid);
    assert.deepStrictEqual(r, {perso: {q: 'Qui décide du budget ?', r: 'Le conseil, en mars.'}, etat: 'sansobjet'});
  });

  await test('C01 · prospect sans besoin confirmé (« tout fonctionne bien ») : enregistré, rien n’est choisi ni poussé', async () => {
    await p.click('[data-et="e2"]'); await p.fill('[data-rep="difficulte"]', 'Rien de particulier, tout fonctionne bien.');
    await p.click('[data-et="synth"]'); await p.waitForTimeout(150);
    const r = await ev(id => { const x = prospect(id); return {prio: x.besoins.prioritaire, statut: x.statut, s: syntheseAuto(x)}; }, pid);
    assert.strictEqual(r.prio, ''); assert.strictEqual(r.statut, 'decouverte');
    assert(r.s.manquants.includes('besoin prioritaire') && /à approfondir/.test(r.s.phrase));
    assert(await p.isVisible('.a-app'));
    await p.fill('#s-txt', 'Ma synthèse provisoire.'); assert.strictEqual(await ev(id => prospect(id).synthese, pid), 'Ma synthèse provisoire.');
  });

  await test('C04 · plusieurs besoins : le prioritaire est choisi à la main, un seul, tracé dans l’historique', async () => {
    await aller(`#/p/${pid}/argu`); assert(await p.isVisible('text=Choisis d’abord le besoin prioritaire'));
    await aller(`#/p/${pid}/besoins`);
    await p.check('input[name="prio"][value="etat"]'); await p.check('input[name="prio"][value="securite"]');
    const r = await ev(id => { const x = prospect(id); return {prio: x.besoins.prioritaire, statut: x.statut, h: x.historique.map(h => h.texte)}; }, pid);
    assert.strictEqual(r.prio, 'securite'); assert.strictEqual(r.statut, 'priorite');
    assert(r.h.some(t => /Besoin prioritaire choisi : Sécurité/i.test(t)), r.h.join(' | '));
  });

  await test('C05 + C06 · sécurité prioritaire, coût décisif (gardés distincts) ; argumentaire besoin → bénéfice → preuve → proposition → validation', async () => {
    await p.fill('[data-pk="besoins.conditions"]', 'Que le coût reste inférieur à une journée d’arrêt.');
    await p.check('[data-pk="besoins.secondaires"][value="couts"]');
    await aller(`#/p/${pid}/argu`);
    const txt = await p.textContent('#ppane');
    const ordre = ['A. Je reformule', 'C. Bénéfice', 'D. Preuves', 'E. Proposition', 'I. Question de validation'].map(t => txt.indexOf(t));
    assert(ordre.every((v, i) => v >= 0 && (!i || v > ordre[i - 1])), 'ordre ' + ordre);
    assert(/Suggestions de l’outil/.test(txt) && /coût reste inférieur/.test(txt));
    const bx = await ev(id => prospect(id).besoins, pid); assert.strictEqual(bx.prioritaire, 'securite'); assert(bx.secondaires.includes('couts') && /coût/.test(bx.conditions), 'priorité et déclencheur confondus');
    assert(!/\d+\s?%|\d[\d\s]*€|ROI|certifi[ée]/i.test(txt.replace(/Aucun gain chiffré/, '')), 'chiffre ou promesse inventés');
  });

  let d1;
  await test('C07 + C08 · dossier créé depuis la fiche : lien permanent, contexte figé, identité « à confirmer », technique jamais préremplie', async () => {
    await aller(`#/p/${pid}/dossiers`); await p.click('#pd-creer'); await p.waitForTimeout(500);
    d1 = (await p.evaluate(() => location.hash)).split('/')[2];
    const r = await ev(([id, pid]) => { const d = dossier(id); return {client: d.q.client, src: d.q.__src, q1: d.q.q1, ouv: d.q.ouv, qty: d.q.qty, pid: d.prospectId, prio: d.contexte.besoins.prioritaire, statut: prospect(pid).statut}; }, [d1, pid]);
    assert.strictEqual(r.client, 'Cave du Test'); assert(r.src.client && r.src.tel);
    assert.strictEqual(r.q1, undefined); assert.strictEqual(r.ouv, undefined); assert.strictEqual(r.qty, undefined);
    assert.strictEqual(r.pid, pid); assert.strictEqual(r.prio, 'securite'); assert.strictEqual(r.statut, 'dossier');
    assert(await p.isVisible('text=Contexte commercial')); assert(await p.isVisible('[data-id="client"] .src'));
    await p.fill('[name="f-client"]', 'Cave du Test SARL'); assert(!(await p.isVisible('[data-id="client"] .src')));
    assert(!(await ev(id => dossier(id).q.__src.client, d1)));
    await ev(id => { prospect(id).besoins.prioritaire = 'couts'; save(true); }, pid);
    assert.strictEqual(await ev(id => dossier(id).contexte.besoins.prioritaire, d1), 'securite', 'contexte non figé');
    assert(/Contexte commercial/.test(await ev(id => htmlDevis(dossier(id)), d1)));
  });

  await test('C09 · plusieurs dossiers par prospect, alerte doublon, refus = rien créé', async () => {
    await aller(`#/p/${pid}/dossiers`);
    const n0 = await ev(() => S.dossiers.length);
    p.once('dialog', dlg => dlg.dismiss()); await p.click('#pd-creer'); await p.waitForTimeout(300);
    assert.strictEqual(await ev(() => S.dossiers.length), n0, 'doublon créé malgré le refus');
    await p.selectOption('#pd-sec', 'indus'); await p.click('#pd-creer'); await p.waitForTimeout(500);
    assert.strictEqual(await ev(id => dossiersDe(prospect(id)).length, pid), 2);
  });

  await test('Erreur pendant la création : aucune création partielle', async () => {
    const r = await ev(id => {
      const x = prospect(id); x.synthese = ''; const avant = JSON.stringify(x), n = S.dossiers.length, vrai = syntheseAuto;
      syntheseAuto = () => { throw new Error('panne'); };
      creerDossierProspect(x, 'agri'); syntheseAuto = vrai;
      return {n: S.dossiers.length - n, meme: JSON.stringify(x) === avant};
    }, pid);
    assert.deepStrictEqual(r, {n: 0, meme: true});
  });

  await test('C10 · requalification « sans suite » : aucun dossier créé, aucun intérêt converti en mission autorisée', async () => {
    const r = await ev(id => {
      const x = prospect(id), n = S.dossiers.length;
      x.statut = 'sanssuite'; save(true);
      const ds = dossiersDe(x);
      return {n: S.dossiers.length - n, statut: x.statut, executables: ds.filter(d => fais(d).executable).length, signes: ds.filter(d => d.bon.signe).length, ds: ds.length};
    }, pid);
    assert.strictEqual(r.n, 0); assert.strictEqual(r.statut, 'sanssuite');
    assert(r.ds >= 2); assert.strictEqual(r.executables, 0, 'un dossier issu d’un simple intérêt est exécutable'); assert.strictEqual(r.signes, 0);
    await aller(`#/p/${pid}/fiche`); assert((await p.textContent('.pill')).includes('Sans suite'));
  });
  await test('Sauvegarde avec prospects, ancienne fiche Repère migrée, fiche jamais effacée avec un dossier', async () => {
    const r = await ev(([pid, d1]) => {
      const f = JSON.parse(JSON.stringify({format: 'terrain-sauvegarde', version: 2, ...S}));
      f.prospects.push({id: 'rep-ancien', type: 'repere-prospect', cible: {id: 'cooperative'}, contact: {entreprise: 'Coop ancienne'}, besoin: {cle: 'suivi', nom: 'Suivi', phrase: 'Suivre ses cuves.'}, reponses: [{q: 'Q ?', r: 'R.'}]});
      const cmp = comparerSauvegarde(f); appliquerSauvegarde(f, 'fusion');
      const m = prospect('rep-ancien');
      S.dossiers = S.dossiers.filter(x => x.id !== d1); save(true);
      return {nv: cmp.prospects, type: m.type, prio: m.besoins.prioritaire, perso: m.decouvertes[0].perso.e1.length, garde: !!prospect(pid), reste: dossiersDe(prospect(pid)).length};
    }, [pid, d1]);
    assert(r.nv >= 2, JSON.stringify(r)); assert.strictEqual(r.type, 'prospect'); assert.strictEqual(r.prio, 'maintenance'); assert.strictEqual(r.perso, 1);
    assert(r.garde); assert.strictEqual(r.reste, 1);
  });

  await test('Dossier dupliqué : reste rattaché au prospect', async () => {
    const r = await ev(id => { const x = prospect(id), d = dossiersDe(x)[0], n = nouveau(d.secteur, d); return {lie: n.prospectId === id && x.dossiers.includes(n.id), ctx: !!n.contexte}; }, pid);
    assert.deepStrictEqual(r, {lie: true, ctx: true});
  });
  await test('Aucune erreur JavaScript', () => assert.deepStrictEqual(erreurs, []));

  await b.close(); server.close();
  console.log(ok.map(x => 'OK   ' + x).join('\n'));
  if (fail.length) { console.log(fail.map(x => 'ÉCHEC ' + x).join('\n')); process.exitCode = 1; }
  console.log(`\n${ok.length} réussis, ${fail.length} en échec.`);
})().catch(e => { console.error(e); process.exitCode = 1; server.close(); });
