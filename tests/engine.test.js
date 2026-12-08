const assert = require('assert');
const D = require('../data.js');
const E = require('../engine.js');
let pass = 0;
function t(name, fn) { try { fn(); pass++; } catch (e) { console.error('ÉCHEC', name, '\n ', e.message); process.exitCode = 1; } }

// Intégrité des données
t('ids uniques', () => { const ids = D.EXERCISES.map(e => e.id); assert.strictEqual(new Set(ids).size, ids.length); });
t('champs des fiches', () => D.EXERCISES.forEach(e => {
  ['nom','comp','type','niveau','duree','env','part','mat','mesure','objectif','etapes','erreurs','corrections','securite','progression','simplifiee'].forEach(k => assert.ok(e[k] !== undefined, e.id + ' sans ' + k));
  e.comp.forEach(c => assert.ok(D.SKILLS[c], e.id + ' comp ' + c));
  e.env.forEach(v => assert.ok(D.ENVS[v], e.id + ' env ' + v));
  e.mat.forEach(m => assert.ok(D.MATERIEL[m], e.id + ' mat ' + m));
}));
t('références programmes', () => D.PROGRAMS.forEach(p => p.semaines.forEach(s => {
  s.exos.forEach(id => assert.ok(E.exoById(D, id), p.id + ' ' + id));
  Object.values(s.alt || {}).forEach(id => assert.ok(E.exoById(D, id), p.id + ' alt ' + id));
  assert.ok(E.exoById(D, s.crit.exo), p.id + ' crit');
})));
t('références diagnostics', () => D.DIAGNOSTICS.forEach(d => {
  d.questions.forEach(q => q.o.forEach(o => o.h.forEach(h => assert.ok(d.hyp[h], d.id + ' hyp ' + h))));
  Object.values(d.hyp).forEach(h => h.exos.forEach(id => assert.ok(E.exoById(D, id), d.id + ' ' + id)));
}));
t('causes → diag', () => D.CAUSES.forEach(c => { if (c.diag) assert.ok(D.DIAGNOSTICS.find(d => d.id === c.diag), c.id); }));
t('symptômes questionnaire → diag', () => D.QUESTIONNAIRE.forEach(q => q.suivi && q.suivi.o.forEach(o => assert.ok(D.DIAGNOSTICS.find(d => d.id === o[1]), o[1]))));

function stateWith(scores, extra) {
  const s = E.emptyState();
  s.profil = { prenom: 'Luc', main: 'droitier', cote: 'droite', objectif: 'finir', materiel: { cible: true, balles: true }, objectifHebdo: 3 };
  s.quest = { scores, symptomes: [], causes: [] };
  return Object.assign(s, extra || {});
}
const SC = { cd: 6, rv: 5, vol: 5, srv: 6, lob: 5, vit: 4, ban: 4, vib: 2, sma: 3, dep: 5, pos: 5, reg: 5 };
const NOW = new Date('2026-12-07T15:00:00');

