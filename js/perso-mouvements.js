// Mouvements du personnage 3D : pour chaque exercice, ses poses clés, l'angle de vue, les muscles au travail et le matériel.
// Unités en mètres : sol à y = 0, le personnage regarde vers +z, sa gauche est vers +x. Chargé après la page par js/perso.js.
const PERSO_MOUV = (() => {
  const mx = p => [-p[0], p[1], p[2]];
  const miroirX = o => {
    const r = {};
    for (const k in o) r[k] = Array.isArray(o[k]) ? mx(o[k]) : o[k];
    return r;
  };
  const deux = (o, h, f) => ({ ...o, hl: h, hr: miroirX(h), fl: f, fr: miroirX(f) });
  const inverse = p => {
    const r = {};
    for (const k in p) {
      const v = p[k];
      const n = { hl: "hr", hr: "hl", fl: "fr", fr: "fl" }[k] || k;
      r[n] = Array.isArray(v) ? mx(v) : miroirX(v);
    }
    return r;
  };
  const S0 = 0.008;
  const POSES = (() => {
    // Squat
    const pSq = { b: [0.2, S0, 0.1], d: [0.35, 0, 1], n: [0, 1, 0], k: [0.35, 0, 1] };
    const sqH = deux(
      { P: [0, 0.905, 0], u: [0, 1, 0], f: [0, 0, 1] },
      { p: [0.17, 1.3, 0.5], e: [0.6, -1, 0], d: [0, 0, 1], n: [0, -1, 0] },
      pSq,
    );
    const sqB = deux(
      {
        P: [0, 0.45, -0.24],
        u: [0, 0.84, 0.54],
        f: [0, -0.54, 0.84],
        cu: [0, 0.87, 0.5],
        cf: [0, -0.5, 0.87],
        hu: [0, 0.97, 0.22],
        hf: [0, -0.22, 0.97],
      },
      { p: [0.16, 0.93, 0.54], e: [0.6, -1, 0], d: [0, 0, 1], n: [0, -1, 0] },
      { ...pSq, k: [0.42, 0.1, 1] },
    );
    // Pompes
    const pPo = { b: [0.07, 0.022, -0.87], d: [0, -1, -0.06], n: [0, -0.06, 1], t: [0, 0, 1], tn: [0, 1, 0], k: [0, -1, 0] };
    const mPo = { p: [0.25, 0.066, 0.42], d: [0.05, -0.12, 1], n: [0, -1, -0.12], c: 9 };
    const poH = deux(
      { P: [0, 0.43, 0], u: [0, 0.37, 0.93], f: [0, -0.93, 0.37], hu: [0, 0.38, 0.92], hf: [0, -0.92, 0.38] },
      { ...mPo, e: [0.5, 0.2, -1] },
      pPo,
    );
    const poB = deux(
      { P: [0, 0.2, 0.03], u: [0, 0.045, 1], f: [0, -1, 0.045], hu: [0, 0.16, 1], hf: [0, -1, 0.16] },
      { ...mPo, e: [0.85, 0.5, -0.8] },
      pPo,
    );
    // Fente latérale
    const mFl = { in: "chest", p: [0.045, 0.1, 0.27], e: [0.7, -1, 0], d: [-0.35, 0.95, 0.1], n: [-1, -0.2, 0], c: 14 };
    const pFl = { b: [0.47, S0, 0.1], d: [0.12, 0, 1], n: [0, 1, 0], k: [0.15, 0, 1] };
    const flM = deux({ P: [0, 0.83, 0], u: [0, 1, 0], f: [0, 0, 1] }, mFl, pFl);
    const flG = {
      ...deux(
        {
          P: [0.27, 0.46, -0.2],
          u: [0.03, 0.83, 0.56],
          f: [0, -0.56, 0.83],
          cu: [0.03, 0.88, 0.48],
          cf: [0.02, -0.48, 0.88],
          hu: [0, 0.98, 0.2],
          hf: [0, -0.2, 0.98],
        },
        mFl,
        pFl,
      ),
    };
    // Coquillage : allongé sur le côté droit, tête vers -x
    const cq = {
      P: [0.1, 0.185, 0],
      u: [-1, 0.03, 0],
      f: [0, 0, 1],
      cu: [-1, 0.1, 0.05],
      cf: [0.05, 0, 1],
      hu: [-1, -0.3, 0.05],
      hf: [0.05, 0, 1],
      hr: { p: [-0.86, 0.05, 0.06], e: [0, 0, -1], d: [-1, 0, 0], n: [0, 1, 0] },
      hl: { p: [-0.26, 0.055, 0.33], e: [0.6, 0.8, 0.1], d: [-1, 0, 0.12], n: [0, -1, 0] },
      fr: { a: [0.64, 0.055, 0.02], d: [0.75, 0, 0.66], n: [-0.66, 0.05, 0.75], k: [0, 0, 1] },
      fl: { a: [0.64, 0.14, 0.02], d: [0.75, 0, 0.66], n: [-0.66, 0, 0.75], k: [0, 0.06, 1] },
    };
    const cqO = { ...cq, fl: { a: [0.64, 0.145, 0.03], d: [0.72, 0.42, 0.45], n: [-0.6, 0.35, 0.72], k: [0, 1, 0.42] } };
    // Crunch croisé : sur le dos, tête vers -x ; la droite du personnage est côté caméra
    const mz = p => [p[0], p[1], -p[2]];
    const mains = { in: "head", p: [0.115, 0.02, -0.03], e: [1, -0.15, 0.25], d: [-0.35, 0.75, -0.55], n: [-1, -0.1, 0.35], c: 6 };
    const crD = {
      P: [0.1, 0.105, 0],
      u: [-1, -0.1, 0],
      f: [-0.1, 1, 0],
      cu: [-0.86, 0.48, 0.1],
      cf: [0.42, 0.68, 0.6],
      hu: [-0.76, 0.62, 0.12],
      hf: [0.62, 0.62, 0.48],
      hl: mains,
      hr: miroirX(mains),
      fr: { a: [0.33, 0.47, 0.08], d: [0.45, 0.89, 0], n: [-0.89, 0.45, 0], k: [-0.75, 1, -0.12] },
      fl: { a: [0.92, 0.26, -0.09], d: [0.85, 0.5, 0], n: [-0.5, 0.85, 0], k: [0, 1, 0] },
    };
    const autre = p => {
      const r = {};
      const g = o => {
        if (o.in) return miroirX(o);
        const q = {};
        for (const k in o) q[k] = Array.isArray(o[k]) ? mz(o[k]) : o[k];
        return q;
      };
      for (const k in p) {
        const n = { hl: "hr", hr: "hl", fl: "fr", fr: "fl" }[k] || k;
        r[n] = Array.isArray(p[k]) ? mz(p[k]) : g(p[k]);
      }
      return r;
    };
    // Rotation assise
    const a50 = 0.9;
    const tw = s =>
      deux(
        {
          P: [0, 0.115, -0.32],
          u: [0, 1, -0.02],
          f: [0, 0.02, 1],
          cu: [0, 1, 0.03],
          cf: [Math.sin(a50) * s, 0, Math.cos(a50)],
          hu: [0, 1, 0],
          hf: [Math.sin(a50 * 1.15) * s, 0, Math.cos(a50 * 1.15)],
        },
        { in: "chest", p: [0.69, 0.235, 0.09], e: [0, -0.5, -1], d: [1, 0, 0.1], n: [0, -1, 0] },
        { a: [0.1, 0.06, 0.52], d: [0, 1, 0.12], n: [0, 0.12, -1], k: [0, 1, 0] },
      );
    return {
      squat: {
        muscles: { quad: 1, fess: 1, isch: 0.35 },
        cles: [
          { pose: sqH, va: 1.3, tient: 0.25 },
          { pose: sqB, va: 1.0, tient: 0.25 },
        ],
        cam: { y: 0.85, p: 0.14, d: 4.4, w: 0.8, c: [0, 0.76, 0.05], tapis: [0, 0, 0.42, 0.62] },
      },
      pompes: {
        muscles: { pec: 1, tri: 0.9, delt: 0.6 },
        cles: [
          { pose: poH, va: 1.2, tient: 0.2 },
          { pose: poB, va: 0.95, tient: 0.15 },
        ],
        cam: { y: 1.05, p: 0.2, d: 3.9, w: 1.35, c: [0, 0.27, -0.05], tapis: [0, -0.02, 0.42, 1.05] },
      },
      fentesLat: {
        muscles: { quad: 1, fess: 1, add: 0.8 },
        cles: [
          { pose: flM, va: 1.1, tient: 0.1 },
          { pose: flG, va: 1.0, tient: 0.3 },
          { pose: flM, va: 1.1, tient: 0.1 },
          { pose: inverse(flG), va: 1.0, tient: 0.3 },
        ],
        cam: { y: 0.32, p: 0.12, d: 4.4, w: 1, c: [0, 0.72, 0], tapis: [0, 0, 0.8, 0.42] },
      },
      coquillage: {
        muscles: { moyf: 1, fess: 0.8 },
        cles: [
          { pose: cq, va: 1.1, tient: 0.2 },
          { pose: cqO, va: 1.2, tient: 0.4 },
        ],
        cam: { y: 0.3, p: 0.62, d: 3.5, w: 1.45, c: [-0.05, 0.18, 0.05], tapis: [0, 0.08, 1.08, 0.42] },
      },
      crissCross: {
        muscles: { obl: 1, abdo: 0.9 },
        cles: [
          { pose: crD, va: 0.95, tient: 0.3 },
          { pose: autre(crD), va: 0.95, tient: 0.3 },
        ],
        cam: { y: 0.42, p: 0.24, d: 3.7, w: 1.45, c: [0.12, 0.26, 0], tapis: [0.12, 0, 1.08, 0.42] },
      },
      spineTwist: {
        muscles: { obl: 1, lomb: 0.7, dos: 0.4 },
        cles: [
          { pose: tw(0), va: 1.1, tient: 0.1 },
          { pose: tw(1), va: 1.1, tient: 0.3 },
          { pose: tw(0), va: 1.1, tient: 0.1 },
          { pose: tw(-1), va: 1.1, tient: 0.3 },
        ],
        cam: { y: 0.75, p: 0.3, d: 3.7, w: 1.2, c: [0, 0.34, 0], tapis: [0, 0.05, 0.42, 0.95] },
      },
    };
  })();

  const rad = a => (a * Math.PI) / 180,
    C = a => Math.cos(rad(a)),
    S = a => Math.sin(rad(a));
  const mz = p => [p[0], p[1], -p[2]];
  const surZ = o => {
    if (o.in) return miroirX(o);
    const r = {};
    for (const k in o) r[k] = Array.isArray(o[k]) ? mz(o[k]) : o[k];
    return r;
  };
  const ech = { hl: "hr", hr: "hl", fl: "fr", fr: "fl" };
  const invZ = p => {
    const r = {};
    for (const k in p) r[ech[k] || k] = Array.isArray(p[k]) ? mz(p[k]) : surZ(p[k]);
    return r;
  };
  // m(pose, {hl:{p:..}}) : copie modifiée
  const m = (p, o) => {
    const r = { ...p };
    for (const k in o) {
      r[k] = ech[k] ? { ...p[k], ...o[k] } : o[k];
      if (o[k].b && !o[k].a) delete r[k].a;
      else if (o[k].a && !o[k].b) delete r[k].b;
    }
    return r;
  };
  const monte = (p, h) => {
    const r = m(p, { P: [p.P[0], p.P[1] + h, p.P[2]] });
    for (const k in ech) {
      const q = { ...p[k] };
      for (const c of ["p", "a", "b"]) if (q[c] && !q.in) q[c] = [q[c][0], q[c][1] + h, q[c][2]];
      r[k] = q;
    }
    return r;
  };
  // Buste : penche en degrés vers l'avant (bas du dos, haut du dos, tête)
  const pen = (a, b = a, t = b) => ({
    u: [0, C(a), S(a)],
    f: [0, -S(a), C(a)],
    cu: [0, C(b), S(b)],
    cf: [0, -S(b), C(b)],
    hu: [0, C(t), S(t)],
    hf: [0, -S(t), C(t)],
  });
  const K = (...a) => a.map(([pose, va, tient]) => ({ pose, va, tient: tient || 0 }));
  // Pose de passage : le mouvement la traverse sans s'arrêter
  const pas = (pose, va) => ({ pose, va, tient: 0, pas: 1 });
  const ar = (a, b, va = 1, ta = 0.15, tb = 0.25, vb = va) => K([a, va, ta], [b, vb, tb]);
  const tour = (n, T, fn) => Array.from({ length: n }, (_, i) => ({ pose: fn((i / n) * 2 * Math.PI), va: T / n, tient: 0, lin: 1 }));
  const CAM = {
    debout: { y: 0.8, p: 0.13, d: 4.9, w: 0.75, c: [0, 0.86, 0.05], tapis: [0, 0, 0.42, 0.62] },
    face: { y: 0.3, p: 0.1, d: 4.9, w: 0.8, c: [0, 0.88, 0], tapis: [0, 0, 0.7, 0.42] },
    long: { y: 1.05, p: 0.18, d: 4.7, w: 1, c: [0, 0.72, 0], tapis: [0, 0, 0.42, 1] },
    ventre: { y: 1.0, p: 0.24, d: 3.9, w: 1.4, c: [0, 0.24, 0], tapis: [0, 0, 0.42, 1.08] },
    quatre: { y: 1.05, p: 0.2, d: 3.6, w: 1.2, c: [0, 0.36, 0.05], tapis: [0, 0, 0.42, 0.95] },
    dos: { y: 0.36, p: 0.26, d: 3.8, w: 1.4, c: [0.15, 0.24, 0], tapis: [0.15, 0, 1.08, 0.42] },
    assis: { y: 0.85, p: 0.24, d: 3.8, w: 1.15, c: [0, 0.38, 0.05], tapis: [0, 0.05, 0.42, 0.95] },
    cote: { y: 0.3, p: 0.4, d: 3.6, w: 1.45, c: [0.05, 0.22, 0.05], tapis: [0.05, 0.05, 1.12, 0.42] },
  };
  const cam = (n, o) => ({ ...CAM[n], ...o });

  // ---- Debout
  const pied = (x = 0.12, z = 0.1, ou = 0.12) => ({ b: [x, 0.008, z], d: [ou, 0, 1], n: [0, 1, 0], k: [ou, 0.05, 1] });
  const pointe = (x, z, h = 0.09) => {
    const a = 40;
    return { b: [x, 0.012, z], d: [0.05, -S(a), C(a)], n: [0, C(a), S(a)], t: [0.05, 0, 1], tn: [0, 1, 0], k: [0.05, 0, 1] };
  };
  const bBas = { p: [0.265, 0.875, 0.04], e: [0.3, 0, -1], d: [0, -1, 0.1], n: [-1, 0, 0], c: -8 };
  const bHanche = { in: "bas", p: [0.185, 0.06, 0.05], e: [1, 0.1, -0.5], d: [-0.75, -0.35, 0.6], n: [-0.5, 0, -0.8], c: 0 };
  const bJoint = { in: "chest", p: [0.045, 0.1, 0.27], e: [0.7, -1, 0], d: [-0.35, 0.95, 0.1], n: [-1, -0.2, 0], c: 14 };
  const bDevant = { in: "chest", p: [0.17, 0.2, 0.5], e: [0.5, -1, 0], d: [0, 0.05, 1], n: [0, -1, 0] };
  const bHaut = { in: "chest", p: [0.17, 0.95, 0.06], e: [1, 0, 0.3], d: [0, 1, 0], n: [-1, 0, 0] };
  const deb = (o, h = bBas, f = pied()) => deux({ P: [0, 0.905, 0], ...pen(0), ...o }, h, f);
  const D = deb();
  const POING = -52;
  const accroupi = (y, z, a, b, h, f) => deb({ P: [0, y, z], ...pen(a, b, 12) }, h, f);
  const pSq = pied(0.2, 0.1, 0.35),
    pSqB = { ...pSq, k: [0.42, 0.1, 1] };
  const sqH = POSES.squat.cles[0].pose,
    sqB = POSES.squat.cles[1].pose,
    sqM = accroupi(0.66, -0.17, 24, 22, { ...sqH.hl, p: [0.17, 1.08, 0.53] }, pSqB);
  const M = {
    cuisses: { quad: 1, fess: 1, isch: 0.35 },
    pomp: { pec: 1, tri: 0.9, delt: 0.6 },
    gain: { abdo: 1, obl: 0.7 },
    tri: { tri: 1, pec: 0.5, delt: 0.5 },
  };

  // Course sur place
  const bAv = { p: [0.17, 1.2, 0.27], e: [0.4, -1, -0.6], d: [-0.1, 0.8, 0.5], n: [-1, 0, 0], c: POING },
    bAr = { p: [0.27, 1.03, -0.06], e: [0.3, 0.3, -1], d: [0, -0.2, 1], n: [-1, 0, 0], c: POING };
  const gen = m(deb({ P: [0, 0.915, 0] }), {
    hr: miroirX(bAv),
    hl: bAr,
    fr: pied(-0.1, 0.1, 0),
    fl: { a: [0.11, 0.5, 0.27], d: [0, -0.35, 1], n: [0, 1, 0.35], k: [0, 1, 1] },
  });
  gen.fr = { ...pied(-0.1, 0.1, 0), k: [0, 0, 1] };
  const tf = m(gen, { fl: { a: [0.11, 0.62, -0.36], d: [0, -1, -0.15], n: [0, -0.15, 1], k: [0, -0.6, 1] } });
  // Jumping jacks
  const jA = deb({}, bBas, pied(0.06, 0.1, 0.1)),
    jB = deb(
      { P: [0, 0.84, 0] },
      { in: "chest", p: [0.36, 0.95, 0.02], e: [1, 0, -0.2], d: [-0.15, 1, 0], n: [-0.6, 0, 0.8] },
      pied(0.44, 0.1, 0.25),
    );

  // Fentes : jambe avant gauche
  const fenH = (h = bHanche) => deb({}, h, pied(0.1, 0.1, 0));
  const fenB = (h = bHanche, dz = 0) =>
    m(deb({ P: [0, 0.5, 0.1 + dz], ...pen(4, 2) }, h), {
      fl: { ...pied(0.11, 0.57 + dz, 0), k: [0, 0.2, 1] },
      fr: { ...pointe(-0.11, -0.36 + dz), k: [0, -0.4, 1] },
    });
  const bHal = { ...bBas, p: [0.3, 0.875, 0.04], c: POING };
  const altern = (a, b, va, tb) => K([a, va, 0.1], [b, va, tb], [a, va, 0.1], [inverse(b), va, tb]);

  // Haltères, kettlebell, élastique
  const rack = { in: "chest", p: [0.235, 0.27, 0.13], e: [0.35, -1, 0.15], d: [0, 1, 0], n: [0, 0.05, 1], c: POING };
  const enHaut = { in: "chest", p: [0.2, 0.95, 0.03], e: [1, 0, 0.2], d: [0, 1, 0], n: [0, 0, 1], c: POING };
  const goblet = { in: "chest", p: [0.075, 0.16, 0.2], e: [0.35, -1, 0], d: [-0.2, 0.3, 0.6], n: [-1, 0, 0], c: -40 };
  const curlB = { ...bBas, p: [0.27, 0.885, 0.05], d: [0, -1, 0.1], n: [0, 0, 1], c: POING },
    curlH = { p: [0.26, 1.235, 0.2], e: [0.15, -1, -0.45], d: [0, 0.85, -0.3], n: [0, -0.3, -1], c: POING };
  const cuM = [
    { ...curlB, n: [-1, 0, 0] },
    { ...curlH, d: [0, 0.85, 0.2], n: [-1, 0, 0] },
  ];
  const pB = pied(0.17, 0.1, 0.15);
  const charB = (y, z) => ({ p: [0.045, y, z], e: [1, 0, -0.4], d: [-0.1, -1, 0.05], n: [-0.2, 0, -1], c: POING });
  const sdtH = deb({}, charB(0.875, 0.17), pB),
    sdtB = deb({ mou: 1, P: [0, 0.82, -0.2], ...pen(72, 76, 62) }, charB(0.53, 0.17), { ...pB, k: [0.1, 0, 1] });
  const swB = deb(
      { mou: 1, P: [0, 0.76, -0.22], ...pen(58, 62, 45) },
      { p: [0.045, 0.6, -0.08], e: [1, 0, -0.2], d: [0, -0.7, -0.75], n: [-0.2, 0.7, -0.7], c: POING },
      pSq,
    ),
    swH = deb(
      { P: [0, 0.905, 0.03], ...pen(-3) },
      { p: [0.045, 1.27, 0.5], e: [1, -0.4, 0], d: [0, 0.05, 1], n: [-0.2, -1, 0], c: POING },
      pSq,
    );

  // ---- Au sol, visage vers le bas (tête vers +z)
  const orteils = (x, z, ec = 0) => ({
    b: [x, 0.022, z],
    d: [0, -1, -0.06],
    n: [0, -0.06, 1],
    t: [0, 0, 1],
    tn: [0, 1, 0],
    k: [ec, -1, 0],
  });
  const couDePied = (x, z, y = 0.055) => ({ a: [x, y, z], d: [0, -0.26, -0.97], n: [0, -0.97, 0.26], k: [0, -1, 0] });
  const paume = (x, z, dx = 0.05) => ({ p: [x, 0.066, z], d: [dx, -0.12, 1], n: [0, -1, -0.12], c: 9, e: [0.7, 0.3, -1] });
  const poH = POSES.pompes.cles[0].pose,
    poB = POSES.pompes.cles[1].pose;
  const mains = (p, h) => m(p, { hl: h, hr: miroirX(h) }),
    pieds = (p, f) => m(p, { fl: f, fr: miroirX(f) });
  // Appui sur les avant-bras : coude sous l'épaule, main devant
  const ab = { p: [0.17, 0.045, 0.6], e: [0.15, -0.5, -1], d: [-0.05, -0.05, 1], n: [0, -1, 0], c: 12 };
  const plB = pieds(
    mains(
      m(poH, {
        P: [0, 0.27, -0.02],
        u: [0, 0.075, 1],
        f: [0, -1, 0.075],
        cu: [0, 0.075, 1],
        cf: [0, -1, 0.075],
        hu: [0, 0.02, 1],
        hf: [0, -1, 0.02],
      }),
      ab,
    ),
    orteils(0.07, -0.9),
  );
  const VAv = {
    u: [0, -0.62, 0.78],
    f: [0, -0.78, -0.62],
    cu: [0, -0.7, 0.71],
    cf: [0, -0.71, -0.7],
    hu: [0, -0.8, 0.6],
    hf: [0, -0.6, -0.8],
  };
  const vPi = { b: [0.1, 0.012, -0.44], d: [0, -0.45, 0.89], n: [0, 0.89, 0.45], t: [0, 0, 1], tn: [0, 1, 0], k: [0, 0, 1] };
  const piH = deux(
    { P: [0, 0.83, -0.16], ...VAv },
    { p: [0.24, 0.066, 0.52], e: [0.8, 0.2, -0.6], d: [0.05, -0.13, 1], n: [0, -1, -0.13], c: 14 },
    vPi,
  );
  const piB = m(mains(piH, { ...piH.hl, e: [0.9, 0.5, -0.5] }), {
    P: [0, 0.78, -0.1],
    u: [0, -0.8, 0.6],
    f: [0, -0.6, -0.8],
    cu: [0, -0.86, 0.5],
    cf: [0, -0.5, -0.86],
    hu: [0, -0.75, 0.66],
    hf: [0, -0.66, -0.75],
  });
  const chien = m(piH, {}),
    chienP = m(piH, { fl: { ...vPi, d: [0, -0.8, 0.6], n: [0, 0.6, 0.8], k: [0, 0, 1] } });
  // À plat ventre
  const ve = (o, h, f = couDePied(0.09, -0.84)) =>
    deux({ P: [0, 0.105, 0], u: [0, 0, 1], f: [0, -1, 0], cu: [0, 0, 1], cf: [0, -1, 0], hu: [0, 0.12, 1], hf: [0, -1, 0.12], ...o }, h, f);
  const vLeve = { cu: [0, 0.3, 0.95], cf: [0, -0.95, 0.3], hu: [0, 0.35, 0.94], hf: [0, -0.94, 0.35] };
  const suA = ve({}, { p: [0.19, 0.05, 1.04], e: [1, 0, 0], d: [0, 0, 1], n: [0, -1, 0] }),
    suB = ve(vLeve, { p: [0.2, 0.42, 1.2], e: [1, 0, 0], d: [0, 0.3, 1], n: [0, -1, 0.3] }, couDePied(0.1, -0.8, 0.24));
  const vH = { ...vLeve, cu: [0, 0.2, 0.98], cf: [0, -0.98, 0.2], hu: [0, 0.2, 0.98], hf: [0, -0.98, 0.2] };
  const coB = ve({}, { p: [0.22, 0.05, 0.33], e: [0.3, 1, -1], d: [0, -0.1, 1], n: [0, -1, -0.1], c: 14 });
  const coH = (a, b) =>
    m(coB, {
      P: [0, 0.115, 0],
      u: [0, S(a), C(a)],
      f: [0, -C(a), S(a)],
      cu: [0, S(b), C(b)],
      cf: [0, -C(b), S(b)],
      hu: [0, S(b), C(b)],
      hf: [0, -C(b), S(b)],
    });
  // À quatre pattes
  const genou = (x, z = -0.43) => ({ a: [x, 0.055, z], d: [0, -0.26, -0.97], n: [0, -0.97, 0.26], k: [0, -1, 0.1] });
  const q4 = deux(
    {
      P: [0, 0.465, 0],
      u: [0, 0.14, 0.99],
      f: [0, -0.99, 0.14],
      cu: [0, 0.14, 0.99],
      cf: [0, -0.99, 0.14],
      hu: [0, 0.05, 1],
      hf: [0, -1, 0.05],
    },
    { p: [0.19, 0.066, 0.42], e: [0.3, 0, -1], d: [0.05, -0.13, 1], n: [0, -1, -0.13], c: 14 },
    genou(0.105),
  );
  const enfant = deux(
    {
      P: [0, 0.235, -0.36],
      u: [0, -0.05, 1],
      f: [0, -1, -0.05],
      cu: [0, -0.22, 0.97],
      cf: [0, -0.97, -0.22],
      hu: [0, -0.25, 0.97],
      hf: [0, -0.97, -0.25],
    },
    { p: [0.17, 0.045, 0.5], e: [1, 0.2, 0], d: [0, -0.05, 1], n: [0, -1, 0], c: 12 },
    { a: [0.1, 0.055, -0.45], d: [0, -0.26, -0.97], n: [0, -0.97, 0.26], k: [0.12, 0, 1] },
  );

  // ---- Sur le dos (tête vers -x, droite du personnage côté caméra)
  const dos = (o, h, f, hl, fl) => ({
    P: [0.1, 0.105, 0],
    u: [-1, 0, 0],
    f: [0, 1, 0],
    cu: [-1, 0, 0],
    cf: [0, 1, 0],
    hu: [-1, 0.06, 0],
    hf: [0.06, 1, 0],
    ...o,
    hr: h.in ? miroirX(h) : h,
    hl: hl || (h.in ? h : surZ(h)),
    fr: f,
    fl: fl || surZ(f),
  });
  const roulé = (a, t = a + 8) => ({ cu: [-C(a), S(a), 0], cf: [S(a), C(a), 0], hu: [-C(t), S(t), 0], hf: [S(t), C(t), 0] });
  const solH = { p: [0.13, 0.045, 0.27], e: [0, 0.4, 1], d: [1, 0, 0.05], n: [0, -1, 0], c: 10 };
  const plie = (x = 0.56, z = 0.12) => ({ a: [x, 0.069, z], d: [1, 0, 0], n: [0, 1, 0], k: [-0.2, 1, 0] });
  const tendu = (a = 0, z = 0.1, r = 0.845) => ({
    a: [0.1 + r * C(a), 0.075 + r * S(a), z],
    d: [0.45 * C(a) - S(a), 0.45 * S(a) + C(a), 0],
    n: [-C(a) - 0.45 * S(a), -S(a) + 0.45 * C(a), 0],
    k: [-S(a) - 0.01, C(a), 0],
  });
  const pointé = (a, z = 0.07, r = 0.847) => ({
    a: [0.1 + r * C(a), 0.1 + r * S(a), z],
    d: [C(a) - 0.25 * S(a), S(a) + 0.25 * C(a), 0],
    n: [-S(a) - 0.25 * C(a), C(a) - 0.25 * S(a), 0],
    k: [-S(a) - 0.01, C(a), 0],
  });
  const table = (z = 0.1) => ({ a: [0.5, 0.52, z], d: [0.8, 0.6, 0], n: [-0.6, 0.8, 0], k: [-0.5, 1, 0] });
  const tete = POSES.crissCross.cles[0].pose.hl;
  const alt = (a, va, t) => K([a, va, t], [invZ(a), va, t]);
  const poA = dos({}, solH, plie()),
    poS = dos(
      {
        P: [0.12, 0.33, 0],
        u: [-0.87, -0.5, 0],
        f: [-0.5, 0.87, 0],
        cu: [-0.88, -0.47, 0],
        cf: [-0.47, 0.88, 0],
        hu: [-1, 0.12, 0],
        hf: [0.12, 1, 0],
      },
      { ...solH, p: [0.1, 0.045, 0.27] },
      plie(),
    );
  const crA = dos({ ...roulé(6) }, tete, plie()),
    crB = dos({ ...roulé(34, 44) }, tete, plie());
  const mainsTibia = (x, y) => ({ p: [x, y, 0.16], e: [0, 0, 1], d: [0.1, 0.5, -0.8], n: [0.9, -0.4, 0], c: -10 });

  // ---- Assis (visage vers +z)
  const as = (o, h, f) => deux({ P: [0, 0.115, -0.32], ...pen(0), ...o }, h, f);
  const jT = (x, z = 0.52) => ({ a: [x, 0.06, z], d: [0.1, 1, 0.1], n: [0, 0.1, -1], k: [0.05, 1, 0] });
  const croix = POSES.spineTwist.cles[0].pose.hl;
  // ---- Sur le côté droit (tête vers -x)
  const cq = POSES.coquillage.cles[0].pose;
  const jc = (y, x = 0.94, z = 0) => ({ a: [x, y, z], d: [1, 0, 0.35], n: [-0.35, 0, 1], k: [0, 0, 1] });
  const jl = m(cq, {
    fr: jc(0.06),
    fl: jc(0.15),
    cu: [-1, 0.24, 0],
    hu: [-1, 0.5, 0],
    hr: { p: [-0.5, 0.33, 0.06], e: [-1, -0.8, 0.1], d: [-0.35, 0.8, -0.1], n: [0.7, 0.4, 0], c: 0 },
  });
  const haltD = [
      { t: "hal", m: "hl" },
      { t: "hal", m: "hr" },
    ],
    kb2 = [{ t: "kb", m: "2" }],
    chaise = (x, z, r = 0) => ({ t: "chaise", p: [x, 0, z], r });

  const L = {};
  const E = (k, c, ca, mu, o) => (L[k] = { cles: c, cam: ca, muscles: mu, ...o });

  E("talons", alt2(gen, 0.3), cam("debout"), { quad: 1, abdo: 0.7, mol: 0.6 });
  E("talonsFesses", alt2(tf, 0.3), cam("debout", { y: 1.1 }), { isch: 1, mol: 0.7 });
  function alt2(a, va) {
    return K([a, va, 0.02], [inverse(a), va, 0.02]);
  }
  E("jacks", ar(jA, jB, 0.45, 0.05, 0.05), cam("face", { y: 0.15, d: 5.3, c: [0, 0.98, 0] }), { delt: 0.9, moyf: 0.8, mol: 0.7 });
  E(
    "bras",
    tour(8, 2, a =>
      deb(
        {},
        { in: "chest", p: [0.67, 0.24 + 0.17 * Math.sin(a), 0.03 + 0.17 * Math.cos(a)], e: [0, -0.4, -1], d: [1, 0, 0], n: [0, -1, 0] },
        pied(0.14),
      ),
    ),
    cam("face", { w: 1.3 }),
    { delt: 1 },
  );
  E(
    "hanches",
    tour(8, 3, a =>
      deb(
        {
          P: [0.075 * Math.cos(a), 0.89, 0.065 * Math.sin(a)],
          u: [-0.17 * Math.cos(a), 1, -0.15 * Math.sin(a)],
          cu: [-0.05 * Math.cos(a), 1, -0.04 * Math.sin(a)],
        },
        bHanche,
        pied(0.17),
      ),
    ),
    cam("face", { y: 0.45 }),
    { obl: 0.8, moyf: 0.8 },
  );
  E("squat", POSES.squat.cles, cam("debout"), M.cuisses);
  E("squatLent", K([sqH, 3, 0.3], [sqB, 1, 0.3]), cam("debout"), M.cuisses);
  E("squatDemi", K([sqH, 1, 0.2], [sqB, 0.6, 0.15], [sqM, 0.6, 0.15], [sqB, 1, 0.15]), cam("debout"), M.cuisses);
  E(
    "squatSaute",
    K(
      [accroupi(0.52, -0.22, 34, 30, { p: [0.28, 0.62, -0.2], e: [0.3, 0, -1], d: [0, -1, -0.3], n: [-1, 0, 0] }, pSqB), 0.35, 0.15],
      [monte(deb({}, bHaut, { ...pointe(0.16, 0.08), k: [0.2, 0, 1] }), 0.24), 0.4, 0.02],
    ),
    cam("debout", { d: 5.6, c: [0, 1, 0.05] }),
    { ...M.cuisses, mol: 0.8 },
  );
  const sumo = pied(0.42, 0.04, 0.95);
  E(
    "squatSumo",
    ar(deb({ P: [0, 0.83, 0] }, bJoint, sumo), deb({ P: [0, 0.5, -0.06], ...pen(10, 8, 0) }, bJoint, { ...sumo, k: [1, 0.1, 0.75] }), 1.2),
    cam("face", { c: [0, 0.78, 0] }),
    { add: 1, quad: 0.9, fess: 0.9 },
  );
  E(
    "squatProfond",
    ar(
      deb({ P: [0, 0.3, -0.13], ...pen(18, 14, 0) }, { ...bJoint, e: [1, -0.6, 0.1] }, { ...pied(0.24, 0.1, 0.6), k: [0.75, 0.6, 1] }),
      deb({ P: [0, 0.285, -0.13], ...pen(15, 10, -4) }, { ...bJoint, e: [1, -0.6, 0.1] }, { ...pied(0.24, 0.1, 0.6), k: [0.85, 0.6, 1] }),
      2,
    ),
    cam("debout", { y: 0.6, d: 4, c: [0, 0.55, 0] }),
    { add: 1, fess: 0.6 },
  );
  E("pompes", POSES.pompes.cles, cam("ventre", { y: 1.05 }), M.pomp);
  E("pompesLentes", K([poH, 3, 0.2], [poB, 1, 1]), cam("ventre", { y: 1.05 }), M.pomp);
  E("fentes", altern(fenH(), fenB(), 1, 0.2), cam("long", { y: 0.95 }), M.cuisses);
  E("fentesMarchees", altern(fenH(), fenB(), 0.9, 0.15), cam("long", { y: 0.95 }), M.cuisses);
  E("fentesHalteres", altern(fenH(bHal), fenB({ ...bHal, p: [0.3, 0.47, 0.13] }), 1, 0.2), cam("long", { y: 0.95 }), M.cuisses, {
    obj: haltD,
  });
  E("fentesArriere", altern(fenH(), fenB(bHanche, -0.47), 1, 0.2), cam("long", { y: 0.95, c: [0, 0.72, -0.2] }), M.cuisses);
  const fs = fenB({ p: [0.24, 0.8, 0.3], e: [0.3, 0, -1], d: [0, 0, 1], n: [-1, 0, 0], c: POING }, 0),
    fsA = monte(m(fs, { P: [0, 0.9, 0.1], ...pen(2) }), 0.0);
  const enAir = m(fsA, {
    P: [0, 1.02, 0.1],
    hl: { p: [0.24, 1.35, 0.35] },
    hr: { p: [-0.24, 1.35, 0.35] },
    fl: { b: [0.11, 0.2, 0.25] },
    fr: { b: [-0.11, 0.2, 0.05] },
  });
  E(
    "fentesSautees",
    K([fs, 0.32, 0.12], [enAir, 0.3, 0], [inverse(fs), 0.32, 0.12], [inverse(enAir), 0.3, 0]),
    cam("long", { y: 0.95, d: 5.2, c: [0, 0.85, 0] }),
    { ...M.cuisses, mol: 0.7 },
  );
  const bu = y =>
    m(deb({ P: [0, y, 0.0], ...pen(y < 0.7 ? 16 : 4, y < 0.7 ? 14 : 3, 4) }, bHanche), {
      fl: { ...pied(0.11, 0.3, 0), k: [0, 0.1, 1] },
      fr: { a: [-0.11, 0.5, -0.56], d: [0, -0.35, -0.94], n: [0, -0.94, 0.35], k: [0, -1, 0.4] },
    });
  E("bulgare", ar(bu(0.83), bu(0.55), 1.1), cam("long", { y: 1.1, c: [0, 0.75, -0.15] }), M.cuisses, { obj: [chaise(0, -0.78)] });
  E("fentesLat", POSES.fentesLat.cles, cam("face", { c: [0, 0.76, 0], w: 1 }), POSES.fentesLat.muscles);
  const su = m(deb({ P: [0, 0.88, -0.1], ...pen(8, 6, 4) }, bBas, pied(0.11, -0.05, 0)), {
    fl: { b: [0.11, 0.47, 0.36], d: [0, 0, 1], n: [0, 1, 0], k: [0, 0.6, 1] },
  });
  const sH = m(deb({ P: [0, 1.36, 0.27] }, { ...bBas, p: [0.265, 1.33, 0.31] }), {
    fl: { b: [0.11, 0.47, 0.36], d: [0, 0, 1], n: [0, 1, 0], k: [0, 0, 1] },
    fr: { b: [-0.11, 0.47, 0.34], d: [0, 0, 1], n: [0, 1, 0], k: [0, 0, 1] },
  });
  E(
    "stepUp",
    K([su, 1.1, 0.15], [sH, 1.1, 0.2], [inverse(su), 1.1, 0.15], [sH, 1.1, 0.2]),
    cam("long", { y: 1.0, d: 5.8, c: [0, 1.02, 0.15] }),
    M.cuisses,
    { obj: [{ t: "boite", p: [0, 0.23, 0.38], s: [0.5, 0.46, 0.42] }] },
  );
  E(
    "mollets",
    ar(deb({}, bBas, pied(0.1)), deb({ P: [0, 0.975, 0.075] }, { ...bBas, p: [0.265, 0.945, 0.115] }, pointe(0.1, 0.1)), 1, 0.15, 0.7),
    cam("debout", { y: 1.0 }),
    { mol: 1 },
  );
  const pt = m(deb({ P: [0.3, 0.66, -0.08], ...pen(34, 34, 12), u: [-0.12, C(34), S(34)] }), {
    fl: { ...pied(0.42, 0.1, 0.1), k: [0.05, 0, 1] },
    fr: { b: [0.62, 0.13, -0.42], d: [0.25, -0.8, 0.5], n: [0.25, 0.5, 0.8], k: [0, -0.2, 1] },
    hl: { p: [0.62, 0.8, -0.2], e: [0.5, 0.2, -1], d: [0.2, -0.6, -0.6], n: [-1, 0, 0] },
    hr: { p: [0.33, 0.62, 0.36], e: [-1, 0, 0], d: [0.6, -0.6, 0.2], n: [0, 0, -1] },
  });
  const ptA = m(D, {
    P: [0, 0.95, 0],
    ...pen(14, 12, 4),
    fl: { b: [0.24, 0.17, 0.05], d: [0, -0.4, 1], n: [0, 1, 0.4], k: [0, 0, 1] },
    fr: { b: [-0.24, 0.17, 0.05], d: [0, -0.4, 1], n: [0, 1, 0.4], k: [0, 0, 1] },
    hl: { p: [0.42, 1.05, 0.1] },
    hr: { p: [-0.42, 1.05, 0.1] },
  });
  E(
    "skaters",
    K([pt, 0.4, 0.2], [ptA, 0.4, 0], [inverse(pt), 0.4, 0.2], [ptA, 0.4, 0]),
    cam("face", { d: 5.6, w: 1.1, c: [0, 0.8, 0], tapis: [0, 0, 0.95, 0.42] }),
    { fess: 1, moyf: 1, quad: 0.8 },
  );
  const ch = a =>
    deb(
      { P: [0, 0.485 + a, -0.27], ...pen(0) },
      { p: [0.17, 1.02 + a, 0.02 + 0.17], e: [0.4, -1, 0], d: [0, 0, 1], n: [0, -1, 0] },
      { ...pied(0.12, 0.26, 0.05) },
    );
  E(
    "chaise",
    ar(ch(0), ch(0.008), 1.6),
    cam("debout", { y: 1.05, c: [0, 0.72, 0] }),
    { quad: 1, fess: 0.6 },
    { obj: [{ t: "boite", p: [0, 0.8, -0.44], s: [1, 1.6, 0.06], mur: [0, 0, 1] }] },
  );
  const ga = m(deb({ mou: 1, P: [0, 0.86, 0], ...pen(6, 8, 8) }), {
    fl: { ...pied(0.13, 0.26, 0.1), k: [0.1, 0, 1] },
    fr: { ...pied(-0.13, -0.12, 0), d: [-0.5, 0, 1], k: [-0.3, 0, 1] },
    hl: { in: "chest", p: [0.1, 0.36, 0.23], e: [0.5, -1, 0], d: [-0.1, 0.9, 0.3], n: [-0.8, 0, -0.5], c: POING },
    hr: { in: "chest", p: [-0.1, 0.34, 0.2], e: [-0.5, -1, 0], d: [0.1, 0.9, 0.3], n: [0.8, 0, -0.5], c: POING },
  });
  const coup = (s, t) =>
    m(ga, {
      cf: [t, -0.14, 1],
      f: [t * 0.6, -0.1, 1],
      ["h" + s]: {
        p: [s === "l" ? 0.08 : -0.08, 0.33, 0.62],
        e: [s === "l" ? 0.7 : -0.7, -0.7, 0],
        d: [0, 0, 1],
        n: [0, -1, 0],
        in: "chest",
      },
    });
  E(
    "boxe",
    K([ga, 0.18, 0.12], [coup("l", -0.45), 0.18, 0.06], [ga, 0.18, 0.12], [coup("r", 0.7), 0.18, 0.06]),
    cam("debout", { y: 0.7 }),
    { delt: 1, pec: 0.6, obl: 0.8, tri: 0.6 },
  );

  // Haltères, kettlebell, élastique
  E(
    "swing",
    K([swB, 0.55, 0.05], [swH, 0.65, 0.05]),
    cam("debout", { y: 1.05 }),
    { fess: 1, isch: 0.9, lomb: 0.6 },
    { obj: kb2, opt: { arc: 1 } },
  );
  E(
    "gobletSquat",
    ar(deb({}, goblet, pSq), accroupi(0.42, -0.17, 22, 16, goblet, { ...pSqB, k: [0.55, 0.1, 1] }), 1.2),
    cam("debout"),
    M.cuisses,
    { obj: [{ t: "kb", m: "2", haut: 1 }] },
  );
  E("sdtKb", ar(sdtH, sdtB, 1.3), cam("debout", { y: 1.1 }), { isch: 1, fess: 1, lomb: 0.6 }, { obj: kb2 });
  E("soulevePDT", ar(sdtH, sdtB, 1.6), cam("debout", { y: 1.1 }), { isch: 1, fess: 1, lomb: 0.6 }, { obj: kb2 });
  const penche = (h, hr) => m(deb({ mou: 1, P: [0, 0.8, -0.17], ...pen(56, 58, 46) }, h, pB), hr ? { hr } : {});
  const genouM = { p: [-0.17, 0.57, 0.17], e: [-1, 0.3, 0], d: [0.1, -0.7, 0.7], n: [0.2, -0.7, -0.7], c: -15 };
  const rb = { p: [0.2, 0.545, 0.24], e: [0.3, 1, -1], d: [0, -1, 0], n: [-1, 0, 0], c: POING },
    rh = { p: [0.22, 0.83, 0.03], e: [0.25, 1, -0.6], d: [0, -1, 0.1], n: [-1, 0, 0], c: POING };
  E(
    "rowingKb",
    ar(penche(rb, genouM), penche(rh, genouM), 1),
    cam("debout", { y: 1.0, c: [0, 0.7, 0.05] }),
    { dos: 1, bi: 0.7 },
    { obj: [{ t: "kb", m: "hl" }] },
  );
  const chH = { p: [-0.19, 0.545, 0.36], e: [-0.4, 0, -1], d: [0, -0.1, 1], n: [0, -1, 0], c: 5 };
  const rha = h => m(deb({ mou: 1, P: [0, 0.82, -0.16], ...pen(68, 70, 60) }, h, pB), { hr: chH });
  E(
    "rowingHaltere",
    ar(rha({ ...rb, p: [0.22, 0.52, 0.29] }), rha({ ...rh, p: [0.23, 0.8, 0.07] }), 1),
    cam("debout", { y: 1.0, c: [0, 0.7, 0.1] }),
    { dos: 1, bi: 0.7 },
    { obj: [{ t: "hal", m: "hl" }, chaise(-0.16, 0.5, Math.PI)] },
  );
  E(
    "pressKb",
    ar(m(D, { hl: rack, hr: miroirX(bHanche) }), m(D, { hl: enHaut, hr: miroirX(bHanche) }), 1.1),
    cam("debout", { y: 0.55, d: 5.8, c: [0, 1.05, 0] }),
    { delt: 1, tri: 0.8 },
    { obj: [{ t: "kb", m: "hl", rack: 1 }] },
  );
  E(
    "developpeEpaules",
    ar(deb({}, rack, pB), deb({}, enHaut, pB), 1.1),
    cam("debout", { y: 0.45, d: 5.8, c: [0, 1.05, 0] }),
    { delt: 1, tri: 0.8 },
    { obj: haltD },
  );
  E(
    "thruster",
    K([accroupi(0.47, -0.2, 28, 18, rack, pSqB), 0.8, 0.15], [deb({}, enHaut, pSq), 1, 0.2]),
    cam("debout", { d: 5.8, c: [0, 1.05, 0] }),
    { quad: 1, fess: 0.9, delt: 1 },
    { obj: haltD },
  );
  E("curl", ar(deb({}, curlB), deb({}, curlH), 1), cam("debout", { y: 0.6 }), { bi: 1 }, { obj: haltD });
  E("curlMarteau", ar(deb({}, cuM[0]), deb({}, cuM[1]), 1), cam("debout", { y: 0.6 }), { bi: 1 }, { obj: haltD });
  E(
    "curlElastique",
    ar(deb({}, curlB), deb({}, curlH), 1),
    cam("debout", { y: 0.6 }),
    { bi: 1 },
    { obj: [{ t: "bande", pts: ["hl", "fl", "fr", "hr"] }] },
  );
  E(
    "elevLat",
    ar(deb({}, bHal), deb({}, { in: "chest", p: [0.66, 0.24, 0.08], e: [0, -0.3, -1], d: [1, 0, 0], n: [0, -1, 0], c: POING }), 1.1),
    cam("face", { w: 1.3 }),
    { delt: 1 },
    { obj: haltD },
  );
  const tb = { in: "chest", p: [0.09, 0.19, 0.5], e: [0.6, -1, 0], d: [0, 0, 1], n: [-1, 0, 0], c: POING };
  E(
    "tirageElastique",
    ar(deb({}, tb, pB), deb({}, { ...tb, p: [0.2, 0.05, 0.16], e: [0.35, -0.3, -1] }, pB), 1),
    cam("debout", { y: 1.05, w: 1.1, c: [0, 0.88, 0.4], tapis: [0, 0.3, 0.42, 0.95] }),
    { dos: 1, bi: 0.7 },
    {
      obj: [
        { t: "bande", pts: ["hl", [0, 1.2, 1.2], "hr"] },
        { t: "cyl", a: [0, 0, 1.22], b: [0, 1.75, 1.22], r: 0.03 },
      ],
    },
  );
  E(
    "pullApart",
    ar(
      deb({}, { ...tb, p: [0.12, 0.24, 0.49], n: [0, -1, 0] }),
      deb({}, { ...tb, p: [0.64, 0.23, 0.15], e: [0, -0.5, -1], d: [1, 0, 0.2], n: [0, -1, 0] }),
      1,
    ),
    cam("debout", { y: 0.5, w: 1.2 }),
    { dos: 0.9, delt: 0.9 },
    { obj: [{ t: "bande", pts: ["hl", "hr"] }] },
  );
  const mq = (x, a, b, y = 0.8) =>
    m(deb({ mou: 1, P: [x, y, -0.09], ...pen(20, 18, 6) }, bHanche), {
      fl: { ...pied(a, 0.1, 0.05), k: [0.15, 0, 1] },
      fr: { ...pied(b, 0.1, -0.05), k: [-0.15, 0, 1] },
    });
  const lv = (p, q) => m(p, { [q]: { ...p[q], b: [p[q].b[0], 0.07, 0.1] } });
  E(
    "marcheLat",
    K(
      [mq(-0.2, 0, -0.4), 0.35, 0.05],
      [lv(mq(-0.08, 0.22, -0.4), "fl"), 0.3],
      [mq(0.02, 0.4, -0.4), 0.35, 0.05],
      [lv(mq(0.12, 0.4, -0.18), "fr"), 0.3],
      [mq(0.2, 0.4, 0), 0.35, 0.05],
      [lv(mq(0.08, 0.4, -0.22), "fr"), 0.3],
      [mq(-0.02, 0.4, -0.4), 0.35, 0.05],
      [lv(mq(-0.12, 0.18, -0.4), "fl"), 0.3],
    ),
    cam("face", { d: 5.3, w: 1 }),
    { moyf: 1, fess: 0.7 },
    { obj: [{ t: "bande", pts: ["kl", "kr"], boucle: 1 }] },
  );
  const su2 = (y, o, h) =>
    deux(
      { P: [0, y, 0], ...pen(0), ...o },
      { p: [0.3, 2.08, 0.03], e: [1, -0.6, 0.1], d: [0, 1, 0.1], n: [0, -0.1, 1], c: POING, ...h },
      { a: [0.09, y - 0.8, -0.16], d: [0, -0.8, 0.5], n: [0, 0.5, 0.8], k: [0, 0, 1] },
    );
  const barreF = { t: "cyl", a: [-0.7, 2.13, 0.05], b: [0.7, 2.13, 0.05], r: 0.018 },
    cB = cam("debout", { y: 0.5, d: 6.6, p: 0.05, c: [0, 1.25, 0] });
  E(
    "tractions",
    ar(su2(1.06, {}), su2(1.56, { ...pen(-8, -10, -14), P: [0, 1.6, -0.05] }), 1.2),
    cB,
    { dos: 1, bi: 0.8 },
    { obj: [barreF] },
  );
  const gs = su2(1.06, {});
  E(
    "genouxSuspendu",
    ar(
      pieds(gs, { a: [0.09, 0.2, 0], d: [0, -0.8, 0.5], n: [0, 0.5, 0.8], k: [0, 0, 1] }),
      pieds(m(gs, { u: [0, 1, -0.4], f: [0, 0.4, 1], cu: [0, 1, 0], cf: [0, 0, 1] }), {
        a: [0.09, 0.89, 0.33],
        d: [0, -0.4, 0.9],
        n: [0, 0.9, 0.4],
        k: [0, 1, 0.6],
      }),
      1.1,
    ),
    cB,
    { abdo: 1, quad: 0.4 },
    { obj: [barreF] },
  );
  const ri = (y, a, h) =>
    deux({ P: [0, y, 0], u: [0, S(a), C(a)], f: [0, C(a), -S(a)], hu: [0, S(a + 8), C(a + 8)], hf: [0, C(a + 8), -S(a + 8)] }, h, {
      a: [-0.09, 0.075, -0.82],
      d: [0, 1, -0.5],
      n: [0, 0.5, 1],
      k: [0, 1, 0],
    });
  E(
    "rowingInverse",
    ar(
      ri(0.24, 9, { p: [-0.26, 0.83, 0.42], e: [-1, -0.6, -0.3], d: [0, 1, 0], n: [0, 0, 1], c: POING }),
      ri(0.4, 24, { p: [-0.26, 0.83, 0.42], e: [-1, -1, -0.5], d: [0, 1, 0], n: [0, 0, 1], c: POING }),
      1.1,
    ),
    cam("quatre", { y: 0.95, w: 1.5, d: 4, c: [0, 0.42, -0.1] }),
    { dos: 1, bi: 0.8 },
    {
      obj: [
        { t: "cyl", a: [-0.6, 0.88, 0.4], b: [0.6, 0.88, 0.4], r: 0.018 },
        { t: "cyl", a: [-0.6, 0, 0.4], b: [-0.6, 0.88, 0.4], r: 0.02 },
        { t: "cyl", a: [0.6, 0, 0.4], b: [0.6, 0.88, 0.4], r: 0.02 },
      ],
    },
  );
  const co = h =>
    monte(
      deb(
        { P: [0, 0.93, 0.03] },
        { p: [0.36, 1.03, 0.12], e: [0.2, 0, -1], d: [0.6, -0.2, 0.7], n: [-0.5, 0, 0.6], c: POING },
        pointe(0.07, 0.08),
      ),
      h,
    );
  E(
    "corde",
    K([co(0), 0.25], [co(0.07), 0.25]),
    cam("debout", { y: 0.75, d: 5.8, c: [0, 0.98, 0] }),
    { mol: 1, delt: 0.5 },
    { obj: [{ t: "corde" }] },
  );
  const exT = (y, z, e) => deb({}, { in: "chest", p: [0.05, y, z], e, d: [-0.05, 0.6, -0.5], n: [-1, 0, 0], c: POING });
  E(
    "extTriceps",
    ar(exT(0.44, -0.2, [0.35, 1, 0.45]), exT(0.95, 0.02, [0.6, 0, 1]), 1.1),
    cam("debout", { y: 1.0, d: 5.8, c: [0, 1.05, 0] }),
    { tri: 1 },
    { obj: [{ t: "hal", m: "2" }] },
  );

  // Debout : étirements
  E(
    "inclinaisonLat",
    (() => {
      const inc = s =>
        deb(
          { P: [-0.05 * s, 0.9, 0], u: [0.12 * s, 1, 0], cu: [0.62 * s, 0.8, 0], hu: [0.7 * s, 0.72, 0] },
          { ...bHaut, p: [0.05, 0.95, 0.05] },
          pied(0.15),
        );
      return K([inc(0), 1.6, 0.3], [inc(1), 1.6, 0.8], [inc(0), 1.6, 0.3], [inc(-1), 1.6, 0.8]);
    })(),
    cam("face", { y: 0.15, d: 5.8, c: [0, 1.03, 0] }),
    { obl: 1, dos: 0.6 },
  );
  const sq = z =>
    m(deb({ P: [0, 0.905, 0] }), {
      fr: { ...pied(-0.1, 0.1, 0) },
      fl: { a: [0.11, 0.73, -0.24 + z], d: [0, 1, -0.6], n: [0, -0.6, -1], k: [0, -1, 0.1] },
      hl: { p: [0.18, 0.86, -0.25 + z], e: [0.5, 0.5, -1], d: [-0.2, -1, -0.2], n: [-0.3, 0, 1], c: -40 },
      hr: { p: [-0.55, 1.35, 0.25], e: [0, -1, -0.5], d: [-1, 0, 0.3], n: [0, -1, 0] },
    });
  const sq0 = sq(0);
  E("stQuad", ar(sq0, sq(0.025), 1.8), cam("debout", { y: 1.0 }), { quad: 1 });
  const isc = a =>
    deb(
      { P: [0, 0.88, -0.1 - a * 0.0006], ...pen(a, a + 4, a) },
      { p: [0.15, a > 80 ? 0.42 : 0.52, 0.2 + (a > 80 ? -0.02 : 0.06)], e: [1, 0, 0], d: [0, -1, 0.1], n: [0, 0, -1], c: 0 },
      pied(0.1),
    );
  E("stIschio", ar(isc(72), isc(86), 1.8, 0.4, 0.8), cam("debout", { y: 1.2, c: [0, 0.68, 0.05] }), { isch: 1, mol: 0.5 });
  const pecz = (y, z, a) => deb(pen(a), { p: [0.05, y, z], e: [1, 0, -0.3], d: [-0.4, -1, 0], n: [-0.4, 0.3, 0.9], c: -20 });
  E("stPec", ar(pecz(0.89, -0.17, 0), pecz(1.02, -0.38, -7), 1.6, 0.3, 0.8), cam("debout", { y: 2.0 }), { pec: 1, delt: 0.5 });
  const epa = x =>
    m(D, {
      hl: { in: "chest", p: [-0.24 - x, 0.235, 0.24], e: [0.3, -0.4, 1], d: [-1, 0, -0.1], n: [0, -0.2, -1] },
      hr: { in: "chest", p: [0.03 - x, 0.21, 0.31], e: [-0.5, -1, 0.2], d: [0.5, 0.75, 0.05], n: [0, 0, -1], c: -10 },
    });
  E("stEpaule", ar(epa(0), epa(0.035), 1.6, 0.3, 0.6), cam("debout", { y: 0.25, d: 4, c: [0, 1.05, 0] }), { delt: 1 });
  const tr3 = x =>
    m(D, {
      hl: { in: "chest", p: [0.06 - x, 0.33, -0.13], e: [0.3, 1, 0.1], d: [-0.2, -1, -0.1], n: [0, -0.1, 1], c: 5 },
      hr: { in: "chest", p: [0.09 - x, 0.62, -0.03], e: [-1, 0.3, 0], d: [0.9, 0.2, -0.1], n: [0, -1, 0], c: -25 },
    });
  E("stTriceps", ar(tr3(0), tr3(0.04), 1.6, 0.3, 0.6), cam("debout", { y: 2.6, d: 4.2, c: [0, 1.1, 0] }), { tri: 1 });
  const bic = t =>
    m(deb({ f: [-S(t), 0, C(t)], cf: [-S(t * 1.5), 0, C(t * 1.5)], hf: [-S(t * 1.8), 0, C(t * 1.8)] }), {
      hl: { p: [0.52, 1.24, -0.33], e: [0, -1, 0.2], d: [0.5, 0.6, -0.6], n: [0.75, 0, 0.1], c: 0 },
    });
  E(
    "stBiceps",
    ar(bic(4), bic(22), 1.8, 0.3, 0.8),
    cam("debout", { y: 0.35 }),
    { bi: 1, pec: 0.7 },
    { obj: [{ t: "boite", p: [0.66, 0.9, -0.38], s: [0.06, 1.8, 0.14] }] },
  );
  const mol = z =>
    m(
      deb(
        { P: [0, 0.8, 0.02 + z], ...pen(16, 13, 8) },
        { p: [0.18, 1.3, 0.55], e: [0.5, -1, 0], d: [0, 1, 0.12], n: [0, -0.12, 1], c: 14 },
      ),
      { fl: { ...pied(0.11, 0.38, 0), k: [0, 0, 1] }, fr: { ...pied(-0.11, -0.36, 0), k: [0, 0, 1] } },
    );
  E(
    "stMollets",
    ar(mol(0), mol(0.05), 1.8, 0.3, 0.8),
    cam("long", { y: 2.05, d: 5, c: [0, 0.8, 0.05] }),
    { mol: 1, isch: 0.4 },
    { obj: [{ t: "boite", p: [0, 0.9, 0.66], s: [1, 1.8, 0.06], mur: [0, 0, -1] }] },
  );

  // ---- Planches et pompes
  const V = cam("ventre", { y: 1.05 });
  E(
    "pompesDiamant",
    ar(
      mains(poH, { ...paume(0.07, 0.36, -0.45), e: [0.3, 0.2, -1] }),
      mains(poB, { ...paume(0.07, 0.36, -0.45), e: [0.45, 0.6, -1] }),
      1.1,
    ),
    V,
    M.tri,
  );
  E(
    "pompesLarges",
    ar(
      mains(poH, { ...paume(0.39, 0.42, 0.2), e: [1, 0.3, -0.5] }),
      mains(m(poB, {}), { ...paume(0.39, 0.42, 0.2), e: [1, 0.8, -0.3] }),
      1.1,
    ),
    cam("ventre", { y: 0.75 }),
    { pec: 1, delt: 0.6 },
  );
  const arc = m(mains(poB, { ...paume(0.5, 0.42, 0.3), e: [1, 0.6, -0.2] }), {
    P: [0.13, 0.21, 0.02],
    u: [0.16, 0.05, 1],
    cu: [0.2, 0.05, 1],
  });
  const arcH = mains(m(poH, { P: [0, 0.35, 0.0], u: [0, 0.22, 0.97], f: [0, -0.97, 0.22] }), {
    ...paume(0.5, 0.42, 0.3),
    e: [1, 0.3, -0.3],
  });
  E("pompesArcher", altern(arcH, arc, 1.1, 0.2), cam("ventre", { y: 0.55, p: 0.32 }), { pec: 1, tri: 0.7, delt: 0.6 });
  const geH = deux(
    { P: [0, 0.3, 0.02], u: [0, 0.5, 0.86], f: [0, -0.86, 0.5], hu: [0, 0.45, 0.9], hf: [0, -0.9, 0.45] },
    paume(0.25, 0.42),
    { a: [0.09, 0.42, -0.56], d: [0, 0.86, -0.5], n: [0, -0.5, -0.86], k: [0, -1, 0.2] },
  );
  const geB = m(geH, {
    P: [0, 0.18, 0.073],
    u: [0, 0.06, 1],
    f: [0, -1, 0.06],
    hu: [0, 0.16, 1],
    hf: [0, -1, 0.16],
    hl: { e: [0.85, 0.5, -0.8] },
    hr: { e: [-0.85, 0.5, -0.8] },
  });
  E("pompesGenoux", ar(geH, geB, 1.1), cam("ventre", { y: 1.05, d: 3.6 }), M.pomp);
  const hau = { a: [0.07, 0.56, -0.83], d: [0, -1, -0.2], n: [0, -0.2, 1], k: [0, -1, 0] };
  E(
    "pompesPieds",
    ar(
      pieds(m(poH, { P: [0, 0.545, 0], u: [0, 0.0, 1], f: [0, -1, 0], hu: [0, 0.05, 1], hf: [0, -1, 0.05] }), hau),
      pieds(m(poB, { P: [0, 0.38, 0.03], u: [0, -0.35, 0.94], f: [0, -0.94, -0.35], hu: [0, -0.18, 1], hf: [0, -1, -0.18] }), hau),
      1.1,
    ),
    cam("ventre", { c: [0, 0.36, -0.1] }),
    M.pomp,
    { obj: [chaise(0, -0.86)] },
  );
  const tournG = m(poH, {
    P: [0, 0.42, 0],
    f: [0.55, -0.8, 0.25],
    cu: [0, 0.32, 0.95],
    cf: [1, -0.1, 0.03],
    hf: [0.95, 0.3, 0],
    hl: { p: [0.02, 1.4, 0.42], e: [0, 0, -1], d: [0, 1, 0], n: [1, 0, 0], c: 10 },
    hr: { p: [-0.16, 0.066, 0.42], e: [0, 0, -1] },
  });
  const tournM = m(tournG, {
    f: [0.25, -0.92, 0.28],
    cf: [0.62, -0.75, 0.24],
    hf: [0.5, -0.7, 0.36],
    hl: { p: [0.7, 0.5, 0.42], d: [1, 0, 0], n: [0, -1, 0] },
    hr: { p: [-0.21, 0.066, 0.42] },
  });
  E(
    "pompesRotation",
    K(
      [poH, 1, 0.1],
      [poB, 0.9, 0.1],
      [poH, 0.9, 0.05],
      [tournM, 0.5],
      [tournG, 0.5, 0.35],
      [tournM, 0.5],
      [poH, 1, 0.1],
      [poB, 0.9, 0.1],
      [poH, 0.9, 0.05],
      [inverse(tournM), 0.5],
      [inverse(tournG), 0.5, 0.35],
      [inverse(tournM), 0.5],
    ),
    cam("ventre", { y: 0.8, d: 4.6, c: [0, 0.45, 0] }),
    { pec: 1, tri: 0.8, obl: 0.8 },
  );
  const mc = m(poH, { fl: { a: [0.08, 0.2, -0.12], d: [0, -1, 0.1], n: [0, 0.1, 1], k: [0.1, -0.3, 1] } });
  E("mountain", K([mc, 0.3, 0.03], [inverse(mc), 0.3, 0.03]), V, { abdo: 1, quad: 0.7, delt: 0.5 });
  E("planche", ar(plB, m(plB, { P: [0, 0.276, -0.02] }), 1.8), V, M.gain);
  const tapE = m(poH, { P: [-0.03, 0.4, 0], hl: { p: [-0.13, 0.52, 0.35], e: [0.5, -1, 0], d: [-0.7, 0.4, 0.1], n: [0, 1, 0], c: 0 } }),
    poL = pieds(poH, orteils(0.17, -0.87)),
    tpL = pieds(tapE, orteils(0.17, -0.87));
  E("taps", altern(poL, tpL, 0.5, 0.15), cam("ventre", { y: 0.75 }), { ...M.gain, delt: 0.8 });
  E("pike", ar(piH, piB, 1.1), cam("quatre", { d: 4.2, c: [0, 0.45, 0] }), { delt: 1, tri: 0.8 });
  E(
    "chienTeteBas",
    K([chien, 1, 0.3], [chienP, 1, 0.4], [chien, 1, 0.3], [inverse(chienP), 1, 0.4]),
    cam("quatre", { d: 4.2, c: [0, 0.45, 0] }),
    { isch: 1, mol: 0.9, dos: 0.5 },
  );
  const hi2 = m(mains(poB, paume(0.24, 0.45)), {
      fl: orteils(0.09, -0.83),
      fr: miroirX(orteils(0.09, -0.83)),
      P: [0, 0.25, 0.08],
      u: [0, -0.18, 1],
      f: [0, -1, -0.18],
      cu: [0, 0, 1],
      cf: [0, -1, 0],
      hu: [0, 0.3, 1],
      hf: [0, -1, 0.3],
    }),
    hi3 = m(mains(poH, { ...paume(0.24, 0.45), e: [0.4, 0, -1] }), {
      fl: orteils(0.09, -0.83),
      fr: miroirX(orteils(0.09, -0.83)),
      P: [0, 0.17, 0.09],
      u: [0, 0.5, 0.86],
      f: [0, -0.86, 0.5],
      cu: [0, 0.94, 0.34],
      cf: [0, -0.34, 0.94],
      hu: [0, 1, 0],
      hf: [0, 0, 1],
    });
  const piL = m(mains(piH, { ...piH.hl, p: [0.24, 0.05, 0.45] }), {
    fl: { ...vPi, b: [0.09, 0.012, -0.8] },
    fr: { ...miroirX(vPi), b: [-0.09, 0.012, -0.8] },
    P: [0, 0.72, -0.26],
  });
  E("pompesHindou", K([piL, 1, 0.2], [hi2, 0.8, 0], [hi3, 1, 0.3], [hi2, 0.8, 0]), cam("quatre", { d: 4.3, c: [0, 0.42, -0.05] }), {
    delt: 1,
    pec: 0.9,
    tri: 0.8,
  });
  const spH = m(mains(plB, { ...ab, e: [0.2, 0.3, -1] }), {
    P: [0, 0.35, -0.04],
    u: [0, 0.3, 0.95],
    f: [0, -0.95, 0.3],
    cu: [0, 0.3, 0.95],
    cf: [0, -0.95, 0.3],
    hu: [0, 0.25, 0.97],
    hf: [0, -0.97, 0.25],
  });
  E("sphinx", ar(plB, spH, 1), V, { tri: 1, abdo: 0.7 });
  const ud1 = m(plB, {
      P: [0, 0.33, -0.02],
      u: [0.0, 0.18, 0.98],
      f: [0, -0.98, 0.18],
      cu: [0.0, 0.18, 0.98],
      cf: [0.12, -0.97, 0.18],
      hl: { ...paume(0.22, 0.42) },
    }),
    udH = m(poH, { P: [0, 0.4, -0.03], fl: orteils(0.07, -0.9), fr: miroirX(orteils(0.07, -0.9)) });
  E(
    "upDown",
    K(
      [plB, 0.7, 0.2],
      [ud1, 0.7, 0.1],
      [udH, 0.7, 0.2],
      [inverse(ud1), 0.7, 0.1],
      [plB, 0.7, 0.2],
      [inverse(ud1), 0.7, 0.1],
      [udH, 0.7, 0.2],
      [ud1, 0.7, 0.1],
    ),
    V,
    { abdo: 1, tri: 0.8, delt: 0.6 },
  );
  const plBr = m(plB, { P: [-0.02, 0.27, -0.02], hl: { p: [0.2, 0.36, 0.88], e: [1, -0.3, 0], d: [0, 0.05, 1], n: [-1, 0, 0], c: 10 } });
  E("planchePlusBras", altern(plB, plBr, 0.8, 0.4), V, { ...M.gain, delt: 0.7 });
  E(
    "planchePike",
    ar(
      plB,
      m(plB, {
        P: [0, 0.58, -0.05],
        u: [0, -0.62, 0.8],
        f: [0, -0.8, -0.62],
        cu: [0, -0.68, 0.73],
        cf: [0, -0.73, -0.68],
        hu: [0, -0.75, 0.66],
        hf: [0, -0.66, -0.75],
        fl: { b: [0.07, 0.015, -0.72], d: [0, -0.85, 0.5], n: [0, 0.5, 0.85], k: [0, 0, 1] },
        fr: { b: [-0.07, 0.015, -0.72], d: [0, -0.85, 0.5], n: [0, 0.5, 0.85], k: [0, 0, 1] },
      }),
      1.1,
    ),
    cam("quatre", { d: 4.1 }),
    { abdo: 1, delt: 0.6 },
  );
  const oP = { b: [0.105, 0.02, -0.38], d: [0, -1, 0.05], n: [0, 0.05, 1], t: [0, 0, 1], tn: [0, 1, 0], k: [0, -1, 1] };
  const oursA = pieds(q4, { ...oP }),
    oursB = m(oursA, { P: [0, 0.51, 0], u: [0, 0.06, 1], f: [0, -1, 0.06], cu: [0, 0.06, 1], cf: [0, -1, 0.06] });
  E("ours", K([oursA, 0.8, 0.3], [oursB, 0.8, 2.2]), cam("quatre"), { abdo: 1, quad: 0.8, delt: 0.5 });
  E("plancheJacks", ar(poH, pieds(poH, orteils(0.36, -0.82)), 0.35, 0.05, 0.05), cam("ventre", { y: 0.65, p: 0.34 }), {
    ...M.gain,
    moyf: 0.7,
  });
  const lpf = m(poH, { fl: { a: [0.08, 0.37, -0.79], d: [0, -0.5, -0.87], n: [0, -0.87, 0.5], k: [0, -1, 0] } });
  E("legPullFront", altern(poH, lpf, 0.8, 0.35), V, { ...M.gain, fess: 0.9 });
  const cr = deux(
    {
      P: [0, 0.42, -0.3],
      u: [0, 0.35, 0.94],
      f: [0, -0.94, 0.35],
      cu: [0, 0.22, 0.97],
      cf: [0, -0.97, 0.22],
      hu: [0, 0.4, 0.92],
      hf: [0, -0.92, 0.4],
    },
    { ...paume(0.22, 0.38), e: [0.6, 0, -1] },
    { b: [0.13, 0.015, -0.08], d: [0, -0.6, 0.8], n: [0, 0.8, 0.6], t: [0, 0, 1], tn: [0, 1, 0], k: [0.5, 0.3, 1] },
  );
  E("demiBurpees", K([cr, 0.45, 0.15], [poH, 0.45, 0.15]), V, { abdo: 0.9, quad: 0.8, delt: 0.6 });
  const dB = m(deb({ P: [0, 0.905, -0.15] }, { ...bBas, p: [0.265, 0.875, -0.11] }, pied(0.13, -0.05)), {}),
    saut = monte(deb({ P: [0, 0.95, -0.12] }, bHaut, pointe(0.12, -0.05)), 0.2),
    dBm = deb(
      { P: [0, 0.92, -0.14] },
      { in: "chest", p: [0.62, 0.27, 0.12], e: [0, -0.3, -1], d: [1, 0, 0], n: [0, -1, 0] },
      pointe(0.125, -0.05),
    );
  E(
    "burpees",
    K([dB, 0.6, 0.1], [cr, 0.4, 0.08], [poH, 0.4, 0.15], [cr, 0.45, 0.08], [saut, 0.2, 0.03]).concat(pas(dBm, 0.2)),
    cam("long", { y: 1.0, d: 5.8, c: [0, 0.95, -0.05] }),
    { quad: 1, pec: 0.7, delt: 0.7, abdo: 0.6 },
  );
  const inA = deb({ P: [0, 0.905, -0.6] }, { ...bBas, p: [0.265, 0.875, -0.56] }, pied(0.1, -0.5)),
    inB = deb(
      { P: [0, 0.87, -0.68], ...pen(118, 140, 150) },
      { p: [0.2, 0.06, -0.22], e: [1, 0, 0], d: [0, -0.13, 1], n: [0, -1, -0.13], c: 14 },
      pied(0.1, -0.5),
    );
  const inC = m(piL, { P: [0, 0.72, -0.24] }),
    inM = mains(m(inC, { P: [0, 0.8, -0.42], u: [0, -0.75, 0.66], f: [0, -0.66, -0.75], cu: [0, -0.8, 0.6], cf: [0, -0.6, -0.8] }), {
      ...piH.hl,
      p: [0.22, 0.05, 0.15],
    });
  const pinch = o => m(o, { fl: { ...vPi, b: [0.1, 0.012, -0.6] }, fr: { ...miroirX(vPi), b: [-0.1, 0.012, -0.6] } });
  const inP = m(poH, { P: [0, 0.405, 0.12], fl: orteils(0.07, -0.75), fr: miroirX(orteils(0.07, -0.75)) });
  const inPl = mains(inP, paume(0.24, 0.54));
  E(
    "inchworm",
    K([inA, 1.2, 0.2], [inB, 0.7, 0.1], [pinch(inM), 0.7, 0], [inPl, 0.7, 0.4], [pinch(inM), 0.7, 0], [inB, 1.2, 0.1]),
    cam("long", { y: 1.1, d: 5.4, c: [0, 0.75, -0.1] }),
    { abdo: 1, isch: 0.8, delt: 0.6 },
  );
  // Gainage latéral : corps en ligne, avant-bras droit au sol
  const pl = y => ({
    P: [0.12, 0.25 + y, 0],
    u: [-1, 0.36 - y * 1.6, 0],
    f: [0, 0, 1],
    cu: [-1, 0.36, 0],
    cf: [0, 0, 1],
    hu: [-1, 0.32, 0],
    hf: [0, 0, 1],
    hr: { p: [-0.32, 0.045, 0.24], e: [0, -0.6, -1], d: [0, -0.05, 1], n: [0, -1, 0], c: 12 },
    hl: { in: "bas", p: [0.19, 0.05, 0.03], e: [1, 0, -0.4], d: [-0.3, -0.8, 0.4], n: [-1, 0, 0], c: 0 },
    fr: jc(0.055, 0.93),
    fl: jc(0.13, 0.93),
  });
  E("planteLat", K([pl(-0.045), 0.9, 0.4], [pl(0.06), 0.9, 2.2]), cam("cote", { p: 0.2, c: [0.1, 0.32, 0] }), { obl: 1, moyf: 0.8 });

  // ---- Ventre
  E("superman", ar(suA, suB, 1, 0.2, 1), cam("ventre"), { lomb: 1, fess: 0.9, dos: 0.6 });
  const naG = m(suB, {
    P: [0, 0.105, 0],
    hl: { p: [0.19, 0.5, 1.2] },
    hr: { p: [-0.19, 0.24, 1.2] },
    fr: { a: [-0.1, 0.27, -0.87] },
    fl: { a: [0.1, 0.13, -0.83] },
  });
  E("natation", K([naG, 0.45, 0.03], [inverse(naG), 0.45, 0.03]), cam("ventre"), { lomb: 1, fess: 0.9, dos: 0.6 });
  const tsA = ve(vH, { p: [0.19, 0.27, 1.2], e: [1, 0.2, 0], d: [0, 0, 1], n: [0, -1, 0] }),
    tsB = ve(vLeve, { p: [0.3, 0.26, 0.42], e: [0.4, 0.5, -1], d: [0, 0, 1], n: [0, -1, 0] });
  E("tirageSol", ar(tsA, tsB, 1, 0.15, 0.5), cam("ventre"), { dos: 1, delt: 0.5 });
  const an = a => ve(vH, { p: [0.2 + 0.75 * S(a), 0.25, 0.43 + 0.75 * C(a)], e: [S(a) * 0.2, 0.3, -1], d: [S(a), 0, C(a)], n: [0, -1, 0] });
  E(
    "angesSol",
    K(
      [an(8), 0.6, 0.2],
      [an(50), 0.45],
      [an(95), 0.45],
      [an(135), 0.6],
      [an(165), 0.6, 0.2],
      [an(135), 0.45],
      [an(95), 0.45],
      [an(50), 0.6],
    ).map((c, i) => ({ ...c, lin: i % 4 ? 1 : 0 })),
    cam("ventre", { y: 0.75, p: 0.5 }),
    { dos: 1, delt: 0.8 },
    { opt: { arc: 1 } },
  );
  const yy = y => ve(vH, { p: [0.6, y * 1.4, 1.15], e: [1, 0, -0.4], d: [0.4, 0, 1], n: [-1, 0, 0.4] });
  E("superY", ar(yy(0.14), yy(0.38), 1, 0.2, 0.8), cam("ventre", { y: 0.75, p: 0.36 }), { dos: 1, delt: 0.8 });
  E("cobra", ar(coB, coH(20, 62), 1.8, 0.3, 1.2), cam("ventre", { d: 3.7 }), { abdo: 1, lomb: 0.5 });
  E("stAbdos", ar(coB, coH(20, 62), 1.8, 0.3, 1.8), cam("ventre", { d: 3.7 }), { abdo: 1 });
  E("cygnePrep", ar(coB, coH(8, 36), 1.6, 0.3, 0.8), cam("ventre", { d: 3.7 }), { lomb: 1, dos: 0.7 });
  const bj = m(coH(12, 42), { hl: { ...ab, p: [0.17, 0.045, 0.6] }, hr: miroirX({ ...ab, p: [0.17, 0.045, 0.6] }) }),
    bj2 = z => m(bj, { fl: { a: [0.09, 0.47, -0.42 + z], d: [0, 1, 0.1], n: [0, 0.1, -1], k: [0, -1, -0.3] } });
  E(
    "battementJambe",
    K(
      [bj, 0.6, 0.1],
      [bj2(0.05), 0.25],
      [bj2(-0.08), 0.25],
      [bj2(0.07), 0.6],
      [bj, 0.6, 0.1],
      [inverse(bj2(0.05)), 0.25],
      [inverse(bj2(-0.08)), 0.25],
      [inverse(bj2(0.07)), 0.6],
    ),
    cam("ventre", { d: 3.7 }),
    { isch: 1, fess: 0.7 },
  );

  // ---- Quatre pattes
  E(
    "chatVache",
    ar(
      m(q4, {
        P: [0, 0.465, 0],
        u: [0, -0.3, 0.95],
        f: [0, -0.95, -0.3],
        cu: [0, 0.5, 0.87],
        cf: [0, -0.87, 0.5],
        hu: [0, 0.85, 0.5],
        hf: [0, -0.5, 0.85],
      }),
      m(q4, {
        P: [0, 0.465, 0],
        u: [0, 0.75, 0.66],
        f: [0, -0.66, 0.75],
        cu: [0, -0.4, 0.92],
        cf: [0, -0.92, -0.4],
        hu: [0, -0.9, 0.4],
        hf: [0, -0.4, -0.9],
        hl: { p: [0.19, 0.05, 0.4] },
        hr: { p: [-0.19, 0.05, 0.4] },
      }),
      2,
      0.4,
      0.4,
    ),
    cam("quatre", { y: 1.25 }),
    { lomb: 0.9, abdo: 0.7, dos: 0.6 },
  );
  const bd = m(q4, {
    P: [0.02, 0.465, 0],
    hl: { p: [0.19, 0.58, 0.93], e: [1, -0.3, 0], d: [0, 0, 1], n: [-1, 0, 0], c: 10 },
    fr: { a: [-0.1, 0.5, -0.84], d: [0, -0.6, -0.8], n: [0, -0.8, 0.6], k: [0, -1, 0] },
  });
  E("birdDog", altern(q4, bd, 1.1, 0.8), cam("quatre", { w: 1.5, c: [0, 0.36, 0] }), { lomb: 1, fess: 0.9, delt: 0.5 });
  const ai1 = m(q4, { cf: [1, -0.25, 0], hf: [1, 0.35, 0], hl: { p: [0.03, 1.4, 0.42], e: [0, 0, -1], d: [0, 1, 0], n: [1, 0, 0] } }),
    ai2 = m(q4, {
      P: [0, 0.465, -0.02],
      u: [0, -0.35, 0.94],
      f: [-0.2, -0.93, -0.3],
      cu: [0.02, -0.55, 0.83],
      cf: [-0.85, -0.45, -0.25],
      hu: [-0.1, -0.35, 0.93],
      hf: [-1, -0.2, 0],
      hl: { p: [-0.42, 0.05, 0.22], e: [0, 0.3, 1], d: [-1, 0, -0.1], n: [0, 1, 0] },
      hr: { p: [-0.24, 0.05, 0.6], e: [-1, 0.7, 0] },
    });
  // Le bras descend par le côté, puis passe sous la poitrine
  const aiC = m(q4, {
      cf: [0.6, -0.8, 0.1],
      hf: [0.6, -0.6, 0.2],
      hl: { p: [0.6, 0.72, 0.42], e: [0, 0.2, -1], d: [1, -0.1, 0], n: [-0.1, -1, 0] },
    }),
    aiB = m(q4, {
      cf: [0.05, -1, 0.1],
      hf: [0, -0.95, 0.2],
      hl: { p: [0.3, 0.13, 0.4], e: [1, 0.4, -0.4], d: [-0.4, -0.9, 0], n: [-0.9, 0.4, 0] },
    }),
    aiD = m(q4, {
      P: [0, 0.465, -0.01],
      u: [0, -0.1, 0.99],
      f: [-0.05, -0.99, -0.1],
      cu: [0, -0.2, 0.97],
      cf: [-0.35, -0.9, -0.15],
      hu: [0, -0.15, 0.98],
      hf: [-0.4, -0.85, 0],
      hl: { p: [-0.1, 0.07, 0.3], e: [0.8, 0, 0.8], d: [-1, -0.1, 0], n: [-0.1, 1, 0] },
      hr: { p: [-0.21, 0.05, 0.5], e: [-1, 0.6, 0] },
    });
  E(
    "aiguille",
    [
      { pose: ai1, va: 0.7, tient: 0.6 },
      pas(aiC, 0.6),
      pas(aiB, 0.5),
      pas(aiD, 0.7),
      { pose: ai2, va: 0.7, tient: 1 },
      pas(aiD, 0.5),
      pas(aiB, 0.6),
      pas(aiC, 0.7),
    ],
    cam("quatre", { y: 0.6, d: 4.2, c: [0, 0.45, 0.05] }),
    { dos: 1, obl: 0.7 },
  );
  const fb = (z, y) =>
    m(deux({ P: [0, y, z], ...pen(-2, -6, -6) }, { ...bHaut, p: [0.12, 0.95, 0] }, pied()), {
      fl: { ...pied(0.11, 0.5, 0), k: [0, 0.3, 1] },
      fr: { a: [-0.105, 0.055, -0.62], d: [0, -0.26, -0.97], n: [0, -0.97, 0.26], k: [0, -1, 0.3] },
    });
  E("fenteBasse", ar(fb(0.0, 0.46), fb(0.14, 0.36), 2, 0.3, 1.2), cam("long", { y: 1.05, c: [0, 0.62, 0] }), { quad: 1, fess: 0.4 });
  const pg = (a, b, h) =>
    m(deux({ P: [0, 0.16, -0.05], ...pen(a, b, b) }, h, pied()), {
      fl: { a: [-0.1, 0.055, 0.22], d: [-0.9, -0.1, 0.35], n: [0.2, -0.6, 0.7], k: [1, 0, 0.6] },
      fr: { a: [-0.12, 0.055, -0.89], d: [0, -0.26, -0.97], n: [0, -0.97, 0.26], k: [0, -1, 0] },
    });
  E(
    "pigeon",
    ar(
      pg(24, 20, { p: [0.27, 0.06, 0.34], e: [0.4, 0, -1], d: [0.1, -0.13, 1], n: [0, -1, -0.1], c: 14 }),
      pg(64, 76, { p: [0.17, 0.05, 0.78], e: [1, 0.4, 0], d: [0, 0, 1], n: [0, -1, 0], c: 12 }),
      2,
      0.6,
      1.2,
    ),
    cam("quatre", { y: 0.9, w: 1.4, c: [0, 0.32, -0.05] }),
    { fess: 1, moyf: 0.7 },
  );
  E("stDos", ar(enfant, m(enfant, { P: [0, 0.225, -0.375] }), 2.5), cam("quatre", { c: [0, 0.2, 0.05] }), { dos: 1, lomb: 0.8 });
  const dorsx = x =>
    m(enfant, {
      cu: [x, -0.2, 0.95],
      hu: [x * 1.2, -0.25, 0.95],
      hl: { p: [0.17 + x * 0.75, 0.045, 0.46] },
      hr: { p: [-0.17 + x * 0.95, 0.045, 0.5] },
    });
  E("stDorsaux", ar(enfant, dorsx(0.42), 1.8, 0.3, 1.5), cam("quatre", { y: 0.5, p: 0.5, c: [0, 0.2, 0.05] }), { dos: 1, obl: 0.8 });

  // ---- Dos
  const DO = cam("dos"),
    petit = o => cam("dos", o);
  E("pont", ar(poA, poS, 1.1, 0.2, 0.8), DO, { fess: 1, isch: 0.7 });
  E(
    "enroulementBassin",
    K(
      [poA, 1, 0.3],
      [dos({ P: [0.13, 0.17, 0], u: [-0.75, -0.66, 0], f: [-0.66, 0.75, 0], cu: [-1, 0, 0], cf: [0, 1, 0] }, solH, plie()), 1.2],
      [poS, 1.4, 0.6],
      [dos({ P: [0.13, 0.17, 0], u: [-0.75, -0.66, 0], f: [-0.66, 0.75, 0] }, solH, plie()), 1.1],
    ),
    DO,
    { fess: 1, isch: 0.6, abdo: 0.5 },
  );
  E(
    "basculeBassin",
    ar(m(poA, { u: [-1, 0.16, 0], f: [0.16, 1, 0] }), m(poA, { P: [0.105, 0.118, 0], u: [-1, -0.3, 0], f: [-0.3, 1, 0] }), 1.4, 0.4, 0.6),
    petit({ d: 3.2 }),
    { abdo: 1 },
  );
  const jt = a => tendu(a, -0.1);
  E(
    "pontUneJambe",
    ar(
      m(poA, { fl: { ...jt(28) } }),
      m(poS, { fl: { a: [0.87, 0.77, -0.1], d: [-0.1, 1, 0], n: [-1, -0.1, 0], k: [-0.5, 1, 0] } }),
      1.1,
      0.2,
      0.6,
    ),
    DO,
    { fess: 1, isch: 0.8 },
  );
  const ht = (y, a, b) =>
    dos(
      {
        P: [0.12, y, 0],
        u: [-C(a), S(a), 0],
        f: [S(a), C(a), 0],
        cu: [-C(b), S(b), 0],
        cf: [S(b), C(b), 0],
        hu: [-C(b + 14), S(b + 14), 0],
        hf: [S(b + 14), C(b + 14), 0],
      },
      { in: "bas", p: [0.2, 0.08, 0.08], e: [1, 0, -0.6], d: [-0.6, -0.5, 0.5], n: [-0.6, 0, -0.8] },
      plie(0.58, 0.13),
    );
  E(
    "hipThrust",
    ar(ht(0.2, 38, 40), ht(0.45, 0, 4), 1, 0.2, 0.8),
    petit({ c: [0.05, 0.32, 0] }),
    { fess: 1, isch: 0.6 },
    { obj: [{ t: "boite", p: [-0.47, 0.19, 0], s: [0.36, 0.38, 0.95] }] },
  );
  E("crunch", ar(crA, crB, 0.9), DO, { abdo: 1 });
  E("chestLift", ar(m(crA, roulé(0, 4)), crB, 1.5, 0.3, 0.5), DO, { abdo: 1 });
  const ssF = { p: [0.13, 0.04, 0.11], e: [0, 0.2, 1], d: [1, 0, -0.1], n: [0, -1, 0], c: 10 };
  E(
    "releves",
    ar(dos({ P: [0.1, 0.12, 0] }, ssF, tendu(7, 0.07)), dos({ P: [0.1, 0.12, 0] }, ssF, tendu(84, 0.07)), 1.5),
    petit({ c: [0.15, 0.38, 0] }),
    { abdo: 1 },
  );
  E("velo", alt(m(POSES.crissCross.cles[0].pose, { fl: tendu(16, -0.09) }), 0.6, 0.05), DO, { obl: 1, abdo: 0.9 });
  E("crissCross", POSES.crissCross.cles, DO, { obl: 1, abdo: 0.9 });
  const auPlaf = { p: [-0.33, 0.6, 0.18], e: [0, 0, 1], d: [0, 1, 0], n: [0, 0, -1] },
    dbA = dos({}, auPlaf, table()),
    dbB = m(dbA, { hr: { p: [-1.2, 0.22, 0.19], d: [-1, 0.2, 0], n: [0, 0, -1] }, fl: tendu(8, -0.1) });
  E(
    "deadBug",
    K([dbA, 1.1, 0.15], [dbB, 1.1, 0.3], [dbA, 1.1, 0.15], [invZ(dbB), 1.1, 0.3]),
    petit({ w: 1.6, c: [0.08, 0.3, 0] }),
    M.gain,
    { opt: { arc: 1 } },
  );
  const holl = (a, b) =>
    dos({ ...roulé(20, 28) }, { p: [-1.15, a + 0.16, 0.19], e: [0, 0, 1], d: [-0.95, 0.35, 0], n: [0, 0, -1] }, pointé(b));
  E("hollow", ar(holl(0.42, 14), holl(0.43, 16), 1.6), petit({ w: 1.7, c: [0.08, 0.26, 0] }), { abdo: 1 });
  E(
    "toeTaps",
    altZ(dos({}, solH, table()), { fr: { a: [0.62, 0.17, 0.1], d: [0.85, -0.5, 0], n: [0.5, 0.85, 0], k: [-0.4, 1, 0] } }, 0.9, 0.15),
    DO,
    { abdo: 1 },
  );
  function altZ(a, o, va, t) {
    const b = m(a, o);
    return K([a, va, 0.1], [b, va, t], [a, va, 0.1], [invZ(b), va, t]);
  }
  E(
    "cercleJambe",
    tour(8, 3, a => {
      const r = 0.24,
        x = 0.1 + r * Math.cos(a),
        z = 0.1 + r * Math.sin(a);
      return m(dos({}, solH, tendu(0)), {
        fr: {
          a: [x, 0.1 + Math.sqrt(0.846 ** 2 - (x - 0.1) ** 2 - (z - 0.1) ** 2), z],
          d: [0.35, 1, 0.1],
          n: [-1, 0.35, 0],
          k: [-1, 0, 0],
        },
      });
    }),
    petit({ c: [0.15, 0.42, 0] }),
    { abdo: 0.8, quad: 0.7, add: 0.6 },
  );
  // Bas du dos au sol, épaules décollées ; genou au-dessus de la poitrine, tibia à l'horizontale
  const rePil = roulé(24, 40),
    genouP = (z = 0.09) => ({ a: [0.36, 0.46, z], d: [1, 0.12, 0], n: [-0.12, 1, 0], k: [-1, 0.6, 0] }),
    mainTib = { p: [0.1, 0.535, 0.155], e: [0, -0.3, 1], d: [0.75, -0.1, -0.65], n: [-0.1, -1, -0.1], c: 30 };
  const ejA = m(dos({ ...rePil }, mainTib, genouP()), {
    fl: pointé(28, -0.08),
    hl: { p: [-0.02, 0.51, 0.0], e: [0, -0.3, -1], d: [0.6, 0.1, 0.75], n: [0.1, -1, 0], c: 22 },
  });
  // Au changement de jambe, les mains passent au-dessus des genoux
  const ejM = m(dos({ ...rePil }, { ...mainTib, p: [0.05, 0.63, 0.12] }, { ...genouP(), a: [0.5, 0.5, 0.09] }), {});
  E(
    "etirementJambe",
    [{ pose: ejA, va: 0.4, tient: 0.45 }, pas(ejM, 0.4), { pose: invZ(ejA), va: 0.4, tient: 0.45 }, pas(ejM, 0.4)],
    petit({ y: 0.25, p: 0.2, c: [0.15, 0.3, 0] }),
    { abdo: 1 },
    { opt: { mains: 1 } },
  );
  const edA = dos({ ...rePil }, { ...mainTib, p: [0.1, 0.53, 0.18], e: [0, 0, 1] }, genouP(0.08)),
    edB = dos({ ...rePil }, { p: [-0.72, 0.62, 0.2], e: [0, 0.2, 1], d: [-0.8, 0.6, 0], n: [0.6, 0.8, 0] }, pointé(38)),
    edC = dos({ ...rePil }, { p: [-0.38, 0.4, 0.75], e: [-0.6, -0.6, 0.2], d: [0.1, 0.2, 1], n: [1, 0.3, 0] }, pointé(40)),
    edD = dos(
      { ...rePil },
      { p: [0.12, 0.36, 0.4], e: [-0.4, -0.4, 1], d: [0.9, 0.2, -0.1], n: [0, 0.1, -1] },
      { ...genouP(0.08), a: [0.55, 0.52, 0.08], d: [0.85, 0.5, 0], n: [-0.5, 0.85, 0] },
    );
  E(
    "etirementDouble",
    K([edA, 1, 0.4], [edB, 0.6, 0.6], [edC, 0.6], [edD, 0.6]),
    petit({ y: 0.3, p: 0.24, c: [0.12, 0.33, 0] }),
    { abdo: 1 },
    { opt: { arc: 1, mains: 1 } },
  );
  const cis = m(
    dos({ ...roulé(32, 44) }, { p: [0.02, 0.66, 0.15], e: [0, -0.3, 1], d: [0.3, 0.7, -0.4], n: [0.6, 0, -0.6], c: -20 }, pointé(96)),
    { hl: { p: [0.02, 0.62, 0.02], e: [0, -0.2, -1], d: [0.3, 0.7, 0.4], n: [0.6, 0, 0.6], c: -20 }, fl: pointé(32, -0.07) },
  );
  E("ciseaux", alt(cis, 0.7, 0.25), petit({ c: [0.15, 0.4, 0] }), { abdo: 1, isch: 0.6 });
  const ce = y => dos({ ...roulé(30, 40) }, { p: [0.2, y, 0.25], e: [0, 0.3, 1], d: [1, 0, 0], n: [0, -1, 0] }, pointé(44));
  E("cent", ar(ce(0.17), ce(0.27), 0.22, 0, 0), petit({ c: [0.12, 0.3, 0] }), { abdo: 1 });
  const ro0 = dos({}, { p: [-1.03, 0.09, 0.19], e: [0, 0, 1], d: [-1, 0, 0], n: [0, 1, 0] }, tendu(0, 0.08)),
    ro1 = dos(
      { ...roulé(38, 52), u: [-1, 0.1, 0], f: [0.1, 1, 0] },
      { p: [0.13, 0.55, 0.18], e: [0, 0, 1], d: [1, 0.1, 0], n: [0, -1, 0] },
      tendu(0, 0.08),
    ),
    ro2 = dos(
      { u: [-0.25, 1, 0], f: [1, 0.25, 0], cu: [0.35, 0.94, 0], cf: [0.94, -0.35, 0], hu: [0.6, 0.8, 0], hf: [0.8, -0.6, 0] },
      { p: [0.68, 0.5, 0.18], e: [0, 0, 1], d: [1, 0, 0], n: [0, -1, 0] },
      tendu(0, 0.08),
    ),
    ro3 = m(ro2, {
      u: [0.35, 0.94, 0],
      f: [0.94, -0.35, 0],
      cu: [0.92, 0.4, 0],
      cf: [0.4, -0.92, 0],
      hu: [0.95, 0, 0],
      hf: [0, -1, 0],
      hr: { p: [0.98, 0.24, 0.18] },
      hl: { p: [0.98, 0.24, -0.18] },
    });
  E("roule", K([ro0, 1, 0.3], [ro1, 0.8], [ro2, 0.9], [ro3, 0.9, 0.4], [ro2, 0.8], [ro1, 1]), petit({ w: 1.7, c: [0.05, 0.35, 0] }), {
    abdo: 1,
  });
  const te0 = m(ro0, { fr: pointé(28, 0.06), fl: pointé(28, -0.06) }),
    te1 = dos(
      { u: [-0.72, 0.7, 0], f: [0.7, 0.72, 0], cu: [-0.6, 0.8, 0], cf: [0.8, 0.6, 0], hu: [-0.5, 0.86, 0], hf: [0.86, 0.5, 0] },
      { p: [0.23, 0.68, 0.18], e: [0, 0, 1], d: [0.85, 0.5, 0], n: [0.5, -0.85, 0] },
      pointé(46, 0.06),
    );
  E("teaser", ar(te0, te1, 1.6, 0.3, 0.8), petit({ w: 1.7, c: [0.08, 0.38, 0] }), { abdo: 1, quad: 0.6 });
  const bo = (x, y, a) => {
    const ro = p => {
        const dx = p[0],
          dy = p[1];
        return [x + dx * C(a) + dy * S(a), y - dx * S(a) + dy * C(a), p[2]];
      },
      rd = p => [p[0] * C(a) + p[1] * S(a), -p[0] * S(a) + p[1] * C(a), p[2]];
    return dos(
      {
        P: [x, y, 0],
        u: rd([-0.45, 0.9, 0]),
        f: rd([0.9, 0.45, 0]),
        cu: rd([0.35, 0.94, 0]),
        cf: rd([0.94, -0.35, 0]),
        hu: rd([0.7, 0.7, 0]),
        hf: rd([0.7, -0.7, 0]),
      },
      { p: ro([0.36, 0.14, 0.13]), e: [0, 0, 1], d: rd([0.4, -0.8, -0.4]), n: rd([-0.9, -0.3, 0]), c: -15 },
      { a: ro([0.27, 0.06, 0.08]), d: rd([0.85, -0.5, 0]), n: rd([0.5, 0.85, 0]), k: rd([0.4, 1, 0.1]) },
    );
  };
  E(
    "rouleBalle",
    K([bo(0.12, 0.13, 6), 0.45, 0.35], [bo(-0.13, 0.085, -45), 0.4], [bo(-0.32, 0.13, -92), 0.45, 0.05], [bo(-0.13, 0.085, -45), 0.45]).map(
      (c, i) => ({ ...c, lin: i === 1 || i === 3 ? 1 : 0 }),
    ),
    petit({ c: [-0.05, 0.34, 0] }),
    { abdo: 1 },
  );
  const resp = (y, a) =>
    dos(
      { P: [0.1, 0.105, 0], cu: [-1, y, 0], cf: [y, 1, 0] },
      { p: [0.12, 0.045, 0.32], e: [0, 0.2, 1], d: [1, 0, 0.1], n: [0, 1, 0], c: -12 },
      a,
    );
  const rel = { ...tendu(0, 0.14), d: [0.6, 0.8, 0.5], n: [-0.8, 0.6, 0] };
  E("respiration", K([resp(0, rel), 4, 0], [resp(0.07, rel), 6, 0]), DO, {});
  const rl = y =>
    dos(
      { cu: [-1, y, 0], cf: [y, 1, 0] },
      { in: "chest", p: [0.13 + y * 0.25, -0.06, 0.1], e: [1, -0.1, -0.3], d: [-0.85, -0.2, 0.25], n: [-0.3, 0, -1], c: 0 },
      plie(),
    );
  E("respLaterale", ar(rl(0), rl(0.07), 3, 0.2, 0.2, 4), petit({ d: 3.2 }), { obl: 0.6 });
  const fl4 = d =>
    m(dos({ ...roulé(4, 6) }, { p: [0.12 - d, 0.52, 0.02], e: [0, 0, 1], d: [0.3, 0.2, -1], n: [-1, 0, 0], c: -30 }, table()), {
      hl: { p: [0.12 - d, 0.52, -0.22], e: [0, 0, -1], d: [0.3, 0.2, 0.9], n: [-1, 0, 0], c: -30 },
      fl: { a: [0.42 - d, 0.55, -0.12], d: [0.6, 0.8, 0], n: [-0.8, 0.6, 0], k: [-0.7, 1, 0] },
      fr: { a: [0.2 - d, 0.6, -0.12], d: [0.4, 0.5, -0.7], n: [0.4, 0.4, 0.8], k: [0, 0.5, 1] },
    });
  E("stFessier", ar(fl4(0), fl4(0.06), 1.8, 0.3, 1), petit({ d: 3.4 }), { fess: 1, moyf: 0.8 });
  const cx = { p: [-0.34, 0.045, 0.69], e: [0, -0.2, 0], d: [0, 0, 1], n: [0, 1, 0], c: 0 },
    to = s => dos({ u: [-1, 0, 0], f: [0, 1 - Math.abs(s) * 0.75, s], hf: [0, 1, -s * 1.6] }, cx, plie()),
    toP = s =>
      m(to(s), {
        fr: {
          a: [0.42, 0.069 + (s < 0 ? 0.09 : 0), 0.1 + s * 0.42],
          d: [1, 0, 0.1],
          n: [0, 1 - Math.abs(s) * 0.8, s],
          k: [-0.1, 0.18, s * 1.5],
        },
        fl: {
          a: [0.42, 0.069 + (s > 0 ? 0.09 : 0), -0.1 + s * 0.42],
          d: [1, 0, 0.1],
          n: [0, 1 - Math.abs(s) * 0.8, s],
          k: [-0.1, 0.18, s * 1.5],
        },
      });
  E("torsion", K([to(0), 1.8, 0.3], [toP(0.8), 1.8, 1.4]), petit({ p: 0.5, w: 1.5, y: 0.5 }), { obl: 1, lomb: 0.8 });
  const fpB = { p: [-0.24, 0.35, 0.36], e: [0.3, -1, 0.4], d: [0, 1, 0], n: [1, 0, 0], c: POING };
  E(
    "floorPress",
    ar(dos({}, fpB, plie()), dos({}, { ...fpB, p: [-0.33, 0.6, 0.2], e: [0.3, 0, 1] }, plie()), 1),
    DO,
    { pec: 1, tri: 0.9 },
    { obj: haltD },
  );

  // ---- Assis
  const di = (y, z) =>
    deux(
      { P: [0, y, z], ...pen(4, 2, 0) },
      { p: [0.22, 0.49, -0.2], e: [0.25, 0.3, -1], d: [0, -0.15, 1], n: [0, -1, -0.1], c: -15 },
      { a: [0.11, 0.069, 0.5], d: [0, 0.1, 1], n: [0, 1, -0.1], k: [0, 1, 0.1] },
    );
  E(
    "dips",
    ar(di(0.5, -0.05), di(0.27, -0.03), 1),
    cam("assis", { y: 1.05, d: 4.4, c: [0, 0.5, 0] }),
    { tri: 1, delt: 0.6, pec: 0.5 },
    { obj: [chaise(0, -0.4)] },
  );
  // Bras tendus : épaules au-dessus des mains. En bas : coudes pliés à angle droit, pointés vers l'arrière
  const ds = (y, a) =>
    deux(
      { P: [0, y, -0.02], ...pen(-a, -a + 4, -a + 28) },
      { p: [0.21, 0.055, -0.31], e: [0.12, 0.15, -1], d: [0, -0.13, 1], n: [0, -1, -0.13], c: 14 },
      pied(0.12, 0.62, 0),
    );
  E("dipsSol", ar(ds(0.22, 41), ds(0.115, 50), 1, 0.3, 0.3), cam("assis", { y: 1.25, p: 0.16, d: 3.9 }), { tri: 1, delt: 0.5 });
  const rt = s =>
    m(
      as({ P: [0, 0.115, -0.22], ...pen(-32, -24, -6), cf: [s * 0.9, 0.35, 0.9], cu: [0, 0.92, -0.42], hf: [s * 0.6, 0.05, 1] }, bDevant, {
        a: [0.1, 0.069, 0.33],
        d: [0, 0, 1],
        n: [0, 1, 0],
        k: [0, 1, 0],
      }),
      {
        hl: {
          in: "chest",
          p: [0.16 * s + 0.045, 0.14 - Math.abs(s) * 0.12, 0.42 - Math.abs(s) * 0.03],
          e: [1, -0.7, -0.2],
          d: [0, -0.75, 0.65],
          n: [-1, 0, 0],
          c: POING,
        },
        hr: {
          in: "chest",
          p: [0.16 * s - 0.045, 0.14 - Math.abs(s) * 0.12, 0.42 - Math.abs(s) * 0.03],
          e: [-1, -0.7, -0.2],
          d: [0, -0.75, 0.65],
          n: [1, 0, 0],
          c: POING,
        },
      },
    );
  E(
    "russianTwist",
    [{ pose: rt(1), va: 0.45, tient: 0.2 }, pas(rt(0), 0.45), { pose: rt(-1), va: 0.45, tient: 0.2 }, pas(rt(0), 0.45)],
    cam("assis", { y: 0.6, d: 3.6 }),
    { obl: 1, abdo: 0.8 },
    { obj: kb2 },
  );
  const pa = a =>
    as(
      { P: [0, 0.115, -0.12], ...pen(a, a + 4, a) },
      { p: [0.06, 0.1, 0.25], e: [1, 0, 0], d: [-0.3, -0.3, 0.7], n: [-0.6, 0, -0.6], c: -20 },
      { a: [0.05, 0.065, 0.24], d: [0.12, 0, 1], n: [1, 0.3, -0.1], k: [1, 0.35, 0.5] },
    );
  E("papillon", ar(pa(8), pa(26), 2, 0.4, 1), cam("assis", { y: 0.5, d: 3.4, c: [0, 0.36, 0.05] }), { add: 1 });
  const jE = jT(0.2, 0.5);
  E(
    "spineStretch",
    ar(
      as({ hf: [0, 0, 1] }, { in: "chest", p: [0.18, 0.21, 0.51], e: [0.6, -0.4, 0], d: [0, 0, 1], n: [0, -1, 0] }, jE),
      as(pen(22, 74, 105), { p: [0.17, 0.2, 0.56], e: [1, 0.2, 0], d: [0, -0.1, 1], n: [0, -1, 0] }, jE),
      1.6,
      0.3,
      0.7,
    ),
    cam("assis", { y: 1.05 }),
    { dos: 0.8, lomb: 0.9, isch: 0.6 },
  );
  const jS = jT(0.42, 0.42),
    sc0 = as({}, croix, jS),
    sc1 = m(as({ cu: [0.12, 1, 0.05], cf: [0.75, 0, 0.66], hf: [0.8, 0, 0.6] }, croix, jS), {}),
    sc2 = m(sc1, {
      u: [0.12, 0.93, 0.33],
      f: [0.1, -0.33, 0.93],
      cu: [0.5, 0.36, 0.78],
      cf: [0.72, -0.68, -0.1],
      hu: [0.55, 0.05, 0.85],
      hf: [0.5, -0.86, 0],
      hr: { in: undefined, p: [0.46, 0.2, 0.47], e: [-0.6, 0.3, 0.6], d: [0.3, -0.2, 1], n: [0, -1, 0] },
      hl: { in: undefined, p: [0.42, 0.62, -0.42], e: [0, 0.5, 0], d: [0.4, 0.2, -0.9], n: [0, 1, 0] },
    });
  for (const p of [sc0, sc1]) for (const h of ["hl", "hr"]) p[h] = monde(p, h);
  function monde(p, h) {
    const q = p[h];
    if (!q.in) return q;
    const u = p.cu,
      l = Math.hypot(...u),
      Y = u.map(x => x / l),
      f = p.cf,
      dt = f[0] * Y[0] + f[1] * Y[1] + f[2] * Y[2],
      Z0 = f.map((x, i) => x - Y[i] * dt),
      lz = Math.hypot(...Z0),
      Z = Z0.map(x => x / lz),
      X = [Y[1] * Z[2] - Y[2] * Z[1], Y[2] * Z[0] - Y[0] * Z[2], Y[0] * Z[1] - Y[1] * Z[0]],
      w = a => [0, 1, 2].map(i => X[i] * a[0] + Y[i] * a[1] + Z[i] * a[2]);
    const O = [p.P[0], p.P[1] + 0.21, p.P[2]];
    return { p: w(q.p).map((x, i) => x + O[i]), e: w(q.e), d: w(q.d), n: w(q.n), c: q.c };
  }
  for (const h of ["hl", "hr"]) delete sc2[h].in;
  E(
    "scie",
    K(
      [sc0, 0.9, 0.1],
      [sc1, 0.9, 0.1],
      [sc2, 1.1, 0.4],
      [sc1, 0.9],
      [sc0, 0.9, 0.1],
      [inverse(sc1), 0.9, 0.1],
      [inverse(sc2), 1.1, 0.4],
      [inverse(sc1), 0.9],
    ),
    cam("assis", { y: 0.6, p: 0.3 }),
    { obl: 1, dos: 0.7, isch: 0.6 },
    { opt: { arc: 1 } },
  );
  E("spineTwist", POSES.spineTwist.cles, cam("assis", { y: 0.75, w: 1.3, p: 0.3 }), { obl: 1, lomb: 0.7, dos: 0.4 });
  const siF = {
    fl: { a: [-0.28, 0.06, -0.06], d: [-0.9, -0.1, -0.4], n: [-0.4, -0.3, 0.9], k: [0.5, 0, 1] },
    fr: { a: [-0.42, 0.06, -0.28], d: [-0.6, -0.1, -0.8], n: [-0.8, -0.3, 0.6], k: [-0.35, 0, 1] },
  };
  const si = (s, o) =>
    m(deux({ P: [0.02, 0.14, -0.12], ...pen(0), u: [0.1, 1, 0], cu: [0.6 * s, 0.85, 0], hu: [0.75 * s, 0.7, 0] }, bBas, pied()), {
      ...siF,
      ...o,
    });
  const siA = si(0.95, {
      hl: { p: [0.62, 0.06, 0.0], e: [0.6, 0.6, -0.6], d: [1, -0.1, 0.2], n: [0, -1, 0], c: 14 },
      hr: { p: [0.42, 0.9, 0], e: [-0.4, 1, 0], d: [1, 0.2, 0], n: [0, -1, 0] },
    }),
    siB = si(-0.5, {
      hr: { p: [-0.42, 0.13, 0.12], e: [-1, 0.4, -0.3], d: [-0.2, -0.8, 0.4], n: [0.5, -0.6, 0], c: -10 },
      hl: { p: [-0.18, 1.02, 0], e: [0.4, 1, 0], d: [-1, 0.2, 0], n: [0, -1, 0] },
    });
  E("sirene", ar(siB, siA, 1.8, 0.6, 0.9), cam("assis", { y: 0.25, p: 0.2, d: 4, c: [0.05, 0.48, 0] }), { obl: 1, dos: 0.6 });

  // ---- Sur le côté
  E(
    "jambeLat",
    ar(jl, m(jl, { fl: { a: [0.76, 0.62, 0], d: [0.75, 0.6, 0.35], n: [-0.3, 0, 1], k: [0, 0, 1] } }), 1.1),
    cam("cote", { p: 0.24, c: [0.1, 0.32, 0.05] }),
    { moyf: 1, fess: 0.5 },
  );
  E("coquillage", POSES.coquillage.cles, cam("cote", { p: 0.62, c: [-0.05, 0.18, 0.05] }), { moyf: 1, fess: 0.8 });
  const skb = (x, z) => m(jl, { fr: jc(0.06, 0.92, 0.17), fl: { a: [x, 0.3, z], d: [1, 0, 0.35], n: [-0.35, 0, 1], k: [0, 0, 1] } });
  E(
    "sideKick",
    K([skb(0.7, 0.58), 0.25], [skb(0.77, 0.47), 0.25], [skb(0.66, 0.62), 0.9, 0.1], [skb(0.88, -0.28), 0.9, 0.2]),
    cam("cote", { p: 0.5, c: [0.1, 0.25, 0.1] }),
    { moyf: 0.9, fess: 1, quad: 0.5 },
  );
  L.jacks.opt = { arc: 1 };
  L.squatSaute.opt = { arc: 1 };
  L.burpees.opt = { arc: 1 };
  L.elevLat.opt = { arc: 1 };
  L.developpeEpaules.opt = { arc: 1 };
  L.pressKb.opt = { arc: 1 };
  L.thruster.opt = { arc: 1 };
  L.superman.opt = { arc: 1 };
  L.sirene.opt = { arc: 1 };
  L.roule.opt = { arc: 1 };
  L.teaser.opt = { arc: 1 };
  L.tractions.opt = { mains: 1 };
  L.genouxSuspendu.opt = { mains: 1 };
  L.rowingInverse.opt = { mains: 1 };
  L.stMollets.opt = { mains: 1 };
  L.stBiceps.opt = { mains: 1 };
  L.chaise.opt = { mains: 1 };
  for (const k of ["stepUp", "pompesPieds"]) L[k].opt = { pieds: 1 };
  return L;
})();
