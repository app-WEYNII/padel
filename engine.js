/* MonPadel — moteur de règles (pur, déterministe, testable sous Node).
   Aucune fonction ici ne touche au DOM ni au stockage. */
(function (root) {
'use strict';

const DAY = 86400000;

// ───────── Utilitaires de date (heure locale) ─────────
function dayKey(d) {
  d = new Date(d);
  const m = d.getMonth() + 1, j = d.getDate();
  return d.getFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (j < 10 ? '0' : '') + j;
}
function startOfDay(d) { d = new Date(d); d.setHours(0, 0, 0, 0); return d; }
function weekStart(d) { // lundi
  d = startOfDay(d);
  const wd = (d.getDay() + 6) % 7;
  d.setDate(d.getDate() - wd);
  return d;
}
function daysBetween(a, b) { return Math.round((startOfDay(b) - startOfDay(a)) / DAY); }
function norm(s) { return String(s || '').toLowerCase().normalize('NFD').replace(/[̀-ͯ]/g, ''); }
function round1(x) { return Math.round(x * 10) / 10; }
function clamp(x, a, b) { return Math.max(a, Math.min(b, x)); }

function exoById(D, id) { return D.EXERCISES.find(e => e.id === id) || null; }

// ───────── État vide ─────────
function emptyState() {
  return {
    version: 2,
    profil: null,
    quest: null,
    sessions: [],
    matchs: [],
    exoEtat: {},
    programme: null,
    programmesFinis: [],
    diagFlags: [],
    reglages: { son: true, vibration: true },
    jeu: emptyJeu(),
    migrations: {}
  };
}

// ───────── Jeu : séances payées, raquette, abonnement ─────────
// jeu.seances : séances jouées au club. mode 'seance' = prix saisi ; mode 'abonnement' = coût recalculé
// (prix mensuel ÷ séances du cycle), jamais stocké. À ne pas confondre avec state.sessions (entraînements).
const JEU_CONFIG = { prixRaquette: 150, economieParSeance: 3, prixDefaut: 16.5 };
function emptyJeu() { return { config: Object.assign({}, JEU_CONFIG), seances: [], abonnements: [], aVerifier: [] }; }

// Complète un état plus ancien (v1, ou v2 sans abonnement) sans rien écraser.
function normaliserEtat(s) {
  s.version = 2;
  if (!s.jeu || typeof s.jeu !== 'object') s.jeu = emptyJeu();
  s.jeu.config = Object.assign({}, JEU_CONFIG, s.jeu.config || {});
  ['seances', 'abonnements', 'aVerifier'].forEach(k => { if (!Array.isArray(s.jeu[k])) s.jeu[k] = []; });
  s.jeu.seances.forEach(x => { if (!x.mode) x.mode = 'seance'; });
  if (!s.migrations || typeof s.migrations !== 'object') s.migrations = {};
  return s;
}

const cents = v => Math.round(v * 100) / 100;
const toNum = v => (typeof v === 'number' ? v : typeof v === 'string' ? parseFloat(v.replace(',', '.')) : NaN);
const cmpSeance = (a, b) => (a.date < b.date ? -1 : a.date > b.date ? 1 : String(a.id) < String(b.id) ? -1 : String(a.id) > String(b.id) ? 1 : 0);

// Dates 'AAAA-MM-JJ' : calculs en UTC pour éviter les surprises du changement d'heure.
function parseKey(k) { const p = k.split('-').map(Number); return { y: p[0], m: p[1] - 1, d: p[2] }; }
function utcKey(t) { const d = new Date(t); const m = d.getUTCMonth() + 1, j = d.getUTCDate(); return d.getUTCFullYear() + '-' + (m < 10 ? '0' : '') + m + '-' + (j < 10 ? '0' : '') + j; }
// Ajoute k mois en ramenant au dernier jour des mois courts (31 jan. + 1 mois → 28 ou 29 fév.).
function ajouterMois(key, k) {
  const p = parseKey(key), tot = p.m + k, y = p.y + Math.floor(tot / 12), m = ((tot % 12) + 12) % 12;
  const dernier = new Date(Date.UTC(y, m + 1, 0)).getUTCDate();
  return utcKey(Date.UTC(y, m, Math.min(p.d, dernier)));
}
function veille(key) { const p = parseKey(key); return utcKey(Date.UTC(p.y, p.m, p.d - 1)); }
function cycleN(abo, k) { return { n: k, debut: ajouterMois(abo.debut, k), fin: veille(ajouterMois(abo.debut, k + 1)) }; }

// Cycle (du jour de début au veille du même jour le mois suivant) qui contient la date.
function cycleDe(abo, date) {
  if (date < abo.debut) return null;
  const a = parseKey(abo.debut), b = parseKey(date);
  let k = Math.max(0, (b.y - a.y) * 12 + (b.m - a.m) - 1);
  for (let i = 0; i < 4; i++, k++) { const c = cycleN(abo, k); if (c.debut <= date && date <= c.fin) return c; }
  return null;
}

// Cycles commencés jusqu'à `jusquA` inclus (et jusqu'à la fin de la période). Chaque cycle commencé est payé en entier.
function cyclesAbonnement(abo, jusquA) {
  const limite = abo.fin && abo.fin < jusquA ? abo.fin : jusquA;
  const out = [];
  for (let k = 0; k < 1200; k++) { const c = cycleN(abo, k); if (c.debut > limite) break; out.push(c); }
  return out;
}

function abonnementActif(state, date) {
  return ((state.jeu && state.jeu.abonnements) || []).find(a => a.debut <= date && (!a.fin || date <= a.fin)) || null;
}
function seancesDuCycle(state, abo, cycle) {
  return state.jeu.seances.filter(s => s.mode === 'abonnement' && s.abonnementId === abo.id && s.date >= cycle.debut && s.date <= cycle.fin);
}

// Coût d'une séance : prix saisi, ou part du prix mensuel dans son cycle.
function coutSeance(state, s) {
  if (s.mode !== 'abonnement') return toNum(s.prix) || 0;
  const abo = state.jeu.abonnements.find(a => a.id === s.abonnementId);
  const cycle = abo && cycleDe(abo, s.date);
  if (!cycle) return 0;
  const n = seancesDuCycle(state, abo, cycle).length;
  return n ? abo.prixMensuel / n : 0;
}

// Ce qu'implique une nouvelle séance à cette date : abonnement (quota non atteint) ou prix à saisir.
function modeSaisie(state, date) {
  const abo = abonnementActif(state, date);
  if (!abo) return { mode: 'seance', abo: null, horsForfait: false };
  const cycle = cycleDe(abo, date), n = seancesDuCycle(state, abo, cycle).length;
  if (abo.seancesIncluses && n >= abo.seancesIncluses) return { mode: 'seance', abo, cycle, n, horsForfait: true };
  return { mode: 'abonnement', abo, cycle, n, coutSiAjout: abo.prixMensuel / (n + 1), horsForfait: false };
}

// Montant payé pour une période : cycles commencés (jusqu'à aujourd'hui ou à la dernière séance saisie).
function cyclesPayes(state, abo, now) {
  let jusqua = dayKey(now);
  state.jeu.seances.forEach(s => { if (s.abonnementId === abo.id && s.date > jusqua) jusqua = s.date; });
  return cyclesAbonnement(abo, jusqua);
}

function jeuStats(state, now) {
  now = now || new Date();
  const j = state.jeu, cfg = j.config;
  const seances = j.seances.slice().sort(cmpSeance);
  const depenseSeances = seances.reduce((t, s) => t + (s.mode === 'abonnement' ? 0 : toNum(s.prix) || 0), 0);
  const depenseAbo = j.abonnements.reduce((t, a) => t + cyclesPayes(state, a, now).length * a.prixMensuel, 0);
  const proprio = seances.filter(s => !s.location).length;
  const economise = proprio * cfg.economieParSeance;
  let cumul = 0;
  const courbe = seances.map(s => { if (!s.location) cumul += cfg.economieParSeance; return { date: s.date, value: cents(cumul) }; });
  const depense = cents(depenseSeances + depenseAbo);
  return {
    n: seances.length,
    nAbonnement: seances.filter(s => s.mode === 'abonnement').length,
    depense, depenseSeances: cents(depenseSeances), depenseAbonnement: cents(depenseAbo),
    coutMoyen: seances.length ? cents(depense / seances.length) : null,
    economise: cents(economise),
    reste: cents(Math.max(0, cfg.prixRaquette - economise)),
    pct: Math.min(100, Math.round(economise / cfg.prixRaquette * 100)),
    rentabilise: economise >= cfg.prixRaquette,
    courbe
  };
}

// Carte « Abonnement » : cycle en cours et cumul depuis le début, comparés au paiement à la séance.
function statsAbonnement(state, now) {
  now = now || new Date();
  const j = state.jeu, cfg = j.config, today = dayKey(now);
  const abo = abonnementActif(state, today);
  const res = { abo, cycle: null, cumul: null };
  if (abo) {
    const cycle = cycleDe(abo, today), n = seancesDuCycle(state, abo, cycle).length;
    const seuil = Math.ceil(cents(abo.prixMensuel / cfg.prixDefaut));
    Object.assign(res, {
      cycle, prixMensuel: abo.prixMensuel, seancesJouees: n, seancesIncluses: abo.seancesIncluses || null,
      coutMoyen: n ? cents(abo.prixMensuel / n) : null,
      coutProchaine: cents(abo.prixMensuel / (n + 1)),
      coutALaSeance: cents(n * cfg.prixDefaut),
      ecart: cents(n * cfg.prixDefaut - abo.prixMensuel),
      seuilRentabilite: seuil,
      restantPourRentabilite: Math.max(0, seuil - n)
    });
  }
  if (j.abonnements.length) {
    const paye = j.abonnements.reduce((t, a) => t + cyclesPayes(state, a, now).length * a.prixMensuel, 0);
    const n = j.seances.filter(s => s.mode === 'abonnement').length;
    res.cumul = { paye: cents(paye), seances: n, coutALaSeance: cents(n * cfg.prixDefaut), ecart: cents(n * cfg.prixDefaut - paye), coutMoyen: n ? cents(paye / n) : null };
  }
  return res;
}

// Vérifie une période avant de l'enregistrer : renvoie un message d'erreur, ou null.
function verifierAbonnement(state, abo, ignoreId) {
  const re = /^\d{4}-\d{2}-\d{2}$/;
  if (!re.test(abo.debut || '')) return 'Date de début invalide.';
  if (abo.fin && (!re.test(abo.fin) || abo.fin < abo.debut)) return 'La date de fin doit suivre la date de début.';
  if (!(abo.prixMensuel > 0)) return 'Le prix mensuel doit être positif.';
  if (abo.seancesIncluses !== null && abo.seancesIncluses !== undefined && !(abo.seancesIncluses >= 1 && Number.isInteger(abo.seancesIncluses))) return 'Le nombre de séances incluses doit être un entier (ou vide pour illimité).';
  const fin = abo.fin || '9999-12-31';
  const chevauche = state.jeu.abonnements.some(a => a.id !== ignoreId && a.debut <= fin && abo.debut <= (a.fin || '9999-12-31'));
  return chevauche ? 'Cette période chevauche un autre abonnement.' : null;
}

// ───────── Reprise des données de l'ancienne app MonPadel ─────────
// Convertit le contenu brut de monpadel_sessions / monpadel_config. Rien n'est jeté :
// une entrée illisible part dans aVerifier avec son contenu d'origine.
function normaliserMonPadel(rawSessions, rawConfig) {
  const out = { seances: [], aVerifier: [], config: null, prixDefaut: null, erreurs: [] };
  let list = [];
  if (rawSessions !== null && rawSessions !== undefined) {
    try { list = JSON.parse(rawSessions); } catch (e) { list = null; }
    if (!Array.isArray(list)) { out.erreurs.push('sessions'); list = []; }
  }
  list.forEach((x, i) => {
    const id = x && (typeof x.id === 'number' || (typeof x.id === 'string' && x.id)) ? x.id : 'mp-' + i;
    const date = x && typeof x.date === 'string' ? x.date.slice(0, 10) : '';
    const prix = x ? toNum(x.price) : NaN;
    const ok = /^\d{4}-\d{2}-\d{2}$/.test(date) && !isNaN(Date.parse(date)) && isFinite(prix) && prix >= 0;
    if (ok) out.seances.push({ id, date, prix, location: !!x.rental, mode: 'seance' });
    else out.aVerifier.push({ id, brut: x === undefined ? null : x });
  });
  if (rawConfig !== null && rawConfig !== undefined) {
    try {
      const c = JSON.parse(rawConfig) || {}, cfg = {};
      if (toNum(c.racketPrice) > 0) cfg.prixRaquette = toNum(c.racketPrice);
      if (toNum(c.savingPerSession) > 0) cfg.economieParSeance = toNum(c.savingPerSession);
      out.config = cfg;
    } catch (e) { out.erreurs.push('config'); }
  }
  const tri = out.seances.slice().sort(cmpSeance);
  if (tri.length) out.prixDefaut = tri[tri.length - 1].prix;
  return out;
}

// Fusionne par id, sans doublon. Un id déjà repris (même supprimé depuis) n'est jamais réimporté.
// La config n'est appliquée qu'à la première reprise.
function fusionMonPadel(state, norm, quand) {
  normaliserEtat(state);
  const m = state.migrations.monpadel;
  const vus = new Set(((m && m.ids) || []).map(String));
  state.jeu.seances.forEach(s => vus.add(String(s.id)));
  state.jeu.aVerifier.forEach(s => vus.add(String(s.id)));
  const ajoutees = norm.seances.filter(s => !vus.has(String(s.id)));
  const aVerifier = norm.aVerifier.filter(s => !vus.has(String(s.id)));
  ajoutees.forEach(s => state.jeu.seances.push(s));
  aVerifier.forEach(s => state.jeu.aVerifier.push(s));
  if (!m) {
    if (norm.config) Object.assign(state.jeu.config, norm.config);
    if (norm.prixDefaut !== null) state.jeu.config.prixDefaut = norm.prixDefaut;
  }
  const ids = ((m && m.ids) || []).concat(ajoutees.map(s => s.id), aVerifier.map(s => s.id));
  state.migrations.monpadel = { date: (m && m.date) || quand, ids, derniere: quand };
  return { ajoutees: ajoutees.length, aVerifier: aVerifier.length };
}

// ───────── Questionnaire → scores ─────────
/* answers : { cd: { gate: true|false|undefined, score: 5, suivi: 'fond' }, … } */
function questScores(answers, D) {
  const scores = {}, symptomes = [];
  Object.keys(D.SKILLS).forEach(c => {
    const a = answers[c];
    if (!a) { scores[c] = null; return; }
    if (a.gate === false) { scores[c] = 1; return; }
    scores[c] = typeof a.score === 'number' ? a.score : null;
    if (a.suivi && symptomes.indexOf(a.suivi) < 0) symptomes.push(a.suivi);
  });
  return { scores, symptomes };
}

// ───────── Résultats et mesures ─────────
function itemValue(it) {
  if (!it) return null;
  if (it.mesure === 'taux') return it.tentatives > 0 ? it.reussites / it.tentatives : null;
  if (it.mesure === 'serie') return typeof it.serie === 'number' ? it.serie : null;
  if (it.mesure === 'chrono') return typeof it.chrono === 'number' && it.chrono > 0 ? it.chrono : null;
  return null;
}

/* Tous les résultats mesurés d'un exercice, du plus ancien au plus récent */
function exoHistory(state, exoId) {
  const out = [];
  state.sessions.forEach(s => (s.items || []).forEach(it => {
    if (it.exo !== exoId || !it.fait) return;
    const v = itemValue(it);
    if (v === null) return;
    out.push({ date: s.date, value: v, mesure: it.mesure, tentatives: it.tentatives, reussites: it.reussites, fatigue: s.fatigue, env: s.env });
  }));
  out.sort((a, b) => new Date(a.date) - new Date(b.date));
  return out;
}

/* Score « observé » d'un test standardisé, sur 10, indicatif */
function testToScore(exo, value) {
  if (exo.mesure === 'taux') return round1(clamp(value * 10, 0, 10));
  if (exo.mesure === 'serie') return round1(clamp(value / 5, 0, 10)); // 50 frappes de suite = 10
  return null; // chrono : pas de conversion en note, seulement ton record
}

function observedScores(state, D) {
  const out = {};
  D.EXERCISES.filter(e => e.type === 'test').forEach(exo => {
    const h = exoHistory(state, exo.id);
    if (!h.length) return;
    const last = h[h.length - 1];
    const sc = testToScore(exo, last.value);
    if (sc === null) return;
    exo.comp.forEach(c => {
      const prev = out[c];
      if (!prev || new Date(last.date) > new Date(prev.date)) out[c] = { score: sc, n: h.length, date: last.date, test: exo.id };
    });
  });
  return out;
}

function skillProfile(state, D) {
  const q = (state.quest && state.quest.scores) || {};
  const obs = observedScores(state, D);
  const prof = {};
  Object.keys(D.SKILLS).forEach(c => {
    const qs = typeof q[c] === 'number' ? q[c] : null;
    const o = obs[c] || null;
    let score, confiance;
    if (o && qs !== null) { score = round1(0.4 * qs + 0.6 * o.score); confiance = o.n >= 3 ? 'bonne' : 'moyenne'; }
    else if (o) { score = o.score; confiance = o.n >= 3 ? 'bonne' : 'moyenne'; }
    else if (qs !== null) { score = qs; confiance = 'faible'; }
    else { score = null; confiance = 'aucune'; }
    prof[c] = { questionnaire: qs, observe: o ? o.score : null, nTests: o ? o.n : 0, score, confiance };
  });
  return prof;
}

function globalLevel(state, D) {
  const prof = skillProfile(state, D);
  let sum = 0, w = 0, nObs = 0;
  Object.keys(prof).forEach(c => {
    if (prof[c].score === null) return;
    const wt = D.SKILLS[c].base ? 1 : 0.6;
    sum += prof[c].score * wt; w += wt;
    if (prof[c].observe !== null) nObs++;
  });
  if (!w) return { niveau: null, confiance: 'aucune' };
  const confiance = nObs >= 6 ? 'bonne' : nObs >= 2 ? 'moyenne' : 'faible';
  return { niveau: round1(sum / w), confiance };
}

// ───────── Priorités ─────────
function priorities(state, D, now) {
  now = now || new Date();
  const prof = skillProfile(state, D);
  const lvl = globalLevel(state, D).niveau || 3;
  const res = {};
  Object.keys(D.SKILLS).forEach(c => {
    const s = prof[c].score;
    res[c] = { comp: c, poids: s === null ? 3 : 10 - s, raisons: [] };
    if (s !== null && s <= 4) res[c].raisons.push('score ' + s + '/10');
  });
  const add = (c, p, r) => { if (!res[c]) return; res[c].poids += p; if (r && res[c].raisons.indexOf(r) < 0) res[c].raisons.push(r); };

  // objectif choisi
  const obj = state.profil && D.OBJECTIFS.find(o => o.id === state.profil.objectif);
  if (obj) obj.comp.forEach(c => add(c, 3, 'ton objectif'));

  // symptômes du questionnaire
  ((state.quest && state.quest.symptomes) || []).forEach(sym => {
    const d = D.DIAGNOSTICS.find(x => x.id === sym);
    if (d) add(d.comp, 1, 'difficulté signalée');
  });
  ((state.quest && state.quest.causes) || []).forEach(cid => {
    const cause = D.CAUSES.find(x => x.id === cid);
    if (cause) cause.comp.forEach(c => add(c, 1.5, 'te coûte des points'));
  });

  // journal de matchs (10 derniers)
  const matchs = state.matchs.slice().sort((a, b) => new Date(b.date) - new Date(a.date)).slice(0, 10);
  const cnt = {};
  matchs.forEach(m => (m.causes || []).forEach(cid => { cnt[cid] = (cnt[cid] || 0) + 1; }));
  Object.keys(cnt).forEach(cid => {
    const cause = D.CAUSES.find(x => x.id === cid);
    if (cause) cause.comp.forEach(c => add(c, Math.min(4, cnt[cid]), 'relevé en match (' + cnt[cid] + '×)'));
  });

  // diagnostics récents (30 jours)
  (state.diagFlags || []).forEach(f => {
    if (daysBetween(f.date, now) > 30) return;
    const d = D.DIAGNOSTICS.find(x => x.id === f.id);
    if (d) add(d.comp, 2, 'diagnostic récent');
  });

  // programme actif
  if (state.programme) {
    const p = D.PROGRAMS.find(x => x.id === state.programme.id);
    if (p) add(p.comp, 3, 'programme en cours');
  }

  // débutant : les coups avancés passent après les fondamentaux
  if (lvl < 4) ['vib', 'sma'].forEach(c => { res[c].poids *= 0.5; });

  return Object.values(res).sort((a, b) => b.poids - a.poids || (a.comp < b.comp ? -1 : 1));
}

// ───────── Charge, sécurité, repos ─────────
function recentGene(state, now) {
  now = now || new Date();
  return state.sessions.some(s => s.gene && s.gene.zone && ['coude', 'epaule', 'poignet'].indexOf(s.gene.zone) >= 0 &&
    s.gene.niveau >= 2 && daysBetween(s.date, now) <= 3 && daysBetween(s.date, now) >= 0);
}
function strongGene(state, now) {
  now = now || new Date();
  return state.sessions.some(s => s.gene && s.gene.niveau >= 3 && daysBetween(s.date, now) <= 7 && daysBetween(s.date, now) >= 0);
}
function matchYesterday(state, now) {
  now = now || new Date();
  return state.matchs.some(m => daysBetween(m.date, now) === 1);
}
function activeDays(state) {
  const set = {};
  state.sessions.forEach(s => { set[dayKey(s.date)] = true; });
  state.matchs.forEach(m => { set[dayKey(m.date)] = true; });
  return set;
}
/* Nombre de jours actifs consécutifs se terminant aujourd'hui (ou hier) */
function consecutiveDays(state, now) {
  now = now || new Date();
  const set = activeDays(state);
  let d = startOfDay(now);
  if (!set[dayKey(d)]) d = new Date(d.getTime() - DAY);
  let n = 0;
  while (set[dayKey(d)]) { n++; d = new Date(d.getTime() - DAY); }
  return n;
}
function weekLoad(state, now) {
  now = now || new Date();
  const ws = weekStart(now);
  const ses = state.sessions.filter(s => new Date(s.date) >= ws);
  const mat = state.matchs.filter(m => new Date(m.date) >= ws);
  const minutes = ses.reduce((a, s) => a + (s.duree || 0), 0) + mat.reduce((a, m) => a + (m.duree || 0), 0);
  const charge = ses.reduce((a, s) => a + (s.duree || 0) * (s.intensite || 2), 0) + mat.reduce((a, m) => a + (m.duree || 0) * 3, 0);
  return { seances: ses.length, matchs: mat.length, minutes, charge };
}
function safetyContext(state, now, opts) {
  opts = opts || {};
  const warnings = [];
  let hautAutorise = true;
  if (opts.brasFatigue) { hautAutorise = false; warnings.push('Bras fatigué : pas de frappes au-dessus de la tête aujourd\'hui.'); }
  if (recentGene(state, now)) { hautAutorise = false; warnings.push('Gêne au bras signalée ces 3 derniers jours : frappes hautes retirées.'); }
  if (matchYesterday(state, now)) { hautAutorise = false; warnings.push('Match hier : séance sans frappes hautes pour laisser récupérer l\'épaule et le coude.'); }
  if (strongGene(state, now)) warnings.push('Tu as signalé une gêne forte cette semaine : si elle persiste, consulte un professionnel de santé avant de reprendre fort.');
  const cd = consecutiveDays(state, now);
  const jourOff = cd >= 6;
  if (jourOff) warnings.push(cd + ' jours d\'activité d\'affilée : prends un jour off aujourd\'hui. Si tu tiens à bouger, fais seulement de la mobilité.');
  return { hautAutorise, warnings, jourOff, joursConsecutifs: cd };
}

// ───────── Éligibilité ─────────
function materielOk(exo, materiel) {
  materiel = materiel || {};
  return exo.mat.every(m => materiel[m]);
}
function isEligible(exo, ctx, D) {
  const compat = D.ENV_COMPAT[ctx.env] || [ctx.env];
  if (!exo.env.some(e => compat.indexOf(e) >= 0)) return false;
  if (exo.part > (D.ENVS[ctx.env] ? D.ENVS[ctx.env].participants : 1)) return false;
  if (!materielOk(exo, ctx.materiel)) return false;
  if (exo.haut && !ctx.hautAutorise) return false;
  if (ctx.niveau !== null && ctx.niveau !== undefined && exo.niveau[0] > ctx.niveau + 1) return false;
  return true;
}

// ───────── Progression par exercice ─────────
/* Règle : 2 dernières séances ≥ 80 % (ou série ≥ seuil) → progression ;
   moyenne des 2 dernières < 40 % (ou série < 40 % du seuil) → variante simplifiée. */
function evaluateExo(state, D, exoId) {
  const exo = exoById(D, exoId);
  if (!exo || exo.mesure === 'temps' || exo.mesure === 'chrono') return { mode: 'normal', raison: null };
  // en taux, une séance ne compte qu'à partir de 10 tentatives (sinon trop peu fiable)
  const h = exoHistory(state, exoId).filter(x => x.mesure !== 'taux' || x.tentatives >= 10).slice(-2);
  if (!h.length) return { mode: 'normal', raison: null };
  if (exo.mesure === 'taux') {
    const avg = h.reduce((a, x) => a + x.value, 0) / h.length;
    if (h.length === 2 && h.every(x => x.value >= 0.8)) return { mode: 'progression', raison: '2 séances à 80 % ou plus : on passe à la version plus difficile.' };
    if (avg < 0.4) return { mode: 'simplifiee', raison: 'Moins de 40 % de réussite : on passe à la variante simplifiée.' };
    return { mode: 'normal', raison: null };
  }
  if (exo.mesure === 'serie') {
    const seuil = exo.critere ? exo.critere.seuil : 20;
    if (h.length === 2 && h.every(x => x.value >= seuil)) return { mode: 'progression', raison: 'Objectif de série atteint 2 fois : on passe à la version plus difficile.' };
    const avg = h.reduce((a, x) => a + x.value, 0) / h.length;
    if (avg < seuil * 0.4) return { mode: 'simplifiee', raison: 'Séries encore courtes : on passe à la variante simplifiée.' };
  }
  return { mode: 'normal', raison: null };
}
function updateExoStates(state, D, exoIds) {
  const changes = [];
  exoIds.forEach(id => {
    const ev = evaluateExo(state, D, id);
    const prev = state.exoEtat[id] || 'normal';
    if (ev.mode !== prev) {
      if (ev.mode === 'normal') delete state.exoEtat[id]; else state.exoEtat[id] = ev.mode;
      if (ev.raison) changes.push({ exo: id, mode: ev.mode, raison: ev.raison });
    }
  });
  return changes;
}

// ───────── Générateur de séances ─────────
const TYPE_ORDER = { echauffement: 0, physique: 1, technique: 2, application: 3, test: 4, retour_calme: 5 };

function lastSessionExos(state) {
  const s = state.sessions.slice().sort((a, b) => new Date(b.date) - new Date(a.date))[0];
  return s ? (s.items || []).map(i => i.exo) : [];
}

function scoreCandidate(exo, opts, ctx, recent) {
  let s = 0;
  if (exo.env.indexOf(opts.env) >= 0) s += 3;
  if (recent.indexOf(exo.id) >= 0) s -= 2;
  if (ctx.niveau >= exo.niveau[0] && ctx.niveau <= exo.niveau[1]) s += 1;
  s -= Math.abs(exo.intensite - (opts.intensite || 2)) * 0.5;
  return s;
}

/* opts : { duree, env, intensite (1-3), focus ('auto' | comp), materiel, brasFatigue, imposes: [ids], titre } */
function generateSession(state, D, opts, now) {
  now = now || new Date();
  opts = Object.assign({ duree: 20, env: 'mur', intensite: 2, focus: 'auto' }, opts || {});
  const materiel = opts.materiel || (state.profil && state.profil.materiel) || {};
  const safety = safetyContext(state, now, opts);
  const lvl = globalLevel(state, D).niveau;
  const ctx = { env: opts.env, materiel, hautAutorise: safety.hautAutorise, niveau: lvl === null ? 3 : lvl };
  const recent = lastSessionExos(state);
  const elig = D.EXERCISES.filter(e => isEligible(e, ctx, D));
  const items = [];
  const used = {};
  const push = (exo, duree, role) => {
    if (used[exo.id] || duree < 1) return;
    used[exo.id] = true;
    items.push({ exo: exo.id, duree: Math.round(duree), role, mode: state.exoEtat[exo.id] || 'normal' });
  };
  const D_total = Math.max(5, opts.duree);

  // Échauffement
  const warmT = D_total <= 10 ? (D_total <= 5 ? 1 : 2) : D_total <= 30 ? 3 : 5;
  const warmups = elig.filter(e => e.type === 'echauffement')
    .sort((a, b) => (b.env.indexOf(opts.env) >= 0) - (a.env.indexOf(opts.env) >= 0) || (a.id < b.id ? -1 : 1));
  if (warmups[0]) push(warmups[0], warmT, 'echauffement');
  if (D_total >= 45 && warmups[1]) push(warmups[1], 3, 'echauffement');

  // Retour au calme
  const coolT = D_total >= 20 ? (D_total >= 45 ? 4 : 2) : 0;
  const cool = coolT ? elig.find(e => e.type === 'retour_calme') : null;

  let budget = D_total - items.reduce((a, i) => a + i.duree, 0) - (cool ? coolT : 0);

  // Exercices imposés (diagnostic, programme)
  const ctxImposes = Object.assign({}, ctx, { niveau: null });
  (opts.imposes || []).forEach(id => {
    const exo = exoById(D, id);
    if (!exo || !isEligible(exo, ctxImposes, D) || budget < 1) return;
    const d = Math.min(exo.duree, budget);
    push(exo, d, exo.type === 'test' ? 'test' : 'principal');
    budget -= d;
  });

  // Choix du focus
  const prio = priorities(state, D, now);
  let focus = opts.focus && opts.focus !== 'auto' ? opts.focus : null;
  const mainTypes = ['technique', 'application', 'physique'];
  const hasCandidates = c => elig.some(e => mainTypes.indexOf(e.type) >= 0 && e.comp.indexOf(c) >= 0 && !used[e.id]);
  if (!focus) { const p = prio.find(x => hasCandidates(x.comp)); focus = p ? p.comp : null; }
  else if (!hasCandidates(focus)) safety.warnings.push('Aucun exercice « ' + D.SKILLS[focus].nom + ' » possible dans ces conditions : séance complétée avec tes autres priorités.');

  const pickFor = (c) => elig.filter(e => mainTypes.indexOf(e.type) >= 0 && e.comp.indexOf(c) >= 0 && !used[e.id])
    .map(e => ({ e, s: scoreCandidate(e, opts, ctx, recent) + (e.comp[0] === c ? 1 : 0) }))
    .sort((a, b) => b.s - a.s || (a.e.id < b.e.id ? -1 : 1))
    .map(x => x.e);

  const fill = (c, maxItems) => {
    let n = 0;
    // les meilleurs candidats d'abord, puis ordre pédagogique (technique avant application)
    const cands = pickFor(c).slice(0, maxItems);
    cands.sort((a, b) => TYPE_ORDER[a.type] - TYPE_ORDER[b.type]);
    for (const exo of cands) {
      if (budget < 2 || n >= maxItems) break;
      const d = Math.min(exo.duree, budget);
      push(exo, d, exo.type === 'physique' ? 'physique' : 'principal');
      budget -= d; n++;
    }
  };

  if (focus) fill(focus, D_total <= 10 ? 1 : 3);

  // Test de suivi si la séance est longue et qu'aucun test récent
  if (focus && D_total >= 25 && budget >= 3) {
    const test = elig.find(e => e.type === 'test' && e.comp.indexOf(focus) >= 0 && !used[e.id]);
    if (test) {
      const h = exoHistory(state, test.id);
      const last = h.length ? h[h.length - 1].date : null;
      if (!last || daysBetween(last, now) >= 7) { push(test, Math.min(test.duree, budget), 'test'); budget -= Math.min(test.duree, budget); }
    }
  }

  // Bloc physique en intensité forte
  if (opts.intensite >= 3 && D_total >= 20 && budget >= 3) {
    const phys = elig.find(e => e.type === 'physique' && e.intensite >= 2 && !used[e.id]);
    if (phys) { push(phys, Math.min(phys.duree, budget), 'physique'); budget -= Math.min(phys.duree, budget); }
  }

  // Une priorité secondaire, puis on allonge avant d'en ajouter d'autres (moins d'exercices, mieux faits)
  const secondaires = prio.filter(p => p.comp !== focus);
  let si = 0;
  while (budget >= 2 && si < secondaires.length && items.filter(i => i.role === 'principal').length < 3) { fill(secondaires[si].comp, 2); si++; }
  const extend = () => {
    const mains = items.filter(i => i.role === 'principal');
    let grew = true;
    while (budget >= 1 && grew) {
      grew = false;
      for (const it of mains) {
        if (budget < 1) break;
        if (it.duree < exoById(D, it.exo).duree * 2) { it.duree += 1; budget -= 1; grew = true; }
      }
    }
  };
  extend();
  while (budget >= 2 && si < secondaires.length) { fill(secondaires[si].comp, 2); si++; extend(); }

  // Reste de temps : on allonge les exercices principaux (jusqu'à 2×)
  if (budget >= 1) {
    const mains = items.filter(i => i.role === 'principal');
    let grew = true;
    while (budget >= 1 && grew) {
      grew = false;
      for (const it of mains) {
        if (budget < 1) break;
        if (it.duree < exoById(D, it.exo).duree * 2) { it.duree += 1; budget -= 1; grew = true; }
      }
    }
  }

  if (cool) push(cool, coolT + Math.max(0, Math.floor(budget)), 'retour_calme');

  // Ordre final
  const roleOrder = { echauffement: 0, physique: 1, principal: 2, test: 3, retour_calme: 4 };
  items.sort((a, b) => roleOrder[a.role] - roleOrder[b.role]); // tri stable : le focus reste en tête

  const notes = [];
  items.forEach(it => { const n = exoById(D, it.exo).note; if (n && notes.indexOf(n) < 0) notes.push(n); });

  return {
    titre: opts.titre || (focus ? 'Séance ' + D.SKILLS[focus].nom.toLowerCase() : 'Séance'),
    env: opts.env, intensite: opts.intensite, focus,
    duree: items.reduce((a, i) => a + i.duree, 0),
    items, warnings: safety.warnings, hautAutorise: safety.hautAutorise, jourOff: safety.jourOff, notes,
    programme: opts.programme || null, diag: opts.diag || null
  };
}

// ───────── Programmes ─────────
function programWeekBest(state, prog, semaineIdx, exoId) {
  let best = null;
  state.sessions.forEach(s => {
    if (!s.programme || s.programme.id !== prog.id || s.programme.semaine !== semaineIdx) return;
    (s.items || []).forEach(it => {
      if (it.exo !== exoId || !it.fait) return;
      if (it.mesure === 'taux' && it.tentatives < 10) return;
      const v = itemValue(it);
      if (v !== null && (best === null || v > best)) best = v;
    });
  });
  return best;
}
function programStatus(state, D) {
  if (!state.programme) return null;
  const prog = D.PROGRAMS.find(p => p.id === state.programme.id);
  if (!prog) return null;
  const idx = state.programme.semaine;
  const sem = prog.semaines[idx];
  const sessionsDone = state.sessions.filter(s => s.programme && s.programme.id === prog.id && s.programme.semaine === idx).length;
  const crit = sem.crit;
  let best = programWeekBest(state, prog, idx, crit.exo), seuil = crit.seuil, critExo = crit.exo;
  if (best === null && crit.altExo) { best = programWeekBest(state, prog, idx, crit.altExo); seuil = crit.altSeuil; critExo = crit.altExo; }
  const met = best !== null && best >= seuil;
  let suggestion = 'continuer';
  if (met && sessionsDone >= 2) suggestion = 'avancer';
  else if (!met && sessionsDone >= 3) suggestion = 'simplifier';
  return { prog, idx, sem, sessionsDone, best, seuil, critExo, met, suggestion, derniere: idx === prog.semaines.length - 1 };
}
function programSession(state, D, opts, now) {
  const st = programStatus(state, D);
  if (!st) return null;
  const env = opts.env;
  const lvl = globalLevel(state, D).niveau;
  const safety = safetyContext(state, now, opts);
  const ctx = { env, materiel: opts.materiel || (state.profil && state.profil.materiel) || {}, hautAutorise: safety.hautAutorise, niveau: null };
  const imposes = [];
  st.sem.exos.forEach(id => {
    let exo = exoById(D, id);
    if (exo && !isEligible(exo, ctx, D) && st.sem.alt && st.sem.alt[id]) exo = exoById(D, st.sem.alt[id]);
    if (exo && isEligible(exo, ctx, D) && imposes.indexOf(exo.id) < 0) imposes.push(exo.id);
  });
  const total = 5 + imposes.reduce((a, id) => a + exoById(D, id).duree, 0) + 2;
  const s = generateSession(state, D, Object.assign({}, opts, {
    duree: Math.max(opts.duree || 0, total), imposes, focus: st.prog.comp,
    titre: st.prog.nom + ' — semaine ' + (st.idx + 1),
    programme: { id: st.prog.id, semaine: st.idx }
  }), now);
  const manquants = st.sem.exos.filter(id => {
    const alt = st.sem.alt && st.sem.alt[id];
    return imposes.indexOf(id) < 0 && (!alt || imposes.indexOf(alt) < 0);
  });
  if (manquants.length) s.warnings.push('Pas possible ici : ' + manquants.map(id => exoById(D, id).nom).join(', ') + '. Fais-les quand tu auras l\'environnement adapté.');
  return s;
}
function advanceProgram(state, D, now) {
  const st = programStatus(state, D);
  if (!st) return null;
  if (st.derniere) {
    state.programmesFinis.push({ id: st.prog.id, date: (now || new Date()).toISOString() });
    state.programme = null;
    return 'fini';
  }
  state.programme.semaine += 1;
  return 'avance';
}

// ───────── Journal de matchs ─────────
function matchTrends(state, D) {
  const ms = state.matchs.slice().sort((a, b) => new Date(b.date) - new Date(a.date));
  if (ms.length < 3) return { assez: false, n: ms.length };
  const last = ms.slice(0, 10);
  const causes = {}, efficaces = {};
  last.forEach(m => {
    (m.causes || []).forEach(c => { causes[c] = (causes[c] || 0) + 1; });
    (m.efficaces || []).forEach(c => { efficaces[c] = (efficaces[c] || 0) + 1; });
  });
  const byCote = {};
  ms.forEach(m => {
    const k = m.cote || 'inconnu';
    byCote[k] = byCote[k] || { v: 0, n: 0 };
    byCote[k].n++; if (m.resultat === 'V') byCote[k].v++;
  });
  const topCauses = Object.keys(causes).map(k => ({ id: k, nom: (D.CAUSES.find(c => c.id === k) || { nom: k }).nom, n: causes[k] }))
    .sort((a, b) => b.n - a.n);
  const topEff = Object.keys(efficaces).map(k => ({ id: k, nom: D.SKILLS[k] ? D.SKILLS[k].nom : k, n: efficaces[k] })).sort((a, b) => b.n - a.n);
  const ress = last.filter(m => m.ressenti).map(m => m.ressenti);
  return {
    assez: true, n: ms.length, nAnalyses: last.length,
    victoires: ms.filter(m => m.resultat === 'V').length,
    topCauses, topEff, byCote,
    ressentiMoyen: ress.length ? round1(ress.reduce((a, b) => a + b, 0) / ress.length) : null
  };
}

// ───────── Diagnostic ─────────
function diagnose(diag, answers) {
  const votes = {};
  const n = diag.questions.length;
  answers.forEach((optIdx, qi) => {
    const q = diag.questions[qi];
    if (!q || optIdx === null || optIdx === undefined) return;
    // les premières questions sont les plus discriminantes : léger bonus pour départager les égalités
    const w = 1 + 0.1 * (n - qi);
    (q.o[optIdx].h || []).forEach(h => { votes[h] = (votes[h] || 0) + w; });
  });
  return Object.keys(votes).map(h => Object.assign({ id: h, votes: votes[h] }, diag.hyp[h]))
    .sort((a, b) => b.votes - a.votes || (a.id < b.id ? -1 : 1));
}
function findDiagnostic(text, D) {
  const t = norm(text);
  let best = null, bestScore = 0;
  D.DIAGNOSTICS.forEach(d => {
    const sc = d.mots.reduce((a, m) => a + (t.indexOf(norm(m)) >= 0 ? 1 : 0), 0);
    if (sc > bestScore) { best = d; bestScore = sc; }
  });
  return bestScore > 0 ? { diag: best, score: bestScore } : null;
}

// ───────── Objectif hebdo, records, badges ─────────
function weeklyGoal(state, now) {
  now = now || new Date();
  const goal = (state.profil && state.profil.objectifHebdo) || 3;
  const ws = weekStart(now);
  const count = state.sessions.filter(s => new Date(s.date) >= ws).length;
  // semaines consécutives réussies (semaine en cours comptée si déjà atteinte)
  let streak = 0;
  let w = ws;
  if (count >= goal) streak = 1;
  for (let i = 0; i < 104; i++) {
    const prev = new Date(w.getTime() - 7 * DAY);
    const n = state.sessions.filter(s => new Date(s.date) >= prev && new Date(s.date) < w).length;
    if (n >= goal) { streak++; w = prev; } else break;
  }
  return { goal, count, streak };
}

function records(state, D) {
  const out = [];
  D.EXERCISES.forEach(exo => {
    const h = exoHistory(state, exo.id);
    if (!h.length) return;
    let best;
    if (exo.mesure === 'taux') {
      const valid = h.filter(x => x.tentatives >= 10);
      if (!valid.length) return;
      best = valid.reduce((a, b) => (b.value > a.value ? b : a));
    } else if (exo.mesure === 'chrono') best = h.reduce((a, b) => (b.value < a.value ? b : a));
    else best = h.reduce((a, b) => (b.value > a.value ? b : a));
    out.push({ exo: exo.id, nom: exo.nom, mesure: exo.mesure, best: best.value, date: best.date, reussites: best.reussites, tentatives: best.tentatives, n: h.length });
  });
  return out;
}

const BADGES = [
  { id: 'premiere', nom: 'Première séance', desc: 'Termine ta première séance.' },
  { id: 's10', nom: '10 séances', desc: '10 séances enregistrées.' },
  { id: 's50', nom: '50 séances', desc: '50 séances enregistrées.' },
  { id: 'vol100', nom: '100 volées', desc: '100 volées réussies au total.' },
  { id: 'rv100', nom: '100 revers', desc: '100 revers réussis au total.' },
  { id: 'vib15', nom: '15 víboras', desc: '15 víboras réussies dans un même exercice.' },
  { id: 'mur50', nom: '50 au mur', desc: 'Une série de 50 frappes de suite au mur.' },
  { id: 'cible80', nom: 'Tireur d\'élite', desc: '80 % sur une cible (au moins 10 tentatives).' },
  { id: 'test1', nom: 'Premier test', desc: 'Passe ton premier test standardisé.' },
  { id: 'match1', nom: 'Premier match noté', desc: 'Remplis ton journal après un match.' },
  { id: 'prog1', nom: 'Programme bouclé', desc: 'Termine un programme de 4 semaines.' },
  { id: 'reg4', nom: 'Régulier', desc: '4 semaines d\'affilée avec ton objectif atteint.' }
];
function badges(state, D, now) {
  const tot = { vol: 0, rv: 0 };
  let vib15 = false, mur50 = false, cible80 = false, test1 = false;
  state.sessions.forEach(s => (s.items || []).forEach(it => {
    if (!it.fait) return;
    const exo = exoById(D, it.exo);
    if (!exo) return;
    const n = it.mesure === 'taux' ? (it.reussites || 0) : it.mesure === 'serie' ? (it.serie || 0) : 0;
    if (exo.comp.indexOf('vol') >= 0) tot.vol += n;
    if (exo.comp.indexOf('rv') >= 0 && exo.comp.indexOf('cd') < 0) tot.rv += n;
    if (exo.comp.indexOf('vib') >= 0 && it.mesure === 'taux' && it.reussites >= 15) vib15 = true;
    if (it.mesure === 'serie' && it.serie >= 50 && exo.env.indexOf('mur') >= 0 && exo.comp.indexOf('reg') >= 0) mur50 = true;
    if (it.mesure === 'taux' && it.tentatives >= 10 && it.reussites / it.tentatives >= 0.8 && exo.mat.indexOf('cible') >= 0) cible80 = true;
    if (exo.type === 'test' && itemValue(it) !== null) test1 = true;
  }));
  const n = state.sessions.length;
  const got = {
    premiere: n >= 1, s10: n >= 10, s50: n >= 50,
    vol100: tot.vol >= 100, rv100: tot.rv >= 100, vib15, mur50, cible80, test1,
    match1: state.matchs.length >= 1, prog1: state.programmesFinis.length >= 1,
    reg4: weeklyGoal(state, now).streak >= 4
  };
  const prog = {
    premiere: [Math.min(n, 1), 1], s10: [Math.min(n, 10), 10], s50: [Math.min(n, 50), 50],
    vol100: [Math.min(tot.vol, 100), 100], rv100: [Math.min(tot.rv, 100), 100]
  };
  return BADGES.map(b => Object.assign({}, b, { obtenu: !!got[b.id], progres: prog[b.id] || null }));
}

// ───────── Coach à règles (sans IA) ─────────
const COMP_MOTS = [
  ['sma', ['smash']], ['ban', ['bandeja']], ['vib', ['vibora']], ['vol', ['volee', 'volley']],
  ['rv', ['revers']], ['cd', ['coup droit']], ['lob', ['lob']], ['vit', ['vitre']],
  ['srv', ['service', 'retour']], ['dep', ['deplacement', 'jambes', 'cardio', 'physique']],
  ['reg', ['regularite', 'faute', 'fautes']], ['pos', ['placement', 'tactique', 'positionnement']]
];
function coachReply(text, state, D, now) {
  now = now || new Date();
  const t = norm(text);
  const actions = [];
  const lignes = [];

  // durée
  let duree = null;
  let m = t.match(/(\d+)\s*(min|mn|minute|')/);
  if (m) duree = parseInt(m[1], 10);
  m = t.match(/(\d)\s*h(\d{2})?/);
  if (!duree && m && /\d\s*h(\s|\d|$)/.test(t)) duree = parseInt(m[1], 10) * 60 + (m[2] ? parseInt(m[2], 10) : 0);
  if (duree) duree = clamp(duree, 5, 120);

  // environnement
  let env = null;
  if (/\bmur\b/.test(t)) env = 'mur';
  else if (/(maison|domicile|salon|chez moi|appart|sans mur)/.test(t)) env = 'domicile';
  else if (/(a quatre|a 4|4 joueurs|quatre joueurs)/.test(t)) env = 'quatre';
  else if (/(partenaire|pote|copain|copine|ami|a deux|a 2\b|avec quelqu)/.test(t)) env = 'partenaire';
  else if (/terrain/.test(t)) env = 'terrain';

  // compétence
  let comp = null;
  for (const [c, mots] of COMP_MOTS) { if (mots.some(x => t.indexOf(x) >= 0)) { comp = c; break; } }

  const douleur = /(mal |mal$|mal au|douleur|douloureu|blesse|gene au|gene a l|tendinite)/.test(t);
  const fatigue = /(fatigue|creve|epuise|crame|courbature)/.test(t);
  const tournoi = /(tournoi|competition|championnat)/.test(t);
  const probleme = /(rate|filet|dehors|revient|contre|panique|statique|retard|trop court|faute|finir|conclure|n'arrive pas|narrive pas|j'y arrive pas)/.test(t);
  const progres = /(progres|progression|stat|niveau|ou j'en suis|bilan)/.test(t);

  const materiel = (state.profil && state.profil.materiel) || {};

  if (douleur) {
    lignes.push('Ok, on ménage ça. Une douleur, ce n\'est pas à forcer : aujourd\'hui, pas de frappes au-dessus de la tête, intensité légère.');
    lignes.push('Si la douleur dure plus de quelques jours ou revient à chaque séance, consulte un professionnel de santé (médecin, kiné).');
    actions.push({ label: 'Séance légère sans frappes hautes', type: 'session', opts: { duree: duree || 15, env: env || 'mur', intensite: 1, focus: 'auto', brasFatigue: true, materiel } });
    actions.push({ label: 'Juste de la mobilité (maison)', type: 'session', opts: { duree: 10, env: 'domicile', intensite: 1, focus: 'dep', brasFatigue: true, materiel } });
    return { texte: lignes.join('\n\n'), actions };
  }

  if (tournoi) {
    let jours = null;
    m = t.match(/(\d+)\s*(jour|j\b)/); if (m) jours = parseInt(m[1], 10);
    m = t.match(/(\d+)\s*semaine/); if (m) jours = parseInt(m[1], 10) * 7;
    const prio = priorities(state, D, now).slice(0, 2).map(p => D.SKILLS[p.comp].nom.toLowerCase());
    lignes.push('Préparation de tournoi' + (jours ? ' dans ' + jours + ' jours' : '') + ' :');
    if (jours === null || jours >= 10) {
      lignes.push('• Maintenant : passe les tests standardisés pour avoir un point de départ mesuré.');
      lignes.push('• Jusqu\'à J-4 : 3 séances par semaine sur tes priorités (' + prio.join(', ') + ') et la régularité. Pas de nouveau coup à apprendre : on fiabilise ce que tu as.');
    } else {
      lignes.push('• C\'est court : pas de changement technique, on fiabilise. 2 séances de régularité et de volées, intensité modérée.');
    }
    lignes.push('• J-3 à J-1 : séances courtes et légères, pas de fatigue au bras. Repos complet la veille si tu te sens lourd.');
    lignes.push('• Après chaque match du tournoi, remplis le journal : c\'est ce qui affinera tes priorités.');
    actions.push({ label: 'Séance régularité 30 min', type: 'session', opts: { duree: 30, env: env || 'mur', intensite: 2, focus: 'reg', materiel } });
    actions.push({ label: 'Voir les tests', type: 'nav', to: 'tests' });
    return { texte: lignes.join('\n'), actions };
  }

  if (progres && !duree && !env) {
    const lvl = globalLevel(state, D);
    const prio = priorities(state, D, now).slice(0, 3).map(p => D.SKILLS[p.comp].nom.toLowerCase());
    const wl = weekLoad(state, now);
    lignes.push(lvl.niveau !== null ? 'Niveau estimé : ' + lvl.niveau + '/10 (confiance ' + lvl.confiance + ').' : 'Je n\'ai pas encore assez de données pour estimer ton niveau.');
    lignes.push('Tes 3 priorités : ' + prio.join(', ') + '.');
    lignes.push('Cette semaine : ' + wl.seances + ' séance(s), ' + wl.matchs + ' match(s), ' + wl.minutes + ' min.');
    lignes.push(state.sessions.length + ' séance(s) au total.');
    actions.push({ label: 'Voir ma progression', type: 'nav', to: 'progres' });
    return { texte: lignes.join('\n'), actions };
  }

  if (probleme) {
    const f = findDiagnostic(text, D);
    if (f) {
      lignes.push('On va chercher la cause. Je te pose quelques questions, puis je te propose des hypothèses et un exercice correctif avec un objectif mesurable.');
      actions.push({ label: 'Diagnostic : ' + f.diag.titre, type: 'diag', id: f.diag.id });
      return { texte: lignes.join('\n'), actions };
    }
  }

  if (duree || env || comp || fatigue) {
    const o = { duree: duree || 20, env: env || 'mur', intensite: fatigue ? 1 : 2, focus: comp || 'auto', materiel };
    if (fatigue) lignes.push('Fatigué : je te propose une séance légère, centrée sur le geste plutôt que l\'intensité.');
    lignes.push('Séance de ' + o.duree + ' min, ' + D.ENVS[o.env].nom.toLowerCase() + (comp ? ', axée ' + D.SKILLS[comp].nom.toLowerCase() : ', sur tes priorités') + '.');
    if (!env) lignes.push('(Je suppose que tu as un mur : dis-moi si tu es à la maison, seul sur un terrain ou avec un partenaire.)');
    actions.push({ label: 'Générer cette séance', type: 'session', opts: o });
    if (comp) {
      const prog = D.PROGRAMS.find(p => p.comp === comp);
      if (prog && (!state.programme || state.programme.id !== prog.id)) actions.push({ label: 'Programme : ' + prog.nom, type: 'programme', id: prog.id });
    }
    return { texte: lignes.join('\n'), actions };
  }

  return {
    texte: 'Je suis un coach à règles, sans IA : je comprends des demandes simples. Par exemple :\n• « J\'ai 15 minutes et un mur »\n• « Je rate mon smash »\n• « J\'ai un tournoi dans 3 semaines »\n• « J\'ai mal au coude »\n• « Où j\'en suis ? »',
    actions: []
  };
}

// ───────── Import d'une sauvegarde : fusion (ajoute et met à jour, ne supprime rien) ─────────
// Les listes sont fusionnées par id : un élément du fichier remplace celui qui a le même id, les autres sont ajoutés.
// Les valeurs isolées (profil, questionnaire, programme, réglages) sont reprises du fichier quand il en contient.
function fusionnerSauvegarde(state, sauvegarde) {
  normaliserEtat(state);
  const d = normaliserEtat(Object.assign(emptyState(), JSON.parse(JSON.stringify(sauvegarde))));
  const res = { ajoutes: 0, misAJour: 0 };
  const memeContenu = (a, b) => JSON.stringify(a) === JSON.stringify(b);
  function fusionListe(cible, source, idDe) {
    const index = new Map(cible.map((x, i) => [String(idDe(x)), i]));
    source.forEach(x => {
      if (!x || idDe(x) === undefined || idDe(x) === null) return;
      const i = index.get(String(idDe(x)));
      if (i === undefined) { index.set(String(idDe(x)), cible.length); cible.push(x); res.ajoutes++; }
      else if (!memeContenu(cible[i], x)) { cible[i] = x; res.misAJour++; }
    });
  }
  const parId = x => x.id;
  fusionListe(state.sessions, d.sessions || [], parId);
  fusionListe(state.matchs, d.matchs || [], parId);
  fusionListe(state.jeu.seances, d.jeu.seances, parId);
  fusionListe(state.jeu.abonnements, d.jeu.abonnements, parId);
  fusionListe(state.jeu.aVerifier, d.jeu.aVerifier, parId);
  if (!Array.isArray(state.diagFlags)) state.diagFlags = [];
  fusionListe(state.diagFlags, Array.isArray(d.diagFlags) ? d.diagFlags : [], parId);
  if (!Array.isArray(state.programmesFinis)) state.programmesFinis = [];
  fusionListe(state.programmesFinis, Array.isArray(d.programmesFinis) ? d.programmesFinis : [], x => x.id + '@' + x.date);
  state.exoEtat = state.exoEtat || {};
  Object.keys(d.exoEtat || {}).forEach(k => {
    if (!(k in state.exoEtat)) res.ajoutes++; else if (state.exoEtat[k] !== d.exoEtat[k]) res.misAJour++;
    state.exoEtat[k] = d.exoEtat[k];
  });
  ['profil', 'quest', 'programme', 'reglages', 'dernieresOptions'].forEach(k => {
    if (sauvegarde[k] === null || sauvegarde[k] === undefined) return; // absent du fichier (pas une valeur par défaut)
    if (state[k] === null || state[k] === undefined) res.ajoutes++; else if (!memeContenu(state[k], d[k])) res.misAJour++;
    state[k] = d[k];
  });
  if (sauvegarde.jeu && sauvegarde.jeu.config && !memeContenu(state.jeu.config, d.jeu.config)) { state.jeu.config = d.jeu.config; res.misAJour++; }
  // Ne pas oublier qu'une reprise MonPadel a déjà eu lieu, ici ou dans le fichier.
  state.migrations = Object.assign({}, d.migrations || {}, state.migrations);
  return res;
}

const ENGINE = {
  dayKey, weekStart, daysBetween, norm, exoById, emptyState,
  questScores, itemValue, exoHistory, testToScore, observedScores, skillProfile, globalLevel, priorities,
  recentGene, matchYesterday, consecutiveDays, weekLoad, safetyContext, isEligible,
  evaluateExo, updateExoStates, generateSession,
  programStatus, programSession, advanceProgram,
  matchTrends, diagnose, findDiagnostic, weeklyGoal, records, BADGES, badges, coachReply,
  // jeu, raquette, abonnement, reprise MonPadel
  JEU_CONFIG, emptyJeu, normaliserEtat, ajouterMois, cycleDe, cyclesAbonnement, abonnementActif, seancesDuCycle,
  coutSeance, modeSaisie, jeuStats, statsAbonnement, verifierAbonnement, normaliserMonPadel, fusionMonPadel,
  fusionnerSauvegarde
};
if (typeof module !== 'undefined' && module.exports) module.exports = ENGINE;
else root.PADEL_ENGINE = ENGINE;
})(this);