t('déterminisme', () => {
  const s = stateWith(SC);
  const a = E.generateSession(s, D, { duree: 20, env: 'mur' }, NOW), b = E.generateSession(s, D, { duree: 20, env: 'mur' }, NOW);
  assert.deepStrictEqual(a, b);
});
t('durées respectées', () => {
  const s = stateWith(SC);
  [5, 10, 15, 20, 30, 45, 60].forEach(d => ['mur', 'domicile', 'terrain', 'partenaire', 'quatre'].forEach(env => {
    const r = E.generateSession(s, D, { duree: d, env }, NOW);
    assert.ok(r.items.length >= 1, d + env + ' vide');
    assert.ok(r.duree <= d + 1, d + ' ' + env + ' trop long : ' + r.duree);
    assert.ok(r.duree >= d * 0.6, d + ' ' + env + ' trop court : ' + r.duree);
  }));
});
t('seul → jamais d\'exercice à plusieurs', () => {
  const s = stateWith(SC);
  ['mur', 'domicile', 'terrain'].forEach(env => [10, 30, 60].forEach(d => {
    E.generateSession(s, D, { duree: d, env }, NOW).items.forEach(it => assert.strictEqual(E.exoById(D, it.exo).part, 1, env + ' ' + it.exo));
  }));
});
t('domicile → pas d\'exercice au mur', () => {
  const s = stateWith(SC);
  E.generateSession(s, D, { duree: 30, env: 'domicile' }, NOW).items.forEach(it => assert.ok(E.exoById(D, it.exo).env.indexOf('domicile') >= 0, it.exo));
});
t('focus smash au mur', () => {
  const r = E.generateSession(stateWith(SC), D, { duree: 20, env: 'mur', focus: 'sma' }, NOW);
  assert.strictEqual(r.focus, 'sma');
  assert.ok(r.items.some(i => E.exoById(D, i.exo).comp.indexOf('sma') >= 0));
});
t('bras fatigué → pas de frappes hautes', () => {
  const r = E.generateSession(stateWith(SC), D, { duree: 30, env: 'terrain', focus: 'sma', brasFatigue: true }, NOW);
  r.items.forEach(i => assert.ok(!E.exoById(D, i.exo).haut, i.exo));
});
t('match hier → pas de frappes hautes', () => {
  const s = stateWith(SC, { matchs: [{ id: 'm', date: '2026-12-06T20:00:00', duree: 90, causes: [] }] });
  const r = E.generateSession(s, D, { duree: 30, env: 'mur', focus: 'ban' }, NOW);
  r.items.forEach(i => assert.ok(!E.exoById(D, i.exo).haut, i.exo));
  assert.ok(r.warnings.some(w => /Match hier/.test(w)));
});
t('gêne coude récente → pas de frappes hautes', () => {
  const s = stateWith(SC, { sessions: [{ id: 'x', date: '2026-12-06T10:00:00', duree: 20, items: [], gene: { zone: 'coude', niveau: 2 } }] });
  assert.strictEqual(E.safetyContext(s, NOW).hautAutorise, false);
});
t('6 jours d\'affilée → jour off', () => {
  const sessions = [];
  for (let i = 0; i < 6; i++) sessions.push({ id: 's' + i, date: new Date(NOW.getTime() - i * 86400000).toISOString(), duree: 20, items: [] });
  assert.strictEqual(E.safetyContext(stateWith(SC, { sessions }), NOW).jourOff, true);
});
t('matériel absent → exercices exclus', () => {
  const s = stateWith(SC); s.profil.materiel = {};
  E.generateSession(s, D, { duree: 45, env: 'terrain' }, NOW).items.forEach(i => assert.strictEqual(E.exoById(D, i.exo).mat.length, 0, i.exo));
});
t('profils différents → séances différentes', () => {
  const a = E.generateSession(stateWith(SC), D, { duree: 20, env: 'mur' }, NOW);
  const b = E.generateSession(stateWith(Object.assign({}, SC, { vol: 9, reg: 2, sma: 8, ban: 8 }), { }), D, { duree: 20, env: 'mur' }, NOW);
  assert.notDeepStrictEqual(a.items.map(i => i.exo), b.items.map(i => i.exo));
});
t('débutant : víbora pas prioritaire', () => {
  const s = stateWith({ cd: 3, rv: 3, vol: 3, srv: 3, lob: 3, vit: 2, ban: 1, vib: 1, sma: 2, dep: 3, pos: 3, reg: 3 });
  s.profil.objectif = 'reg';
  assert.notStrictEqual(E.priorities(s, D, NOW)[0].comp, 'vib');
});
t('règle de progression', () => {
  const mk = (r) => ({ id: 'a' + r, date: '2026-12-0' + (r === 18 ? 5 : 6) + 'T10:00:00', items: [{ exo: 'M10', mesure: 'taux', tentatives: 20, reussites: r, fait: true }] });
  let s = stateWith(SC, { sessions: [mk(17), mk(18)] });
  assert.strictEqual(E.evaluateExo(s, D, 'M10').mode, 'progression');
  s = stateWith(SC, { sessions: [{ id: 'z', date: '2026-12-06T10:00:00', items: [{ exo: 'M10', mesure: 'taux', tentatives: 20, reussites: 5, fait: true }] }] });
  assert.strictEqual(E.evaluateExo(s, D, 'M10').mode, 'simplifiee');
});
t('score observé et confiance', () => {
  const s = stateWith(SC, { sessions: [{ id: 'z', date: '2026-12-06T10:00:00', items: [{ exo: 'X01', mesure: 'taux', tentatives: 20, reussites: 16, fait: true }] }] });
  const p = E.skillProfile(s, D);
  assert.strictEqual(p.vol.observe, 8);
  assert.strictEqual(p.vol.confiance, 'moyenne');
  assert.strictEqual(p.cd.confiance, 'faible');
});
t('programme : avancement sur critère', () => {
  const s = stateWith(SC, { programme: { id: 'PR-SMA', semaine: 0, debut: '2026-12-01' } });
  s.sessions = [1, 2].map(i => ({ id: 'p' + i, date: '2026-12-0' + (i + 3) + 'T10:00:00', programme: { id: 'PR-SMA', semaine: 0 }, items: [{ exo: 'M12', mesure: 'taux', tentatives: 20, reussites: 17, fait: true }] }));
  assert.strictEqual(E.programStatus(s, D).suggestion, 'avancer');
  E.advanceProgram(s, D, NOW);
  assert.strictEqual(s.programme.semaine, 1);
});
t('programme : séance au mur sans exo terrain', () => {
  const s = stateWith(SC, { programme: { id: 'PR-SMA', semaine: 2, debut: '2026-12-01' } });
  const r = E.programSession(s, D, { env: 'mur' }, NOW);
  r.items.forEach(i => assert.ok(E.exoById(D, i.exo).env.some(e => ['mur', 'domicile'].indexOf(e) >= 0), i.exo));
  assert.ok(r.items.some(i => i.exo === 'M13'));
});
t('tendances : pas de stats sous 3 matchs', () => {
  assert.strictEqual(E.matchTrends(stateWith(SC, { matchs: [{ date: '2026-12-01', causes: ['fond'] }] }), D).assez, false);
});
t('tendances : comptage', () => {
  const matchs = [1, 2, 3].map(i => ({ id: 'm' + i, date: '2026-12-0' + i, cote: 'droite', resultat: i === 1 ? 'V' : 'D', causes: ['smash_revient'], efficaces: ['vol'] }));
  const tr = E.matchTrends(stateWith(SC, { matchs }), D);
  assert.strictEqual(tr.topCauses[0].id, 'smash_revient');
  assert.strictEqual(tr.topCauses[0].n, 3);
  assert.strictEqual(tr.byCote.droite.v, 1);
});
t('diagnostic', () => {
  const d = D.DIAGNOSTICS.find(x => x.id === 'smash_revient');
  assert.strictEqual(E.diagnose(d, [0, 1, 1])[0].id, 'plat_centre');
});
t('coach', () => {
  const s = stateWith(SC);
  let r = E.coachReply("J'ai 15 minutes et un mur", s, D, NOW);
  assert.strictEqual(r.actions[0].opts.duree, 15); assert.strictEqual(r.actions[0].opts.env, 'mur');
  r = E.coachReply('Je rate mon smash, il finit dans le filet', s, D, NOW);
  assert.strictEqual(r.actions[0].type, 'diag'); assert.strictEqual(r.actions[0].id, 'smash_filet');
  r = E.coachReply("J'ai un tournoi dans trois semaines", s, D, NOW);
  assert.ok(/tournoi/i.test(r.texte));
  r = E.coachReply("J'ai mal au coude", s, D, NOW);
  assert.strictEqual(r.actions[0].opts.brasFatigue, true);
  r = E.coachReply('Où j\'en suis ?', s, D, NOW);
  assert.ok(/priorités/.test(r.texte));
});
t('badges', () => {
  const s = stateWith(SC, { sessions: [{ id: 'b', date: '2026-12-06T10:00:00', items: [{ exo: 'X02', mesure: 'serie', serie: 55, fait: true }] }] });
  const b = E.badges(s, D, NOW);
  assert.ok(b.find(x => x.id === 'mur50').obtenu); assert.ok(b.find(x => x.id === 'test1').obtenu);
});
t('objectif hebdo', () => {
  const sessions = [0, 1, 2].map(i => ({ id: 'w' + i, date: new Date(NOW.getTime() - i * 86400000).toISOString(), items: [] }));
  const w = E.weeklyGoal(stateWith(SC, { sessions }), NOW);
  assert.strictEqual(w.count, 1); // lundi 7 seulement : le 6 et le 5 sont dans la semaine précédente
});

