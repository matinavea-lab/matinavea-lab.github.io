// Mycelium RP — núcleo: cifrado, servidor, caché local y sincronización.
// Todo lo del proyecto se cifra en el teléfono con la llave del proyecto (AES-GCM 256).
// La llave del proyecto se entrega a cada miembro cifrada con su llave pública (ECDH P-256 + AES-GCM).
// La llave privada de cada persona viaja al servidor cifrada con su contraseña (PBKDF2 310 000).
window.MYC = (() => {
  'use strict';
  const CFG = window.DELTA_CONFIG || {};
  const te = new TextEncoder(), td = new TextDecoder();
  const b64 = (buf) => { const a = new Uint8Array(buf); let x = ''; for (let i = 0; i < a.length; i += 0x8000) x += String.fromCharCode.apply(null, a.subarray(i, i + 0x8000)); return btoa(x); };
  const unb64 = (x) => Uint8Array.from(atob(x), (c) => c.charCodeAt(0));
  const rand = (n) => crypto.getRandomValues(new Uint8Array(n));
  const uuid = () => (crypto.randomUUID ? crypto.randomUUID() : 'xxxxxxxx-xxxx-4xxx-yxxx-xxxxxxxxxxxx'.replace(/[xy]/g, (c) => { const r = (Math.random() * 16) | 0; return (c === 'x' ? r : (r & 3) | 8).toString(16); }));
  const S = crypto.subtle;
  const ECDH = { name: 'ECDH', namedCurve: 'P-256' };

  // ---------- cifrado ----------
  async function kek(password, salt) { const base = await S.importKey('raw', te.encode(password), 'PBKDF2', false, ['deriveKey']); return S.deriveKey({ name: 'PBKDF2', salt, iterations: 310000, hash: 'SHA-256' }, base, { name: 'AES-GCM', length: 256 }, false, ['encrypt', 'decrypt']); }
  async function newIdentity(password) {
    const kp = await S.generateKey(ECDH, true, ['deriveKey']);
    const pub = await S.exportKey('jwk', kp.publicKey), pk8 = await S.exportKey('pkcs8', kp.privateKey);
    const salt = rand(16), iv = rand(12), ct = await S.encrypt({ name: 'AES-GCM', iv }, await kek(password, salt), pk8);
    return { pub, priv_enc: { salt: b64(salt), iv: b64(iv), ct: b64(ct) }, pk8: b64(pk8) };
  }
  async function openIdentity(password, priv_enc) {
    try { return b64(await S.decrypt({ name: 'AES-GCM', iv: unb64(priv_enc.iv) }, await kek(password, unb64(priv_enc.salt)), unb64(priv_enc.ct))); }
    catch (e) { throw new Error('Esa contraseña no abre tu llave de Mycelium'); }
  }
  async function reseal(password, pk8b64) { const salt = rand(16), iv = rand(12); const ct = await S.encrypt({ name: 'AES-GCM', iv }, await kek(password, salt), unb64(pk8b64)); return { salt: b64(salt), iv: b64(iv), ct: b64(ct) }; }
  const privKey = (pk8b64) => S.importKey('pkcs8', unb64(pk8b64), ECDH, false, ['deriveKey']);
  async function wrapFor(pubJwk, rawKeyB64) {
    const eph = await S.generateKey(ECDH, true, ['deriveKey']);
    const pub = await S.importKey('jwk', pubJwk, ECDH, false, []);
    const k = await S.deriveKey({ name: 'ECDH', public: pub }, eph.privateKey, { name: 'AES-GCM', length: 256 }, false, ['encrypt']);
    const iv = rand(12), ct = await S.encrypt({ name: 'AES-GCM', iv }, k, unb64(rawKeyB64));
    return { epk: await S.exportKey('jwk', eph.publicKey), iv: b64(iv), ct: b64(ct) };
  }
  async function unwrapWith(pk8b64, enc) {
    const epk = await S.importKey('jwk', enc.epk, ECDH, false, []);
    const k = await S.deriveKey({ name: 'ECDH', public: epk }, await privKey(pk8b64), { name: 'AES-GCM', length: 256 }, false, ['decrypt']);
    return b64(await S.decrypt({ name: 'AES-GCM', iv: unb64(enc.iv) }, k, unb64(enc.ct)));
  }
  const keyCache = new Map();
  async function aes(rawB64) { if (!keyCache.has(rawB64)) keyCache.set(rawB64, await S.importKey('raw', unb64(rawB64), 'AES-GCM', false, ['encrypt', 'decrypt'])); return keyCache.get(rawB64); }
  async function seal(rawB64, obj) { const iv = rand(12); const ct = await S.encrypt({ name: 'AES-GCM', iv }, await aes(rawB64), te.encode(JSON.stringify(obj))); return { v: 1, iv: b64(iv), ct: b64(ct) }; }
  async function open(rawB64, enc) { const pt = await S.decrypt({ name: 'AES-GCM', iv: unb64(enc.iv) }, await aes(rawB64), unb64(enc.ct)); return JSON.parse(td.decode(pt)); }
  async function sealBytes(rawB64, bytes) { const iv = rand(12); const ct = await S.encrypt({ name: 'AES-GCM', iv }, await aes(rawB64), bytes); const out = new Uint8Array(12 + ct.byteLength); out.set(iv, 0); out.set(new Uint8Array(ct), 12); return out; }
  async function openBytes(rawB64, buf) { const a = new Uint8Array(buf); return new Uint8Array(await S.decrypt({ name: 'AES-GCM', iv: a.slice(0, 12) }, await aes(rawB64), a.slice(12))); }
  const newProjectKey = () => b64(rand(32));

  // ---------- errores legibles ----------
  function errText(e) {
    const m = String((e && e.message) || e || '');
    if (/Invalid login credentials/i.test(m)) return 'Correo o contraseña incorrectos';
    if (/already registered/i.test(m)) return 'Ese correo ya tiene cuenta: inicia sesión';
    if (/Password should be at least/i.test(m)) return 'La contraseña debe tener al menos 6 caracteres';
    if (/Email not confirmed/i.test(m)) return 'Confirma tu correo (revisa tu bandeja y spam) y vuelve a intentar';
    if (/relation .*myc_|does not exist/i.test(m)) return 'Falta preparar el servidor de Mycelium (correr supabase.sql)';
    if (/Failed to fetch|NetworkError|Load failed|network/i.test(m)) return 'Sin conexión; se guardará cuando vuelva la señal';
    return m || 'Algo salió mal';
  }

  // ---------- servidor ----------
  function makeApi() {
    if (window.MYC_MOCK) return window.MYC_MOCK;
    if (!(CFG.supabaseUrl && CFG.supabaseKey && window.supabase)) return null;
    const c = window.supabase.createClient(CFG.supabaseUrl, CFG.supabaseKey, { auth: { persistSession: true, autoRefreshToken: true, storageKey: 'delta-finance-auth' } });
    const chk = ({ data, error }) => { if (error) throw new Error(errText(error)); return data; };
    const toUser = (u) => u && { id: u.id, email: u.email, name: (u.user_metadata && u.user_metadata.name) || '' };
    return {
      async session() { const { data } = await c.auth.getSession(); return toUser(data.session && data.session.user); },
      async signUp(email, password, name) { const d = chk(await c.auth.signUp({ email, password, options: { data: { name }, emailRedirectTo: 'https://matinavea-lab.github.io/confirmado/' } })); return { user: d.session ? toUser(d.user) : null, needsConfirm: !d.session }; },
      async signIn(email, password) { return toUser(chk(await c.auth.signInWithPassword({ email, password })).user); },
      async signOut() { await c.auth.signOut(); },
      async resetPassword(email) { chk(await c.auth.resetPasswordForEmail(email, { redirectTo: 'https://matinavea-lab.github.io/mycelium/' })); },
      async myKey() { return chk(await c.from('myc_keys').select('*').eq('user_id', (await c.auth.getUser()).data.user.id).maybeSingle()); },
      async putKey(row) { chk(await c.from('myc_keys').upsert({ ...row, updated_at: new Date().toISOString() })); },
      async keys(ids) { if (!ids.length) return []; return chk(await c.from('myc_keys').select('user_id, name, pub').in('user_id', ids)); },
      async memberships() { return chk(await c.from('myc_members').select('project_id, role, key_enc, myc_projects(id, owner, meta_enc, updated_at)').eq('user_id', (await c.auth.getUser()).data.user.id)); },
      async members(pid) { return chk(await c.from('myc_members').select('user_id, role, created_at').eq('project_id', pid)); },
      async createProject(id, meta_enc) { chk(await c.from('myc_projects').insert({ id, meta_enc })); },
      async updateProject(id, meta_enc) { chk(await c.from('myc_projects').update({ meta_enc, updated_at: new Date().toISOString() }).eq('id', id)); },
      async deleteProject(id) { chk(await c.from('myc_projects').delete().eq('id', id)); },
      async addMember(project_id, user_id, role, key_enc) { chk(await c.from('myc_members').insert({ project_id, user_id, role, key_enc })); },
      async setRole(project_id, user_id, role) { chk(await c.from('myc_members').update({ role }).eq('project_id', project_id).eq('user_id', user_id)); },
      async removeMember(project_id, user_id) { chk(await c.from('myc_members').delete().eq('project_id', project_id).eq('user_id', user_id)); },
      async createInvite(project_id, role) { const token = b64(rand(18)).replace(/[+/=]/g, (ch) => ({ '+': '-', '/': '_', '=': '' }[ch])); chk(await c.from('myc_invites').insert({ token, project_id, role })); return token; },
      async requestJoin(token) { return chk(await c.rpc('myc_request_join', { t: token })); },
      async requests(pid) { return chk(await c.from('myc_requests').select('user_id, role, created_at').eq('project_id', pid)); },
      async myRequests() { return chk(await c.from('myc_requests').select('project_id, created_at').eq('user_id', (await c.auth.getUser()).data.user.id)); },
      async dropRequest(project_id, user_id) { chk(await c.from('myc_requests').delete().eq('project_id', project_id).eq('user_id', user_id)); },
      async itemsSince(pid, since) { let q = c.from('myc_items').select('id, kind, data_enc, deleted, updated_by, updated_at').eq('project_id', pid).order('updated_at').limit(1000); if (since) q = q.gt('updated_at', since); return chk(await q); },
      async putItems(rows) { if (rows.length) chk(await c.from('myc_items').upsert(rows)); },
      async log(pid) { return chk(await c.from('myc_log').select('id, user_id, data_enc, created_at').eq('project_id', pid).order('created_at', { ascending: false }).limit(60)); },
      async addLog(project_id, data_enc) { chk(await c.from('myc_log').insert({ project_id, data_enc })); },
      async upload(path, bytes) { chk(await c.storage.from('myc').upload(path, new Blob([bytes], { type: 'application/octet-stream' }))); },
      async download(path) { const { data, error } = await c.storage.from('myc').download(path); if (error) throw new Error(errText(error)); return data.arrayBuffer(); },
      async removeFile(path) { await c.storage.from('myc').remove([path]); },
    };
  }

  // ---------- almacenamiento local (IndexedDB para fotos; localStorage para el resto) ----------
  const idb = (() => {
    let dbp = null;
    const db = () => dbp || (dbp = new Promise((ok, fail) => { const r = indexedDB.open('mycelium', 1); r.onupgradeneeded = () => r.result.createObjectStore('blobs'); r.onsuccess = () => ok(r.result); r.onerror = () => fail(r.error); }));
    const tx = async (mode, fn) => { const d = await db(); return new Promise((ok, fail) => { const t = d.transaction('blobs', mode); const st = t.objectStore('blobs'); const r = fn(st); t.oncomplete = () => ok(r && r.result); t.onerror = () => fail(t.error); }); };
    return { get: (k) => tx('readonly', (s) => s.get(k)), set: (k, v) => tx('readwrite', (s) => s.put(v, k)), del: (k) => tx('readwrite', (s) => s.delete(k)) };
  })();

  return { b64, unb64, uuid, newIdentity, openIdentity, reseal, wrapFor, unwrapWith, seal, open, sealBytes, openBytes, newProjectKey, errText, makeApi, idb };
})();
