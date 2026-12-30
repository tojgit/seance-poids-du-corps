// Personnage 3D : petit moteur maison (WebGL2, sans bibliothèque). Un corps, des poses clés, mains et pieds posés au point demandé.
// Chargé après la page par js/perso.js.
const PersoMoteur = CORPS => {
  const v = {
    add: (a, b) => [a[0] + b[0], a[1] + b[1], a[2] + b[2]],
    sub: (a, b) => [a[0] - b[0], a[1] - b[1], a[2] - b[2]],
    mul: (a, k) => [a[0] * k, a[1] * k, a[2] * k],
    dot: (a, b) => a[0] * b[0] + a[1] * b[1] + a[2] * b[2],
    cross: (a, b) => [a[1] * b[2] - a[2] * b[1], a[2] * b[0] - a[0] * b[2], a[0] * b[1] - a[1] * b[0]],
    len: a => Math.hypot(a[0], a[1], a[2]),
    norm: a => {
      const l = Math.hypot(a[0], a[1], a[2]) || 1;
      return [a[0] / l, a[1] / l, a[2] / l];
    },
    mix: (a, b, k) => [a[0] + (b[0] - a[0]) * k, a[1] + (b[1] - a[1]) * k, a[2] + (b[2] - a[2]) * k],
  };
  // Matrices 3x3 rangées par colonnes [X,Y,Z]
  const app = (M, p) => [0, 1, 2].map(i => M[0][i] * p[0] + M[1][i] * p[1] + M[2][i] * p[2]);
  const mm = (A, B) => B.map(c => app(A, c));
  const tr = M => [0, 1, 2].map(i => [M[0][i], M[1][i], M[2][i]]);
  // Repère à partir d'un axe principal a et d'un axe secondaire b
  const base = (a, b) => {
    const d = v.norm(a),
      n = v.norm(v.sub(b, v.mul(d, v.dot(b, d))));
    return [d, n, v.cross(d, n)];
  };
  const vers = (d0, n0, d, n) => mm(base(d, n), tr(base(d0, n0)));
  const droit = (up, front) => {
    const y = v.norm(up),
      z = v.norm(v.sub(front, v.mul(y, v.dot(front, y))));
    return [v.cross(y, z), y, z];
  };
  const axe = (u, a) => {
    const [x, y, z] = v.norm(u),
      c = Math.cos(a),
      s = Math.sin(a),
      t = 1 - c;
    return [
      [t * x * x + c, t * x * y + s * z, t * x * z - s * y],
      [t * x * y - s * z, t * y * y + c, t * y * z + s * x],
      [t * x * z + s * y, t * y * z - s * x, t * z * z + c],
    ];
  };
  const mixR = (A, B, k) => droit(v.mix(A[1], B[1], k), v.mix(A[2], B[2], k));

  const dec = (s, T) => {
    const b = atob(s),
      u = new Uint8Array(b.length);
    for (let i = 0; i < b.length; i++) u[i] = b.charCodeAt(i);
    return new T(u.buffer);
  };
  const C = CORPS,
    J = C.J,
    ex = C.ex,
    sol = C.minY;
  const G = {
    pos: dec(C.pos, Int16Array),
    nor: dec(C.nor, Int8Array),
    tri: dec(C.tri, Uint16Array),
    bi: dec(C.bi, Uint8Array),
    bw: dec(C.bw, Uint8Array),
    mk: dec(C.mk, Uint8Array),
  };
  const id = {};
  C.B.forEach((b, i) => (id[b] = i));

  function resoudre(p) {
    const R = {},
      O = {};
    const pose = (b, par, M) => {
      O[b] = par ? v.add(O[par], app(R[par], v.sub(J[b], J[par]))) : p.P;
      R[b] = M;
    };
    const bas = droit(p.u, p.f),
      haut = droit(p.cu || p.u, p.cf || p.f),
      tete = droit(p.hu || p.cu || p.u, p.hf || p.cf || p.f);
    pose("pelvis", null, bas);
    pose("spine_01", "pelvis", mixR(bas, haut, 0.3));
    pose("spine_02", "spine_01", mixR(bas, haut, 0.68));
    pose("spine_03", "spine_02", haut);
    pose("neck_01", "spine_03", mixR(haut, tete, 0.45));
    pose("head", "neck_01", tete);
    const cadre = { chest: [O.spine_03, haut], head: [O.head, tete], bas: [O.pelvis, bas] };
    for (const s of ["l", "r"]) {
      // Bras
      const h = p["h" + s],
        fr = cadre[h.in],
        pt = x => (fr ? v.add(fr[0], app(fr[1], x)) : x),
        dir = x => (fr ? app(fr[1], x) : x);
      const cible = pt(h.p);
      const sg = s === "l" ? 1 : -1;
      O["clavicle_" + s] = v.add(O.spine_03, app(haut, v.sub(J["clavicle_" + s], J.spine_03)));
      const ep0 = v.add(O.spine_03, app(haut, v.sub(J["upperarm_" + s], J.spine_03)));
      const dl = app(tr(haut), v.norm(v.sub(cible, ep0)));
      const leve = Math.max(0, dl[1] + 0.15) * 0.42,
        avant = Math.max(-0.4, dl[2]) * 0.22;
      R["clavicle_" + s] = mm(haut, mm(axe([0, 0, 1], sg * leve), axe([0, 1, 0], -sg * avant)));
      const bras = (a, b, c, pole0, cib, pole) => {
        const l1 = v.len(v.sub(J[b], J[a])),
          l2 = v.len(v.sub(J[c], J[b]));
        let ch = v.sub(cib, O[a]),
          L = v.len(ch);
        const cd = v.norm(ch);
        L = Math.min(L, (l1 + l2) * 0.9995);
        const x = (l1 * l1 - l2 * l2 + L * L) / (2 * L),
          y = Math.sqrt(Math.max(0, l1 * l1 - x * x));
        const pp = v.norm(v.sub(pole, v.mul(cd, v.dot(pole, cd))));
        O[b] = v.add(O[a], v.add(v.mul(cd, x), v.mul(pp, y)));
        O[c] = v.add(O[a], v.mul(cd, L));
        const c0 = v.sub(J[c], J[a]),
          n0 = v.cross(pole0, c0),
          n = v.cross(pp, cd);
        R[a] = vers(v.sub(J[b], J[a]), n0, v.sub(O[b], O[a]), n);
        R[b] = vers(v.sub(J[c], J[b]), n0, v.sub(O[c], O[b]), n);
      };
      const U = "upperarm_" + s,
        Lo = "lowerarm_" + s,
        H = "hand_" + s;
      O[U] = v.add(O["clavicle_" + s], app(R["clavicle_" + s], v.sub(J[U], J["clavicle_" + s])));
      const c0 = v.norm(v.sub(J[H], J[U])),
        e0 = v.sub(J[Lo], J[U]);
      bras(U, Lo, H, v.sub(e0, v.mul(c0, v.dot(e0, c0))), cible, dir(h.e));
      const fd0 = v.sub(J["fing1_" + s], J[H]);
      let pn0 = v.cross(v.sub(ex["idx_" + s], J[H]), v.sub(ex["pky_" + s], J[H]));
      if (pn0[1] > 0) pn0 = v.mul(pn0, -1);
      if (h.d) {
        const M = vers(fd0, pn0, dir(h.d), dir(h.n));
        // Torsion répartie entre avant-bras et main
        const rel = mm(tr(R[Lo]), M),
          ax = v.norm(v.sub(J[H], J[Lo])),
          t0 = v.norm(v.cross(ax, [0, 0, 1])),
          t1 = app(rel, t0);
        const tp = v.norm(v.sub(t1, v.mul(ax, v.dot(t1, ax)))),
          an = Math.atan2(v.dot(v.cross(t0, tp), ax), v.dot(t0, tp));
        R[Lo] = mm(R[Lo], axe(ax, Math.max(-1.3, Math.min(1.3, an * 0.55))));
        R[H] = M;
      } else R[H] = R[Lo];
      const kn = v.mul(v.norm(v.sub(ex["idx_" + s], ex["pky_" + s])), sg),
        cu = ((h.c === undefined ? 12 : h.c) * Math.PI) / 180;
      pose("fing1_" + s, H, mm(R[H], axe(kn, cu)));
      pose("fing2_" + s, "fing1_" + s, mm(R["fing1_" + s], axe(kn, cu)));
      // Jambes
      const f = p["f" + s],
        T = "thigh_" + s,
        K = "calf_" + s,
        A = "foot_" + s,
        Bo = "ball_" + s;
      O[T] = v.add(O.pelvis, app(bas, v.sub(J[T], J.pelvis)));
      const Rf = vers([0, 0, 1], [0, 1, 0], f.d, f.n),
        ank = f.a || v.sub(f.b, app(Rf, v.sub(J[Bo], J[A])));
      bras(T, K, A, [0, 0, 1], ank, f.k);
      R[A] = Rf;
      pose(Bo, A, f.t ? vers([0, 0, 1], [0, 1, 0], f.t, f.tn || f.n) : Rf);
    }
    return { R, O };
  }

  // Prépare un exercice une fois : même repère d'une pose à l'autre, membres presque tendus vraiment tendus
  const lon = (a, b, c) => v.len(v.sub(J[b], J[a])) + v.len(v.sub(J[c], J[b])),
    LB = lon("upperarm_l", "lowerarm_l", "hand_l"),
    LJ = lon("thigh_l", "calf_l", "foot_l");
  const cadreDe = (n, q) => (n === "head" ? [q.O.head, q.R.head] : n === "bas" ? [q.O.pelvis, q.R.pelvis] : [q.O.spine_03, q.R.spine_03]);
  const versMonde = (h, q) => {
    if (!h.in) return { ...h };
    const [o, M] = cadreDe(h.in, q);
    return { ...h, in: undefined, p: v.add(o, app(M, h.p)), e: app(M, h.e), d: app(M, h.d), n: app(M, h.n) };
  };
  const versCadre = (h, n, q) => {
    if (!n) return h;
    const [o, M] = cadreDe(n, q),
      T = tr(M);
    return { ...h, in: n, p: app(T, v.sub(h.p, o)), e: app(T, h.e), d: app(T, h.d), n: app(T, h.n) };
  };
  function preparer(E) {
    if (E.pret) return E;
    const uns = E.cles.map(c => c.pose),
      op = E.opt || {},
      vus = new Map();
    const pose = p0 => {
      const p = { ...p0 };
      let q = resoudre(p);
      const couche = Math.abs(v.norm(p.u)[1]) < 0.35 && p.P[1] < 0.2;
      if (!p.mou) {
        const libre = s => !op.pieds && (couche || q.O["foot_" + s][1] > 0.2);
        const rat = (s, P = p.P) => {
          const f = p["f" + s],
            Rf = vers([0, 0, 1], [0, 1, 0], f.d, f.n),
            a = f.a || v.sub(f.b, app(Rf, v.sub(J["ball_" + s], J["foot_" + s]))),
            h = v.add(P, app(q.R.pelvis, v.sub(J["thigh_" + s], J.pelvis)));
          return { a, h, r: v.len(v.sub(a, h)) / LJ };
        };
        const poses = [];
        for (const s of ["l", "r"]) {
          const x = rat(s);
          if (x.r < 0.92) continue;
          if (libre(s)) {
            const f = { ...p["f" + s] };
            delete f.b;
            f.a = v.add(x.h, v.mul(v.norm(v.sub(x.a, x.h)), LJ * 0.9995));
            p["f" + s] = f;
          } else poses.push(s);
        }
        if (poses.length) {
          let dir = [0, 0, 0];
          for (const s of poses) {
            const x = rat(s);
            dir = v.add(dir, v.norm(v.sub(x.h, x.a)));
          }
          dir = v.norm(dir);
          let lo = -0.12,
            hi = 0.12;
          for (let i = 0; i < 24; i++) {
            const k = (lo + hi) / 2,
              P = v.add(p.P, v.mul(dir, k));
            Math.max(...poses.map(s => rat(s, P).r)) > 0.993 ? (hi = k) : (lo = k);
          }
          p.P = v.add(p.P, v.mul(dir, lo));
        }
      }
      if (!op.mains)
        for (let i = 0; i < 4; i++) {
          q = resoudre(p);
          for (const s of ["l", "r"]) {
            let h = versMonde(p["h" + s], q);
            const o = q.O["upperarm_" + s],
              d = v.sub(h.p, o),
              r = v.len(d) / LB;
            if (r > (i ? 0.95 : 0.87) && h.p[1] > 0.2) {
              h.p = v.add(o, v.mul(v.norm(d), LB * 0.985));
              p["h" + s] = versCadre(h, p["h" + s].in, q);
            }
          }
        }
      return p;
    };
    const ps = uns.map(p => {
        if (!vus.has(p)) vus.set(p, pose(p));
        return { ...vus.get(p) };
      }),
      qs = ps.map(resoudre);
    for (const s of ["l", "r"]) {
      const H = "h" + s,
        F = "f" + s,
        i0 = ps[0][H].in,
        memes = ps.every(p => p[H].in === i0);
      ps.forEach((p, i) => {
        if (op.arc) {
          const h = versCadre(versMonde(p[H], qs[i]), "chest", qs[i]);
          h.arc = v.sub(J["upperarm_" + s], J.spine_03);
          if (v.len(v.sub(h.p, h.arc)) > 0.8 * LB) h.e = [0, 0, -1];
          p[H] = h;
        } else if (!memes) p[H] = versMonde(p[H], qs[i]);
      });
      if (!ps.every(p => p[F].b && !p[F].a))
        ps.forEach((p, i) => {
          const f = { ...p[F], a: qs[i].O["foot_" + s] };
          delete f.b;
          p[F] = f;
        });
      // Jambe tendue et libre : elle garde sa longueur entre deux poses
      ps.forEach((p, i) => {
        const h = qs[i].O["thigh_" + s],
          a = p[F].a;
        if (!op.pieds && a && (a[1] > 0.2 || (p.P[1] < 0.2 && Math.abs(v.norm(p.u)[1]) < 0.35)) && v.len(v.sub(a, h)) > 0.93 * LJ)
          p[F] = { ...p[F], arc: h };
      });
      if (ps.some(p => p[F].t))
        ps.forEach(p => {
          if (!p[F].t) p[F] = { ...p[F], t: p[F].d, tn: p[F].n };
        });
    }
    ps.forEach(p => {
      p.cu = p.cu || p.u;
      p.cf = p.cf || p.f;
      p.hu = p.hu || p.cu;
      p.hf = p.hf || p.cf;
      for (const s of ["hl", "hr"]) if (p[s].c === undefined) p[s] = { ...p[s], c: 12 };
    });
    E.cles = E.cles.map((c, i) => ({ ...c, pose: ps[i] }));
    E.pret = 1;
    return E;
  }

  // Cadrage : tout le mouvement et son matériel tiennent dans l'image, quel que soit son format
  function cadrer(E, asp, y = E.cam.y, marge = 1.06) {
    preparer(E);
    if (!E.nuage) {
      const N = (E.nuage = []),
        T = E.cles.reduce((s, c) => s + c.va + (c.tient || 0), 0),
        n = 24;
      for (let i = 0; i < n; i++) {
        const { O, R } = resoudre(aLInstant(E, (i / n) * T));
        for (const [b, r] of [
          ["pelvis", 0.13],
          ["spine_03", 0.16],
          ["lowerarm_l", 0.05],
          ["lowerarm_r", 0.05],
          ["calf_l", 0.07],
          ["calf_r", 0.07],
        ])
          N.push([O[b], r]);
        N.push([v.add(O.head, app(R.head, [0, 0.1, 0.02])), 0.13]);
        for (const s of ["l", "r"]) {
          N.push([v.add(O["fing2_" + s], v.mul(v.sub(O["fing2_" + s], O["fing1_" + s]), 0.8)), 0.03]);
          N.push([v.add(O["ball_" + s], app(R["foot_" + s], [0, 0, 0.05])), 0.05]);
          N.push([O["foot_" + s], 0.06]);
        }
      }
      for (const o of E.obj || []) {
        if (o.t === "boite")
          for (const a of [-1, 1])
            for (const b of [-1, 1])
              for (const c of [-1, 1])
                N.push([[o.p[0] + (a * o.s[0]) / 2, Math.min(1.75, o.p[1] + (b * o.s[1]) / 2), o.p[2] + (c * o.s[2]) / 2], 0]);
        else if (o.t === "chaise")
          for (const h of [0, 0.92]) for (const a of [-0.2, 0.2]) for (const c of [-0.2, 0.2]) N.push([[o.p[0] + a, h, o.p[2] + c], 0]);
        else if (o.t === "cyl") N.push([o.a, 0.03], [o.b, 0.03]);
        else if (o.t === "corde") N.push([[0, 2.05, 0], 0]);
      }
      if ((E.obj || []).some(o => o.t === "hal" || o.t === "kb"))
        N.forEach((q, i) => {
          if (q[1] === 0.03) N[i] = [q[0], 0.1];
        });
    }
    const p = E.cam.p,
      cy = Math.cos(y),
      sy = Math.sin(y),
      cp = Math.cos(p),
      sp = Math.sin(p),
      fw = [sy * cp, sp, cy * cp],
      rt = [cy, 0, -sy],
      up = v.cross(fw, rt),
      t = Math.tan(0.24);
    // Boîte vue de la caméra, affinée avec la perspective
    let c = [0, 0.6, 0],
      d = 5;
    for (let k = 0; k < 6; k++) {
      let a = [9, 9],
        b = [-9, -9];
      const L = [];
      for (const [q, r] of E.nuage) {
        const e = v.sub(q, c),
          z = d - v.dot(e, fw),
          X = v.dot(e, rt),
          Y = v.dot(e, up);
        const w = d / z;
        L.push([X * w, Y * w, r * w]);
      }
      for (const [X, Y, r] of L) {
        a = [Math.min(a[0], X - r), Math.min(a[1], Y - r)];
        b = [Math.max(b[0], X + r), Math.max(b[1], Y + r)];
      }
      c = v.add(c, v.add(v.mul(rt, (a[0] + b[0]) / 2), v.mul(up, (a[1] + b[1]) / 2)));
      d = Math.max((b[1] - a[1]) / 2 / t, (b[0] - a[0]) / 2 / t / asp) * marge;
    }
    return { ...E.cam, y, c, d, w: 0 };
  }

  // Interpolation entre deux poses clés, champ par champ
  const melange = (a, b, k) => {
    if (typeof a === "number") return a + (b - a) * k;
    if (typeof a === "string") return a;
    if (Array.isArray(a)) return a.map((x, i) => x + (b[i] - x) * k);
    if (!a || !b) return a;
    const o = {};
    for (const c in a) o[c] = c in b ? melange(a[c], b[c], k) : a[c];
    // Membre tendu : la main ou la cheville tourne autour de l'épaule ou de la hanche, sans plier au passage
    if (a.arc && b.arc) {
      const c = a.a ? "a" : "p",
        x = v.sub(a[c], a.arc),
        y = v.sub(b[c], b.arc),
        l = v.len(x) + (v.len(y) - v.len(x)) * k,
        X = v.norm(x),
        Y = v.norm(y),
        g = Math.acos(Math.max(-1, Math.min(1, v.dot(X, Y))));
      if (g > (a.a ? 0.15 : 0.05) && g < 3.05)
        o[c] = v.add(o.arc, v.mul(v.add(v.mul(X, Math.sin((1 - k) * g)), v.mul(Y, Math.sin(k * g))), l / Math.sin(g)));
    }
    return o;
  };
  const aLInstant = (E, t) => {
    preparer(E);
    const T = E.cles.reduce((s, c) => s + c.va + (c.tient || 0), 0);
    let x = t % T;
    for (let i = 0; i < E.cles.length; i++) {
      const c = E.cles[i],
        n = E.cles[(i + 1) % E.cles.length];
      if (x < (c.tient || 0)) return c.pose;
      x -= c.tient || 0;
      if (x < c.va) {
        const k = x / c.va,
          q = c.lin ? k : k * k * (3 - 2 * k) + (c.pas ? k * (1 - k) * (1 - k) : 0) - (n.pas ? k * k * (1 - k) : 0); // « pas » : pose de passage, sans arrêt
        return melange(c.pose, n.pose, q);
      }
      x -= c.va;
    }
    return E.cles[0].pose;
  };

  const VS = `#version 300 es
  precision highp float; precision highp int;
  in vec3 pos, nor; in uvec4 bi; in vec4 bw; in float chaud;
  uniform vec4 os[${C.B.length * 3}]; uniform mat4 vp; uniform int mode;
  out vec3 n, w, r; out float c; flat out int part;
  void main(){
    r = pos * ${(32767 / 32000).toFixed(6)}; part = gl_VertexID >= ${C.deb} ? 2 : (gl_VertexID >= ${C.n0} ? 1 : 0); c = chaud;
    vec3 P = vec3(0.), N = vec3(0.);
    for (int i = 0; i < 4; i++) { int b = int(bi[i]) * 3; mat3x4 m = mat3x4(os[b], os[b + 1], os[b + 2]); P += bw[i] * (vec4(r, 1.) * m); N += bw[i] * (vec4(nor, 0.) * m); }
    n = N; w = P; gl_Position = mode == 1 ? vec4(P.x / 1.6, P.z / 1.6, 0., 1.) : vp * vec4(P, 1.);
  }`;
  // Néon : corps sombre, contours lumineux du rose (pieds) au bleu (tête), muscles au travail en orange
  const FS = `#version 300 es
  precision highp float; precision highp int;
  in vec3 n, w, r; in float c; flat in int part; uniform int mode; uniform vec3 oeil, peau, bas, haut, vif, sem; out vec4 o;
  float bd(float x){ float e = max(fwidth(x), .0006); return smoothstep(-e, e, x); }
  void main(){
    if (mode == 1) { o = vec4(exp(-max(w.y, 0.) * 7.)); return; }
    vec3 N = normalize(n), V = normalize(oeil - w), L = normalize(vec3(.45, .9, .55)), H = normalize(L + V);
    float h = smoothstep(.12, .8, c), d = max(dot(N, L) * .5 + .5, 0.), fr = 1. - max(dot(N, V), 0.); d *= d;
    vec3 t = mix(mix(bas, haut, smoothstep(-.7, .75, r.y)), vif, h);
    float lg = bd(.0011 - abs(fract(r.y * 17.) - .5) / 17.) * (part == 0 ? 1. : 0.);
    vec3 col = peau * (.5 + .8 * d) + t * (pow(fr, 2.1) * 1.5 + .10 * lg * (1. - fr)) + vif * h * (.55 + .5 * fr);
    col += vec3(pow(fr, 6.) * .35 + pow(max(dot(N, H), 0.), 60.) * .25);
    if (part == 2) col += sem * bd(-.800 - r.y) * .8;
    o = vec4(pow(clamp(col, 0., 1.), vec3(1. / 2.2)), 1.);
  }`;
  const VSS = `#version 300 es
  in vec2 p; uniform mat4 vp; uniform vec4 zone; out vec2 q; void main(){ q=p*1.6; gl_Position=vp*vec4(q.x,0.,q.y,1.); }`;
  const FSS = `#version 300 es
  precision highp float; precision highp int; in vec2 q; uniform sampler2D om; uniform vec4 zone; uniform vec3 tapis; uniform float force; uniform vec3 bord; out vec4 o;
  void main(){ float a=0.,t=0.; for(int i=0;i<24;i++){ float k=float(i)+.5; float r=sqrt(k/24.)*.05, g=k*2.39996; a+=texture(om,(q+r*vec2(cos(g),sin(g)))/3.2+.5).r; t+=1.; } a/=t;
    vec2 d=abs(q-zone.xy)-zone.zw+.05; float s=length(max(d,0.))-.05; float m=1.-smoothstep(-.003,.003,s);
    float om2=a*force; float li=exp(-abs(s)*140.)*.8+exp(-abs(s)*22.)*.22; vec3 c=tapis*m+bord*li*(1.-.6*clamp(a*force,0.,1.)); float al=max(m,0.); c=c*(1.-om2); al=al+om2*(1.-al); o=vec4(c,al); }`;

  // Matériel : boîtes et tubes, décrits en triangles à chaque image
  const VSO = `#version 300 es
  in vec3 p; in vec3 nn; in vec3 col; uniform mat4 vp; out vec3 n, w, k; void main(){ n=nn; w=p; k=col; gl_Position=vp*vec4(p,1.); }`;
  const FSO = `#version 300 es
  precision highp float; precision highp int; in vec3 n, w, k; uniform vec3 oeil; out vec4 o;
  void main(){ vec3 N=normalize(n), V=normalize(oeil-w); float d=max(dot(N,normalize(vec3(.45,.9,.55)))*.5+.5,0.), f=pow(1.-max(dot(N,V),0.),2.2);
    vec3 c=k.r>k.b?k*(.42+.5*d*d+.7*f):k*(.55+.75*d*d+.6*f); o=vec4(pow(clamp(c,0.,1.),vec3(1./2.2)),1.); }`;
  function formes(objs, q, P, t, th) {
    const T = [],
      c1 = th.obj,
      c2 = th.obj2;
    const tri = (a, b, c, na, nb, nc, k) => T.push(...a, ...na, ...k, ...b, ...nb, ...k, ...c, ...nc, ...k);
    const boite = (c, X, Y, Z, k) => {
      for (const [A, B, D] of [
        [X, Y, Z],
        [Y, Z, X],
        [Z, X, Y],
      ])
        for (const s of [1, -1]) {
          const n = v.mul(v.norm(D), s),
            o = v.add(c, v.mul(D, s)),
            p = (i, j) => v.add(o, v.add(v.mul(A, i), v.mul(B, j)));
          tri(p(-1, -1), p(1, -1), p(1, 1), n, n, n, k);
          tri(p(-1, -1), p(1, 1), p(-1, 1), n, n, n, k);
        }
      for (const [A, B, D] of [
        [X, Y, Z],
        [Y, Z, X],
        [Z, X, Y],
      ])
        for (const i of [1, -1])
          for (const j of [1, -1]) {
            const o = v.add(c, v.add(v.mul(A, i), v.mul(B, j)));
            tube([v.sub(o, D), v.add(o, D)], 0.0045, th.arete, 0);
          }
    };
    const tube = (pts, r, k, bouts = 1) => {
      const N = 10,
        an = [];
      for (let i = 0; i < pts.length; i++) {
        const d = v.norm(v.sub(pts[Math.min(i + 1, pts.length - 1)], pts[Math.max(i - 1, 0)])),
          a = v.norm(v.cross(d, Math.abs(d[1]) < 0.9 ? [0, 1, 0] : [1, 0, 0])),
          b = v.cross(d, a),
          R = Array.isArray(r) ? r[i] : r;
        an.push(
          Array.from({ length: N }, (_, j) => {
            const g = (j / N) * 6.2832,
              n = v.add(v.mul(a, Math.cos(g)), v.mul(b, Math.sin(g)));
            return [v.add(pts[i], v.mul(n, R)), n];
          }),
        );
      }
      for (let i = 0; i + 1 < an.length; i++)
        for (let j = 0; j < N; j++) {
          const a = an[i][j],
            b = an[i][(j + 1) % N],
            c = an[i + 1][(j + 1) % N],
            d = an[i + 1][j];
          tri(a[0], b[0], c[0], a[1], b[1], c[1], k);
          tri(a[0], c[0], d[0], a[1], c[1], d[1], k);
        }
      if (bouts)
        for (const [i, s] of [
          [0, -1],
          [an.length - 1, 1],
        ]) {
          const n = v.mul(v.norm(v.sub(pts[Math.max(1, i)], pts[Math.max(1, i) - 1])), s);
          for (let j = 0; j < N; j++) tri(pts[i], an[i][j][0], an[i][(j + 1) % N][0], n, n, n, k);
        }
    };
    const boule = (c, R, k) => {
      const n = 9,
        pts = [],
        rs = [];
      for (let i = 0; i <= n; i++) {
        const a = (i / n) * Math.PI;
        pts.push(v.add(c, [0, -Math.cos(a) * R, 0]));
        rs.push(Math.max(0.0005, Math.sin(a) * R));
      }
      const st = T.length;
      tube(pts, rs, k, 0);
      for (let i = st; i < T.length; i += 9) {
        const m = v.norm(v.sub([T[i], T[i + 1], T[i + 2]], c));
        T[i + 3] = m[0];
        T[i + 4] = m[1];
        T[i + 5] = m[2];
      }
    };
    const main = s => {
        const h = "hand_" + s,
          f = "fing1_" + s;
        return v.mix(q.O[h], q.O[f], 0.95);
      },
      axeM = s => v.norm(app(q.R["hand_" + s], v.sub(ex["idx_" + s], ex["pky_" + s]))),
      dirM = s => v.norm(app(q.R["hand_" + s], v.sub(J["fing1_" + s], J["hand_" + s]))),
      palm = s => {
        let n = v.cross(v.sub(ex["idx_" + s], J["hand_" + s]), v.sub(ex["pky_" + s], J["hand_" + s]));
        if (n[1] > 0) n = v.mul(n, -1);
        return v.norm(app(q.R["hand_" + s], n));
      };
    const prise = s => v.add(main(s), v.mul(palm(s), 0.03));
    for (const o of objs || []) {
      if (o.t === "boite") boite(o.p, [o.s[0] / 2, 0, 0], [0, o.s[1] / 2, 0], [0, 0, o.s[2] / 2], c1);
      else if (o.t === "cyl") tube([o.a, o.b], o.r, c1);
      else if (o.t === "chaise") {
        const c = Math.cos(o.r || 0),
          s = Math.sin(o.r || 0),
          W = (x, y, z) => [o.p[0] + x * c + z * s, y, o.p[2] - x * s + z * c],
          X = [0.21 * c, 0, -0.21 * s],
          Z = [0.21 * s, 0, 0.21 * c];
        boite(W(0, 0.45, 0), X, [0, 0.022, 0], Z, c1);
        for (const x of [-0.18, 0.18]) for (const z of [-0.18, 0.18]) tube([W(x, 0, z), W(x, z < 0 ? 0.92 : 0.45, z)], 0.015, c1);
        boite(W(0, 0.8, -0.18), v.mul(X, 0.86), [0, 0.09, 0], v.mul(Z, 0.05), c1);
      } else if (o.t === "hal") {
        const s = o.m[1] || o.m,
          dbl = o.m === "2",
          c = dbl ? v.mix(prise("l"), prise("r"), 0.5) : prise(s),
          a = dbl ? v.norm(v.add(axeM("l"), axeM("r"))) : axeM(s),
          p = x => v.add(c, v.mul(a, x));
        tube([p(-0.1), p(0.1)], 0.013, c1);
        for (const e of [-1, 1]) {
          tube([p(e * 0.06), p(e * 0.115)], 0.05, c2);
        }
      } else if (o.t === "kb") {
        const dbl = o.m === "2",
          s = dbl ? "l" : o.m[1],
          c = dbl ? v.mix(prise("l"), prise("r"), 0.5) : prise(s);
        let d = o.haut
          ? [0, -1, 0]
          : o.rack
            ? v.norm(v.sub(v.mul(palm(s), -1), v.mul(dirM(s), 0.5)))
            : v.norm(v.mix(dbl ? v.norm(v.add(dirM("l"), dirM("r"))) : dirM(s), [0, -1, 0], 0.15));
        const g = v.norm(dbl ? v.sub(prise("l"), prise("r")) : axeM(s)),
          z = (x, y) => v.add(c, v.add(v.mul(g, x), v.mul(d, y)));
        tube([z(-0.045, 0.09), z(-0.06, 0.03), z(-0.045, 0), z(0.045, 0), z(0.06, 0.03), z(0.045, 0.09)], 0.012, c1);
        boule(z(0, 0.15), 0.085, c2);
      } else if (o.t === "bande") {
        const R = n =>
          Array.isArray(n)
            ? n
            : n[0] === "h"
              ? prise(n[1])
              : n[0] === "f"
                ? v.add(q.O["ball_" + n[1]], app(q.R["foot_" + n[1]], [0, -0.012, -0.05]))
                : null;
        if (o.boucle) {
          const a = v.mix(q.O.calf_l, q.O.thigh_l, 0.22),
            b = v.mix(q.O.calf_r, q.O.thigh_r, 0.22),
            n = v.norm(v.sub(a, b)),
            z = v.norm(v.cross(n, [0, 1, 0])),
            e = 0.075,
            pts = [];
          for (let i = 0; i <= 24; i++) {
            const g = (i / 24) * 6.2832,
              k = Math.cos(g);
            pts.push(v.add(v.add(k > 0 ? a : b, v.mul(n, e * k)), v.mul(z, e * Math.sin(g))));
          }
          tube(pts, 0.011, c2, 0);
        } else tube(o.pts.map(R), 0.009, c2);
      } else if (o.t === "corde") {
        const a = prise("l"),
          b = prise("r"),
          g = t * 4 * Math.PI,
          pts = [];
        for (let i = 0; i <= 30; i++) {
          const u = i / 30,
            h = Math.pow(Math.sin(u * Math.PI), 0.62),
            m = v.mix(a, b, u),
            x = (u < 0.5 ? 1 : -1) * 0.12 * Math.sin(u * 2 * Math.PI) * (u < 0.5 ? 1 : -1);
          pts.push([m[0] + x, m[1] - Math.cos(g) * h * (Math.cos(g) > 0 ? a[1] - 0.012 : 0.98), m[2] + Math.sin(g) * h * 0.85]);
        }
        tube(pts, 0.007, c2);
      }
    }
    return new Float32Array(T);
  }

  function creer(cv, opt = {}) {
    const gl = cv.getContext("webgl2", {
      antialias: true,
      alpha: true,
      premultipliedAlpha: true,
      preserveDrawingBuffer: !!opt.garde,
      powerPreference: "low-power",
    });
    if (!gl) return null;
    const prog = (a, b) => {
      const p = gl.createProgram();
      [
        [gl.VERTEX_SHADER, a],
        [gl.FRAGMENT_SHADER, b],
      ].forEach(([t, s]) => {
        const h = gl.createShader(t);
        gl.shaderSource(h, s);
        gl.compileShader(h);
        gl.attachShader(p, h);
      });
      gl.linkProgram(p);
      if (!gl.getProgramParameter(p, gl.LINK_STATUS)) throw new Error("personnage 3D : " + gl.getProgramInfoLog(p));
      const u = {};
      for (let i = 0; i < gl.getProgramParameter(p, gl.ACTIVE_UNIFORMS); i++) {
        const n = gl.getActiveUniform(p, i).name;
        u[n.replace("[0]", "")] = gl.getUniformLocation(p, n);
      }
      return { p, u, a: n => gl.getAttribLocation(p, n) };
    };
    const A = prog(VS, FS),
      S = prog(VSS, FSS),
      Ob = prog(VSO, FSO);
    const buf = (d, t = gl.ARRAY_BUFFER) => {
      const b = gl.createBuffer();
      gl.bindBuffer(t, b);
      gl.bufferData(t, d, gl.STATIC_DRAW);
      return b;
    };
    const va = gl.createVertexArray();
    gl.bindVertexArray(va);
    const at = (n, d, k, ty, nz, ent) => {
      buf(d);
      const l = A.a(n);
      gl.enableVertexAttribArray(l);
      ent ? gl.vertexAttribIPointer(l, k, ty, 0, 0) : gl.vertexAttribPointer(l, k, ty, nz, 0, 0);
    };
    at("pos", G.pos, 3, gl.SHORT, true);
    at("nor", G.nor, 3, gl.BYTE, true);
    at("bi", G.bi, 4, gl.UNSIGNED_BYTE, false, true);
    at("bw", G.bw, 4, gl.UNSIGNED_BYTE, true);
    const bc = buf(new Float32Array(C.n));
    gl.enableVertexAttribArray(A.a("chaud"));
    gl.vertexAttribPointer(A.a("chaud"), 1, gl.FLOAT, false, 0, 0);
    buf(G.tri, gl.ELEMENT_ARRAY_BUFFER);
    const vs = gl.createVertexArray();
    gl.bindVertexArray(vs);
    buf(new Float32Array([-1, -1, 1, -1, -1, 1, 1, 1]));
    gl.enableVertexAttribArray(S.a("p"));
    gl.vertexAttribPointer(S.a("p"), 2, gl.FLOAT, false, 0, 0);
    const tx = gl.createTexture();
    gl.bindTexture(gl.TEXTURE_2D, tx);
    gl.texImage2D(gl.TEXTURE_2D, 0, gl.RGBA, 384, 384, 0, gl.RGBA, gl.UNSIGNED_BYTE, null);
    for (const [k, x] of [
      [gl.TEXTURE_MIN_FILTER, gl.LINEAR],
      [gl.TEXTURE_MAG_FILTER, gl.LINEAR],
      [gl.TEXTURE_WRAP_S, gl.CLAMP_TO_EDGE],
      [gl.TEXTURE_WRAP_T, gl.CLAMP_TO_EDGE],
    ])
      gl.texParameteri(gl.TEXTURE_2D, k, x);
    const fb = gl.createFramebuffer();
    gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
    gl.framebufferTexture2D(gl.FRAMEBUFFER, gl.COLOR_ATTACHMENT0, gl.TEXTURE_2D, tx, 0);
    const vo = gl.createVertexArray();
    gl.bindVertexArray(vo);
    const bo = gl.createBuffer();
    gl.bindBuffer(gl.ARRAY_BUFFER, bo);
    ["p", "nn", "col"].forEach((n, i) => {
      gl.enableVertexAttribArray(Ob.a(n));
      gl.vertexAttribPointer(Ob.a(n), 3, gl.FLOAT, false, 36, i * 12);
    });
    const os = new Float32Array(C.B.length * 12);
    return {
      muscles(m) {
        const h = new Float32Array(C.n),
          k = C.mn.length;
        C.mn.forEach((n, j) => {
          const x = m[n];
          if (x) for (let i = 0; i < C.n; i++) h[i] = Math.max(h[i], (G.mk[i * k + j] / 255) * x);
        });
        gl.bindBuffer(gl.ARRAY_BUFFER, bc);
        gl.bufferData(gl.ARRAY_BUFFER, h, gl.STATIC_DRAW);
      },
      dessiner(p, cam, th, objs, t = 0) {
        const q = resoudre(p);
        this.dernier = q;
        C.B.forEach((b, i) => {
          const R = q.R[b],
            t = v.sub(q.O[b], app(R, J[b]));
          for (let r = 0; r < 3; r++) {
            os[i * 12 + r * 4] = R[0][r];
            os[i * 12 + r * 4 + 1] = R[1][r];
            os[i * 12 + r * 4 + 2] = R[2][r];
            os[i * 12 + r * 4 + 3] = t[r];
          }
        });
        gl.bindVertexArray(va);
        gl.useProgram(A.p);
        gl.uniform4fv(A.u.os, os);
        gl.bindTexture(gl.TEXTURE_2D, null);
        gl.bindFramebuffer(gl.FRAMEBUFFER, fb);
        gl.viewport(0, 0, 384, 384);
        gl.clearColor(0, 0, 0, 0);
        gl.clear(gl.COLOR_BUFFER_BIT);
        gl.disable(gl.DEPTH_TEST);
        gl.enable(gl.BLEND);
        gl.blendEquation(gl.MAX);
        gl.blendFunc(gl.ONE, gl.ONE);
        gl.uniform1i(A.u.mode, 1);
        gl.drawElements(gl.TRIANGLES, C.nt * 3, gl.UNSIGNED_SHORT, 0);
        gl.bindFramebuffer(gl.FRAMEBUFFER, null);
        gl.blendEquation(gl.FUNC_ADD);
        gl.viewport(0, 0, cv.width, cv.height);
        gl.clear(gl.COLOR_BUFFER_BIT | gl.DEPTH_BUFFER_BIT);
        const cy = Math.cos(cam.y),
          sy = Math.sin(cam.y),
          cp = Math.cos(cam.p),
          sp = Math.sin(cam.p),
          asp = cv.width / cv.height;
        const fo = 1 / Math.tan(0.24),
          D = cam.d * Math.max(1, cam.w / asp),
          fw = [sy * cp, sp, cy * cp],
          oe = v.add(cam.c, v.mul(fw, D)),
          rt = [cy, 0, -sy],
          up = v.cross(fw, rt);
        const V = [
          rt[0],
          up[0],
          fw[0],
          0,
          rt[1],
          up[1],
          fw[1],
          0,
          rt[2],
          up[2],
          fw[2],
          0,
          -v.dot(rt, oe),
          -v.dot(up, oe),
          -v.dot(fw, oe),
          1,
        ];
        const n = 0.5,
          f = 30,
          Pj = [fo / asp, 0, 0, 0, 0, fo, 0, 0, 0, 0, (f + n) / (n - f), -1, 0, 0, (2 * f * n) / (n - f), 0],
          VP = new Float32Array(16);
        for (let i = 0; i < 4; i++) for (let j = 0; j < 4; j++) for (let k = 0; k < 4; k++) VP[i * 4 + j] += Pj[k * 4 + j] * V[i * 4 + k];
        gl.enable(gl.BLEND);
        gl.blendFunc(gl.ONE, gl.ONE_MINUS_SRC_ALPHA);
        gl.useProgram(S.p);
        gl.bindTexture(gl.TEXTURE_2D, tx);
        gl.bindVertexArray(vs);
        gl.uniformMatrix4fv(S.u.vp, false, VP);
        gl.uniform4fv(S.u.zone, cam.tapis || [0, 0, 0.34, 0.95]);
        gl.uniform3fv(S.u.tapis, th.tapis);
        gl.uniform1f(S.u.force, th.ombre);
        gl.uniform3fv(S.u.bord, th.bord);
        gl.drawArrays(gl.TRIANGLE_STRIP, 0, 4);
        gl.disable(gl.BLEND);
        gl.enable(gl.DEPTH_TEST);
        gl.useProgram(A.p);
        gl.bindVertexArray(va);
        gl.uniform1i(A.u.mode, 0);
        gl.uniformMatrix4fv(A.u.vp, false, VP);
        gl.uniform3fv(A.u.oeil, oe);
        for (const k of ["peau", "bas", "haut", "vif", "sem"]) gl.uniform3fv(A.u[k], th[k]);
        gl.drawElements(gl.TRIANGLES, C.nt * 3, gl.UNSIGNED_SHORT, 0);
        if (objs && objs.length) {
          const d = formes(
            objs.filter(o => !o.mur || v.dot(v.sub(oe, o.p), o.mur) > 0),
            q,
            p,
            t,
            th,
          );
          gl.useProgram(Ob.p);
          gl.bindVertexArray(vo);
          gl.bindBuffer(gl.ARRAY_BUFFER, bo);
          gl.bufferData(gl.ARRAY_BUFFER, d, gl.DYNAMIC_DRAW);
          gl.uniformMatrix4fv(Ob.u.vp, false, VP);
          gl.uniform3fv(Ob.u.oeil, oe);
          gl.drawArrays(gl.TRIANGLES, 0, d.length / 9);
        }
      },
    };
  }
  return { creer, aLInstant, preparer, cadrer, resoudre, sol };
};
