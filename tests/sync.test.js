// Tests du moteur de synchro (sync.js) avec un faux serveur en mémoire qui reproduit sync_push :
// la plus récente gagne, et refus des modifs datées de plus de 5 minutes dans le futur.
// Lancer : node tests/sync.test.js
const assert = require('assert');
const { creerMoteur, aides, empreinte } = require('../sync.js');

let pass = 0;
const tests = [];
const t = (name, fn) => tests.push([name, fn]);

// Heure du serveur = heure réelle + un décalage réglable par test.
let decalageServeur = 0;
const heureServeur = () => Date.now() + decalageServeur;
const baseServerAt = Date.now();
function fauxServeur() {
  const lignes = new Map(); // clé app|collection|id → ligne
  let seq = 0;
  return {
    lignes,
    panne: false,
    async pousser(rows) {
      if (this.panne) throw new Error('Failed to fetch');
      const refuses = [];
      rows.forEach(r => {
        if (Date.parse(r.updated_at) > heureServeur() + 5 * 60000) { refuses.push({ app: r.app, collection: r.collection, id: r.id, updated_at: r.updated_at, raison: 'horloge_en_avance' }); return; }
        const k = r.app + '|' + r.collection + '|' + r.id, ex = lignes.get(k);
        if (ex && Date.parse(ex.updated_at) >= Date.parse(r.updated_at)) return;
        seq++;
        lignes.set(k, { app: r.app, collection: r.collection, id: r.id, data: JSON.parse(JSON.stringify(r.data)), updated_at: r.updated_at, deleted: !!r.deleted, server_at: new Date(baseServerAt + seq).toISOString() });
      });
      return refuses;
    },
    async tirer(app, depuis, offset, n) {
      if (this.panne) throw new Error('Failed to fetch');
      return [...lignes.values()].filter(l => l.app === app && (!depuis || Date.parse(l.server_at) > Date.parse(depuis)))
        .sort((a, b) => Date.parse(a.server_at) - Date.parse(b.server_at)).slice(offset, offset + n)
        .map(l => JSON.parse(JSON.stringify(l)));
    }
  };
}
function stockage() { const m = new Map(); return { getItem: k => (m.has(k) ? m.get(k) : null), setItem: (k, v) => m.set(k, String(v)), removeItem: k => m.delete(k), m }; }

// Un « appareil » : son état d'app, son stockage, son horloge et son moteur.
function appareil(serveur, nom, decalage) {
  const a = { nom, decalage: decalage || 0, secours: 0, S: { seances: [], reglages: { son: true } } };
  a.moteur = creerMoteur({
    app: 'padel', prefixe: 'test-sync-', stockage: stockage(), api: serveur,
    maintenant: () => Date.now() + a.decalage,
    copieDeSecours: () => { a.secours++; return true; },
    collections: {
      seances: aides.liste(() => a.S.seances),
      reglages: aides.uniques({ reglages: [() => a.S.reglages, v => { a.S.reglages = v; }] })
    }
  });
  a.sync = async () => {
    if (!a.moteur.connecte('u1')) await a.moteur.premiereConnexion('u1');
    a.moteur.detecter();
    const env = await a.moteur.envoyer();
    const recus = await a.moteur.recuperer();
    return { env, recus };
  };
  return a;
}
const ids = a => a.S.seances.map(x => x.id).sort();
const attendre = ms => new Promise(r => setTimeout(r, ms));

t('empreinte indépendante de l\'ordre des clés', () => {
  assert.strictEqual(empreinte({ a: 1, b: [1, { c: 2, d: 3 }] }), empreinte({ b: [1, { d: 3, c: 2 }], a: 1 }));
  assert.notStrictEqual(empreinte({ a: 1 }), empreinte({ a: 2 }));
});

t('première connexion : envoi de tout le local, avec copie de secours', async () => {
  const srv = fauxServeur(), A = appareil(srv, 'iPhone');
  A.S.seances.push({ id: 's1', prix: 10 }, { id: 's2', prix: 12 });
  await A.sync();
  assert.strictEqual(A.secours, 1);
  assert.strictEqual(srv.lignes.size, 3); // 2 séances + réglages
  assert.strictEqual(A.moteur.enAttente(), 0);
});