// ───────── Jeu : séances payées et raquette ─────────
function etatJeu(seances, abonnements, config) {
  const s = E.emptyState();
  s.jeu.seances = seances || [];
  s.jeu.abonnements = abonnements || [];
  Object.assign(s.jeu.config, config || {});
  return s;
}
const sea = (id, date, prix, extra) => Object.assign({ id, date, prix, location: false, mode: 'seance' }, extra || {});
const abs = (id, date, aboId) => ({ id, date, location: false, mode: 'abonnement', abonnementId: aboId });
const J = d => new Date(d + 'T12:00:00');

t('jeuStats : formule MonPadel', () => {
  const s = etatJeu([sea(1, '2026-01-05', 16.5), sea(2, '2026-01-12', 15.5, { location: true }), sea(3, '2026-01-19', 18)], [], { prixRaquette: 150, economieParSeance: 3 });
  const st = E.jeuStats(s, J('2026-02-01'));
  assert.strictEqual(st.n, 3); assert.strictEqual(st.depense, 50); assert.strictEqual(st.economise, 6);
  assert.strictEqual(st.reste, 144); assert.strictEqual(st.pct, 4); assert.strictEqual(st.rentabilise, false);
  assert.deepStrictEqual(st.courbe.map(p => p.value), [3, 3, 6]);
});
t('jeuStats : raquette rentabilisée', () => {
  const seances = Array.from({ length: 50 }, (_, i) => sea(i, '2026-01-01', 16));
  const st = E.jeuStats(etatJeu(seances), J('2026-02-01'));
  assert.strictEqual(st.pct, 100); assert.strictEqual(st.reste, 0); assert.ok(st.rentabilise);
});
t('normaliserEtat : état v1 complété', () => {
  const s = E.normaliserEtat({ version: 1, sessions: [], matchs: [] });
  assert.strictEqual(s.version, 2); assert.deepStrictEqual(s.jeu.abonnements, []); assert.deepStrictEqual(s.migrations, {});
  assert.strictEqual(s.jeu.config.prixDefaut, 16.5);
});
t('normaliserEtat : v2 sans abonnements ni mode', () => {
  const s = E.normaliserEtat({ version: 2, jeu: { config: { prixRaquette: 200 }, seances: [{ id: 1, date: '2026-01-01', prix: 10 }] } });
  assert.deepStrictEqual(s.jeu.abonnements, []); assert.strictEqual(s.jeu.seances[0].mode, 'seance');
  assert.strictEqual(s.jeu.config.prixRaquette, 200); assert.strictEqual(s.jeu.config.economieParSeance, 3);
});

