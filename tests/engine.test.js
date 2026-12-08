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
console.log(pass + ' tests OK');