t('2e appareil : fusion par élément, sans écraser ni dupliquer', async () => {
  const srv = fauxServeur(), A = appareil(srv, 'iPhone'), B = appareil(srv, 'PC');
  A.S.seances.push({ id: 's1', prix: 10 }, { id: 'commun', prix: 5 });
  await A.sync();
  B.S.seances.push({ id: 's2', prix: 20 }, { id: 'commun', prix: 5 });
  await B.sync();
  assert.deepStrictEqual(ids(B), ['commun', 's1', 's2']);
  await A.sync();
  assert.deepStrictEqual(ids(A), ['commun', 's1', 's2']);
  assert.strictEqual(srv.lignes.size, 4);
});

t('2e appareil : élément différent des deux côtés → le cloud gagne', async () => {
  const srv = fauxServeur(), A = appareil(srv, 'iPhone'), B = appareil(srv, 'PC');
  A.S.reglages = { son: false };
  await A.sync();
  B.S.reglages = { son: true }; // valeur par défaut d'un appareil neuf
  await B.sync();
  assert.strictEqual(B.S.reglages.son, false);
});

t('modif d\'un côté → arrive de l\'autre', async () => {
  const srv = fauxServeur(), A = appareil(srv, 'iPhone'), B = appareil(srv, 'PC');
  await A.sync(); await B.sync();
  A.S.seances.push({ id: 'n1', prix: 15 });
  await A.sync();
  const r = await B.sync();
  assert.strictEqual(r.recus, 1);
  assert.deepStrictEqual(ids(B), ['n1']);
});

t('hors ligne des deux côtés sur des éléments différents : rien n\'est perdu', async () => {
  const srv = fauxServeur(), A = appareil(srv, 'iPhone'), B = appareil(srv, 'PC');
  await A.sync(); await B.sync();
  srv.panne = true;
  A.S.seances.push({ id: 'a1' }); B.S.seances.push({ id: 'b1' });
  await assert.rejects(A.sync()); await assert.rejects(B.sync());
  assert.strictEqual(A.moteur.enAttente(), 1);
  srv.panne = false;
  await A.sync(); await B.sync(); await A.sync();
  assert.deepStrictEqual(ids(A), ['a1', 'b1']);
  assert.deepStrictEqual(ids(B), ['a1', 'b1']);
});

t('suppression propagée', async () => {
  const srv = fauxServeur(), A = appareil(srv, 'iPhone'), B = appareil(srv, 'PC');
  A.S.seances.push({ id: 'x' }, { id: 'y' });
  await A.sync(); await B.sync();
  A.S.seances = A.S.seances.filter(s => s.id !== 'x'); // l'app réaffecte le tableau
  await A.sync(); await B.sync();
  assert.deepStrictEqual(ids(B), ['y']);
  assert.strictEqual(srv.lignes.get('padel|seances|x').deleted, true);
});

t('même élément modifié des deux côtés : la plus récente gagne, même envoyée en premier', async () => {
  const srv = fauxServeur(), A = appareil(srv, 'iPhone'), B = appareil(srv, 'PC');
  A.S.seances.push({ id: 'z', prix: 1 });
  await A.sync(); await B.sync();
  srv.panne = true;
  A.S.seances[0].prix = 2; A.moteur.detecter(); // modif ancienne (iPhone)
  await attendre(5);
  B.S.seances[0].prix = 3; B.moteur.detecter(); // modif récente (PC)
  srv.panne = false;
  await B.sync();  // la plus récente arrive d'abord
  await A.sync();  // l'ancienne arrive ensuite : refusée par le serveur, puis remplacée localement
  await B.sync();
  assert.strictEqual(srv.lignes.get('padel|seances|z').data.prix, 3);
  assert.strictEqual(A.S.seances[0].prix, 3);
  assert.strictEqual(B.S.seances[0].prix, 3);
});