// ───────── Reprise MonPadel ─────────
t('normaliserMonPadel : formats anciens et abîmés', () => {
  const raw = JSON.stringify([
    { id: 1, date: '2025-10-01', price: 16.5, rental: false },
    { id: 2, date: '2025-10-08', price: 15.5 },                 // vieille entrée sans rental
    { id: 3, date: '2025-10-15', price: '17,5', rental: true }, // prix en texte
    { id: 4, date: 'pas une date', price: 16 },                 // date invalide
    { id: 5, date: '2025-10-22', price: 'abc' }                 // prix illisible
  ]);
  const n = E.normaliserMonPadel(raw, JSON.stringify({ racketPrice: 189, savingPerSession: 3.5 }));
  assert.strictEqual(n.seances.length, 3); assert.strictEqual(n.aVerifier.length, 2);
  assert.strictEqual(n.seances[1].location, false); assert.strictEqual(n.seances[2].prix, 17.5); assert.strictEqual(n.seances[2].location, true);
  assert.deepStrictEqual(n.aVerifier.map(x => x.id), [4, 5]); assert.strictEqual(n.aVerifier[0].brut.date, 'pas une date');
  assert.deepStrictEqual(n.config, { prixRaquette: 189, economieParSeance: 3.5 }); assert.strictEqual(n.prixDefaut, 17.5);
});
t('normaliserMonPadel : JSON corrompu, config absente', () => {
  const n = E.normaliserMonPadel('[{"id":1,', null);
  assert.deepStrictEqual(n.erreurs, ['sessions']); assert.strictEqual(n.seances.length, 0); assert.strictEqual(n.config, null);
  const v = E.normaliserMonPadel(null, '{oups');
  assert.deepStrictEqual(v.erreurs, ['config']);
});
t('fusionMonPadel : sans doublon, rattrapage, pas de résurrection', () => {
  const s = E.emptyState();
  const raw1 = JSON.stringify([{ id: 1, date: '2025-10-01', price: 16.5 }, { id: 2, date: '2025-10-08', price: 16 }]);
  let r = E.fusionMonPadel(s, E.normaliserMonPadel(raw1, '{"racketPrice":189,"savingPerSession":3.5}'), '2026-12-08');
  assert.deepStrictEqual(r, { ajoutees: 2, aVerifier: 0 }); assert.strictEqual(s.jeu.config.prixRaquette, 189); assert.strictEqual(s.jeu.config.prixDefaut, 16);
  r = E.fusionMonPadel(s, E.normaliserMonPadel(raw1, null), '2026-12-09');
  assert.strictEqual(r.ajoutees, 0); assert.strictEqual(s.jeu.seances.length, 2);
  // séance ajoutée par une ancienne page en cache → rattrapée ; config inchangée
  s.jeu.config.prixRaquette = 200;
  const raw2 = JSON.stringify([{ id: 1, date: '2025-10-01', price: 16.5 }, { id: 2, date: '2025-10-08', price: 16 }, { id: 3, date: '2026-12-09', price: 17 }]);
  r = E.fusionMonPadel(s, E.normaliserMonPadel(raw2, '{"racketPrice":189}'), '2026-12-10');
  assert.strictEqual(r.ajoutees, 1); assert.strictEqual(s.jeu.config.prixRaquette, 200);
  // séance supprimée dans l'app → ne revient pas
  s.jeu.seances = s.jeu.seances.filter(x => x.id !== 2);
  r = E.fusionMonPadel(s, E.normaliserMonPadel(raw2, null), '2026-12-11');
  assert.strictEqual(r.ajoutees, 0); assert.strictEqual(s.jeu.seances.length, 2);
  assert.strictEqual(s.migrations.monpadel.date, '2026-12-08');
});

