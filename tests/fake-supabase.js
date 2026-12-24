// Faux client Supabase en mémoire, servi à la place du module CDN.
// L'état (session, profiles, seances) est stocké dans localStorage["fake-sb"].
module.exports.FAKE_MODULE = `
const KEY = "fake-sb";
const listeners = [];
function load(){ try { return JSON.parse(localStorage.getItem(KEY) || "{}"); } catch (e) { return {}; } }
function save(d){ localStorage.setItem(KEY, JSON.stringify(d)); }
function table(d, name){ d[name] = d[name] || []; return d[name]; }

function builder(name){
  let op = "select", filters = [], payload = null, single = false, plage = null;
  const match = r => filters.every(([c, v]) => r[c] === v);
  function exec(){
    const d = load(); const rows = table(d, name);
    if (op === "select") {
      let out = rows.filter(match);
      // Comme le vrai serveur : tri created_at décroissant puis id, et 1000 lignes au plus par requête
      out.sort((x, y) => String(y.created_at || "").localeCompare(String(x.created_at || "")) || String(x.id).localeCompare(String(y.id)));
      const [de, a] = plage || [0, out.length - 1];
      out = out.slice(de, Math.min(a, de + 999) + 1);
      if (single) out = out[0] || null;
      save(d); return { data: out, error: null };
    }
    if (op === "upsert") {
      const list = Array.isArray(payload) ? payload : [payload];
      const key = name === "profiles" ? "user_id" : "id";
      list.forEach(row => {
        const i = rows.findIndex(r => r[key] === row[key]);
        if (i >= 0) rows[i] = { ...rows[i], ...row }; else rows.push({ ...row, created_at: new Date().toISOString() });
      });
      save(d); return { data: null, error: null };
    }
    if (op === "delete") {
      const keep = rows.filter(r => !match(r));
      d[name] = keep; save(d); return { data: null, error: null };
    }
    return { data: null, error: null };
  }
  const b = {
    select(){ op = "select"; return b; },
    upsert(rows){ op = "upsert"; payload = rows; return b; },
    delete(){ op = "delete"; return b; },
    eq(c, v){ filters.push([c, v]); return b; },
    order(){ return b; }, limit(n){ plage = [0, n - 1]; return b; }, range(de, a){ plage = [de, a]; return b; },
    maybeSingle(){ single = true; return b; },
    then(res, rej){ return Promise.resolve(exec()).then(res, rej); }
  };
  return b;
}

const auth = {
  async getSession(){ return { data: { session: load().session || null }, error: null }; },
  async signOut(){ const d = load(); d.session = null; save(d); return { error: null }; },
  onAuthStateChange(cb){ listeners.push(cb); return { data: { subscription: {} } }; },
  // Comme le vrai serveur : un code faux ou expiré donne la même erreur, le bon ouvre la session
  async verifyOtp({ email, token }){
    if (!email) return { error: null };
    if (token !== "123456") return { error: { code: "otp_expired", message: "Token has expired or is invalid" } };
    const d = load(); d.session = { user: { id: "user-code", email } }; save(d);
    listeners.forEach(cb => cb("SIGNED_IN", d.session));
    return { error: null };
  },
  async signInWithOtp(){ return { error: null }; }
};

async function rpc(name){
  if (name !== "delete_my_account") return { error: { message: "unknown rpc" } };
  const d = load(); const s = d.session;
  if (!s) return { error: { message: "not authenticated" } };
  d.profiles = (d.profiles || []).filter(p => p.user_id !== s.user.id);
  d.seances = (d.seances || []).filter(x => x.user_id !== s.user.id);
  d.session = null; save(d);
  return { error: null };
}

export function createClient(){ return { auth, from: name => builder(name), rpc }; }
`;

// Adresse de la vraie bibliothèque, remplacée par le faux client
module.exports.SUPA = '**/vendor/supabase.js*';