t('même élément modifié des deux côtés : la plus récente gagne, envoyée en dernier', async () => {
  const srv = fauxServeur(), A = appareil(srv, 'iPhone'), B = appareil(srv, 'PC');
  A.S.seances.push({ id: 'z', prix: 1 });
  await A.sync(); await B.sync();
  A.S.seances[0].prix = 2; A.moteur.detecter();
  await attendre(5);
  B.S.seances[0].prix = 3; B.moteur.detecter();
  await A.sync(); await B.sync(); await A.sync();
  assert.strictEqual(A.S.seances[0].prix, 3);
  assert.strictEqual(B.S.seances[0].prix, 3);
});

t('une modif locale en attente n\'est pas écrasée par une version plus ancienne reçue', async () => {
  const srv = fauxServeur(), A = appareil(srv, 'iPhone'), B = appareil(srv, 'PC');
  A.S.seances.push({ id: 'w', prix: 1 });
  await A.sync(); await B.sync();
  B.S.seances[0].prix = 2; await B.sync();    // modif ancienne, déjà sur le serveur
  await attendre(5);
  A.S.seances[0].prix = 3; A.moteur.detecter(); // modif récente, pas encore envoyée
  await A.moteur.recuperer();                   // la version de B arrive avant l'envoi
  assert.strictEqual(A.S.seances[0].prix, 3);
  assert.strictEqual(A.moteur.enAttente(), 1);
  await A.sync(); await B.sync();
  assert.strictEqual(B.S.seances[0].prix, 3);
});

t('horloge en avance : modif refusée, gardée en file, puis acceptée', async () => {
  const srv = fauxServeur(), A = appareil(srv, 'iPhone', 60 * 60000); // 1 h d'avance
  A.S.seances.push({ id: 'f' });
  const r = await A.sync();
  assert.ok(r.env.refuses.length >= 1);
  assert.ok(A.moteur.enAttente() >= 1);
  assert.ok(!srv.lignes.has('padel|seances|f'));
  decalageServeur = 61 * 60000; // l'heure réelle a rattrapé
  await A.sync();
  assert.strictEqual(A.moteur.enAttente(), 0);
  assert.ok(srv.lignes.has('padel|seances|f'));
  decalageServeur = 0;
});

t('rien à envoyer quand rien n\'a changé', async () => {
  const srv = fauxServeur(), A = appareil(srv, 'iPhone');
  A.S.seances.push({ id: 'q' });
  await A.sync();
  assert.strictEqual(A.moteur.detecter(), 0);
  const avant = srv.lignes.get('padel|seances|q').server_at;
  await A.sync();
  assert.strictEqual(srv.lignes.get('padel|seances|q').server_at, avant);
});

t('un élément reçu n\'est pas renvoyé (pas de ping-pong)', async () => {
  const srv = fauxServeur(), A = appareil(srv, 'iPhone'), B = appareil(srv, 'PC');
  await A.sync(); await B.sync();
  A.S.seances.push({ id: 'p', b: { y: 1, x: 2 } });
  await A.sync(); await B.sync();
  assert.strictEqual(B.moteur.detecter(), 0);
});

t('déconnexion : le moteur oublie tout, la reconnexion refusionne sans doublon', async () => {
  const srv = fauxServeur(), A = appareil(srv, 'iPhone');
  A.S.seances.push({ id: 'r1' });
  await A.sync();
  A.moteur.oublier();
  assert.strictEqual(A.moteur.connecte('u1'), false);
  assert.strictEqual(A.moteur.detecter(), 0); // non connecté : rien n'est suivi
  await A.sync();
  assert.deepStrictEqual(ids(A), ['r1']);
  assert.strictEqual(A.secours, 2);
});

(async () => {
  for (const [name, fn] of tests) {
    try { await fn(); pass++; } catch (e) { console.error('ÉCHEC', name, '\n ', e.message); process.exitCode = 1; }
  }
  console.log(pass + '/' + tests.length + ' tests de synchro OK');
})();