// ───────── Abonnement ─────────
const ABO = { id: 'a1', debut: '2026-03-15', fin: null, prixMensuel: 45, seancesIncluses: 8 };
t('cycles : début le 15', () => {
  const c = E.cyclesAbonnement(ABO, '2026-05-02');
  assert.deepStrictEqual(c.map(x => x.debut + '>' + x.fin), ['2026-03-15>2026-04-14', '2026-04-15>2026-05-14', '2026-05-15>2026-06-14'].slice(0, 2));
  assert.strictEqual(E.cyclesAbonnement(ABO, '2026-03-14').length, 0); // pas encore commencé
});
t('cycles : début le 31, février et année bissextile', () => {
  const a = { id: 'x', debut: '2027-01-31', fin: null, prixMensuel: 40 };
  assert.deepStrictEqual(E.cyclesAbonnement(a, '2027-04-01').map(x => x.debut + '>' + x.fin),
    ['2027-01-31>2027-02-27', '2027-02-28>2027-03-30', '2027-03-31>2027-04-29']);
  assert.strictEqual(E.ajouterMois('2028-01-31', 1), '2028-02-29');
  assert.strictEqual(E.ajouterMois('2026-12-15', 1), '2027-01-15');
});
t('cycles : fin au milieu d\'un cycle → cycle payé en entier, rien après', () => {
  const a = Object.assign({}, ABO, { fin: '2026-04-20' });
  const c = E.cyclesAbonnement(a, '2026-08-01');
  assert.strictEqual(c.length, 2); assert.strictEqual(c[1].debut, '2026-04-15');
});
t('abonnementActif : bornes incluses', () => {
  const s = etatJeu([], [Object.assign({}, ABO, { fin: '2026-04-20' })]);
  assert.ok(E.abonnementActif(s, '2026-03-15')); assert.ok(E.abonnementActif(s, '2026-04-20'));
  assert.strictEqual(E.abonnementActif(s, '2026-03-14'), null); assert.strictEqual(E.abonnementActif(s, '2026-04-21'), null);
  assert.strictEqual(E.abonnementActif(etatJeu(), '2026-04-01'), null);
});
t('coutSeance : partage du mois et recalcul', () => {
  const seances = ['2026-03-16', '2026-03-20', '2026-03-27', '2026-04-02'].map((d, i) => abs('s' + i, d, 'a1'));
  const s = etatJeu(seances, [ABO]);
  seances.forEach(x => assert.strictEqual(E.coutSeance(s, x), 11.25));
  s.jeu.seances.push(abs('s4', '2026-04-10', 'a1'));
  seances.forEach(x => assert.strictEqual(E.coutSeance(s, x), 9));
  s.jeu.seances.push(abs('s5', '2026-04-15', 'a1')); // cycle suivant : seule, elle coûte le mois entier
  assert.strictEqual(E.coutSeance(s, s.jeu.seances[5]), 45);
});
t('modeSaisie : quota de 8, la 9e est hors forfait', () => {
  const seances = Array.from({ length: 8 }, (_, i) => abs('q' + i, '2026-03-' + (16 + i), 'a1'));
  const s = etatJeu(seances.slice(0, 7), [ABO]);
  const m7 = E.modeSaisie(s, '2026-04-01');
  assert.strictEqual(m7.mode, 'abonnement'); assert.strictEqual(m7.coutSiAjout, 45 / 8);
  s.jeu.seances.push(seances[7]);
  const m8 = E.modeSaisie(s, '2026-04-01');
  assert.strictEqual(m8.mode, 'seance'); assert.ok(m8.horsForfait);
  s.jeu.seances.push(sea('hf', '2026-04-01', 16.5));
  seances.forEach(x => assert.strictEqual(E.coutSeance(s, x), 5.625)); // la hors forfait n'entre pas dans le partage
  assert.strictEqual(E.modeSaisie(s, '2026-02-01').mode, 'seance'); // avant l'abonnement
  const illimite = etatJeu(seances, [Object.assign({}, ABO, { seancesIncluses: null })]);
  assert.strictEqual(E.modeSaisie(illimite, '2026-04-01').mode, 'abonnement');
});
t('statsAbonnement : cycle vide, seuil, écart', () => {
  const s = etatJeu([], [ABO]);
  let st = E.statsAbonnement(s, J('2026-03-20'));
  assert.strictEqual(st.seancesJouees, 0); assert.strictEqual(st.coutMoyen, null); assert.strictEqual(st.coutProchaine, 45);
  assert.strictEqual(st.seuilRentabilite, 3); assert.strictEqual(st.restantPourRentabilite, 3); assert.strictEqual(st.ecart, -45);
  s.jeu.seances.push(abs('a', '2026-03-16', 'a1'), abs('b', '2026-03-18', 'a1'));
  st = E.statsAbonnement(s, J('2026-03-20'));
  assert.strictEqual(st.coutMoyen, 22.5); assert.strictEqual(st.ecart, -12); assert.strictEqual(st.restantPourRentabilite, 1);
  s.jeu.seances.push(abs('c', '2026-03-19', 'a1'), abs('d', '2026-03-20', 'a1'));
  st = E.statsAbonnement(s, J('2026-03-20'));
  assert.strictEqual(st.coutALaSeance, 66); assert.strictEqual(st.ecart, 21); assert.strictEqual(st.restantPourRentabilite, 0);
  assert.deepStrictEqual(st.cumul, { paye: 45, seances: 4, coutALaSeance: 66, ecart: 21, coutMoyen: 11.25 });
  assert.strictEqual(E.statsAbonnement(etatJeu(), J('2026-03-20')).cumul, null);
});
t('jeuStats : dépense avec un cycle sans séance', () => {
  const unite = Array.from({ length: 10 }, (_, i) => sea('u' + i, '2026-01-' + (10 + i), 16.55));
  const s = etatJeu(unite.concat([abs('a', '2026-03-16', 'a1'), abs('b', '2026-03-20', 'a1')]), [ABO]);
  const st = E.jeuStats(s, J('2026-04-20')); // 2 cycles commencés, le 2e sans séance
  assert.strictEqual(st.depenseSeances, 165.5); assert.strictEqual(st.depenseAbonnement, 90); assert.strictEqual(st.depense, 255.5);
  assert.strictEqual(st.n, 12); assert.strictEqual(st.nAbonnement, 2);
});
t('verifierAbonnement : chevauchement et valeurs', () => {
  const s = etatJeu([], [Object.assign({}, ABO, { fin: '2026-06-30' })]);
  assert.ok(E.verifierAbonnement(s, { debut: '2026-06-01', fin: null, prixMensuel: 40 }));
  assert.strictEqual(E.verifierAbonnement(s, { debut: '2026-07-01', fin: null, prixMensuel: 40, seancesIncluses: null }), null);
  assert.ok(E.verifierAbonnement(s, { debut: '2026-07-01', fin: '2026-06-01', prixMensuel: 40 }));
  assert.ok(E.verifierAbonnement(s, { debut: '2026-07-01', prixMensuel: 0 }));
  assert.ok(E.verifierAbonnement(s, { debut: '2026-07-01', prixMensuel: 40, seancesIncluses: 2.5 }));
});

// Import par fusion : ajoute et met à jour, ne supprime rien
t('fusionnerSauvegarde : ajoute, met à jour, ne supprime rien', () => {
  const s = E.emptyState();
  s.sessions = [{ id: 'a', titre: 'A' }, { id: 'b', titre: 'B' }];
  s.jeu.seances = [{ id: 1, date: '2026-01-01', prix: 10, mode: 'seance' }];
  s.exoEtat = { x: 'simplifiee' };
  s.profil = { prenom: 'Luc' };
  s.migrations = { monpadel: { ids: [1] } };
  const f = E.emptyState();
  f.sessions = [{ id: 'b', titre: 'B modifiée' }, { id: 'c', titre: 'C' }];
  f.jeu.seances = [{ id: 1, date: '2026-01-01', prix: 10, mode: 'seance' }, { id: 2, date: '2026-01-02', prix: 12, mode: 'seance' }];
  f.exoEtat = { y: 'difficile' };
  f.profil = null; // absent du fichier : le profil actuel est gardé
  delete f.reglages; // pas de réglages dans le fichier : les réglages actuels sont gardés
  s.reglages = { son: false, vibration: true };
  const r = E.fusionnerSauvegarde(s, f);
  assert.deepStrictEqual(s.sessions.map(x => x.id + ':' + x.titre), ['a:A', 'b:B modifiée', 'c:C']);
  assert.deepStrictEqual(s.jeu.seances.map(x => x.id), [1, 2]);
  assert.deepStrictEqual(s.exoEtat, { x: 'simplifiee', y: 'difficile' });
  assert.strictEqual(s.profil.prenom, 'Luc');
  assert.strictEqual(s.reglages.son, false);
  assert.ok(s.migrations.monpadel);
  assert.strictEqual(r.ajoutes, 3); // c, séance 2, exo y
  assert.strictEqual(r.misAJour, 1); // b
});
t('fusionnerSauvegarde : un fichier identique ne change rien', () => {
  const s = E.emptyState(); s.matchs = [{ id: 'm1', score: '6-4' }];
  const r = E.fusionnerSauvegarde(s, JSON.parse(JSON.stringify(s)));
  assert.deepStrictEqual(r, { ajoutes: 0, misAJour: 0 });
  assert.strictEqual(s.matchs.length, 1);
});
console.log(pass + ' tests OK');
