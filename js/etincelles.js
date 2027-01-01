// Gerbes d'étincelles : chaque grain a sa vitesse, freine dans l'air, retombe, rebondit au sol et refroidit du blanc au rouge.
const Etincelles = (() => {
  // Couleurs d'un métal chaud, de la plus chaude à la plus froide
  const TEMP = ["#fffdf2", "#fff0b8", "#ffd66b", "#ffae35", "#ff7d1c", "#d9480f", "#8a2408"];
  const entre = (a, b) => a + Math.random() * (b - a);
  function creer(c) {
    const x = c.getContext("2d");
    let L = 0,
      H = 0,
      G = [],
      reste = 0;
    const grain = (px, py, vx, vy, vie, e) =>
      G.push({ x: px, y: py, px, py, vx, vy, age: 0, vie, e, clat: e > 0.7 && Math.random() < 0.16 });
    const taille = () => {
      const d = Math.min(2, devicePixelRatio || 1);
      L = c.clientWidth || c.width / d;
      H = c.clientHeight || c.height / d;
      c.width = L * d;
      c.height = H * d;
      x.setTransform(d, 0, 0, d, 0, 0);
    };
    const sol = () => H * 0.9,
      buses = () => [L / 2 - Math.min(L * 0.36, H * 0.52), L / 2 + Math.min(L * 0.36, H * 0.52)];
    // force : 0 à 1, l'ouverture de la gerbe
    function emettre(dt, force) {
      reste += dt * 420 * force;
      while (reste > 1) {
        reste--;
        buses().forEach((b, i) => {
          const a = (Math.random() + Math.random() - 1) * 0.34 + (i ? -0.1 : 0.1),
            v = H * entre(1.1, 2.7) * (0.55 + 0.45 * force);
          grain(b + entre(-2, 2), sol() - 4, Math.sin(a) * v, -Math.cos(a) * v, entre(0.45, 1.5), entre(0.5, 1.25));
        });
      }
    }
    function bouger(dt) {
      const s = sol(),
        frein = Math.exp(-1.5 * dt);
      for (const g of G) {
        g.age += dt;
        g.px = g.x;
        g.py = g.y;
        g.vx = g.vx * frein + entre(-1, 1) * 260 * dt;
        g.vy = g.vy * frein + H * 1.9 * dt;
        g.x += g.vx * dt;
        g.y += g.vy * dt;
        if (g.y > s && g.vy > 0) {
          g.y = s - (g.y - s) * 0.3;
          g.vy *= -entre(0.2, 0.42);
          g.vx *= entre(0.5, 0.9);
          g.vie -= 0.12;
        }
        // Certains grains éclatent en vol, comme le fer d'un cierge magique
        if (g.clat && g.age > g.vie * 0.6) {
          g.clat = false;
          g.age = g.vie;
          for (let k = 0; k < 5; k++) {
            const a = entre(0, 6.28),
              v = H * entre(0.12, 0.34);
            grain(g.x, g.y, g.vx * 0.3 + Math.cos(a) * v, g.vy * 0.3 + Math.sin(a) * v, entre(0.14, 0.34), 0.5);
          }
        }
      }
      G = G.filter(g => g.age < g.vie);
    }
    function dessiner(force, t) {
      x.clearRect(0, 0, L, H);
      x.globalCompositeOperation = "lighter";
      x.lineCap = "round";
      if (force > 0)
        for (const b of buses()) {
          const r = H * 0.3 * force * (0.9 + 0.1 * Math.sin(t * 47) * Math.sin(t * 31)),
            d = x.createRadialGradient(b, sol() - 5, 0, b, sol() - 5, r);
          d.addColorStop(0, "rgba(255,236,180,.95)");
          d.addColorStop(0.09, "rgba(255,190,90,.5)");
          d.addColorStop(0.4, "rgba(255,120,30,.13)");
          d.addColorStop(1, "rgba(255,90,10,0)");
          x.fillStyle = d;
          x.fillRect(b - r, sol() - 5 - r, r * 2, r * 2);
        }
      const par = TEMP.map(() => []);
      for (const g of G) par[Math.min(6, Math.floor((g.age / g.vie) * 7))].push(g);
      // Deux passages : une lueur large et faible, puis le trait vif
      for (const [larg, op] of [
        [5, 0.13],
        [1.25, 1],
      ])
        par.forEach((l, i) => {
          if (!l.length) return;
          x.strokeStyle = TEMP[i];
          x.globalAlpha = op * (i > 4 ? 0.7 : 1);
          for (const fin of [false, true]) {
            x.lineWidth = larg * (fin ? 0.7 : 1.15);
            x.beginPath();
            for (const g of l) {
              if (g.e < 0.8 !== fin) continue;
              // Traînée : la distance parcourue pendant la pose d'une photo
              const q = 0.03 * (1 - 0.5 * (g.age / g.vie));
              x.moveTo(g.x, g.y);
              x.lineTo(g.x - g.vx * q - 0.1, g.y - g.vy * q);
            }
            x.stroke();
          }
        });
      x.globalAlpha = 1;
    }
    return {
      // duree : temps d'ouverture de la gerbe, en secondes
      jouer(duree) {
        taille();
        let t0 = 0,
          t1 = 0;
        const pas = t => {
          if (!c.isConnected) return;
          t /= 1000;
          t0 ||= t;
          const dt = Math.min(0.034, t - (t1 || t));
          t1 = t;
          const a = t - t0,
            f = Math.min(1, a / 0.12) * Math.max(0, Math.min(1, (duree - a) / 0.5));
          emettre(dt, f);
          bouger(dt);
          dessiner(f, t);
          if (a < duree || G.length) requestAnimationFrame(pas);
          else c.remove();
        };
        requestAnimationFrame(pas);
      },
      photo() {
        taille();
        for (let i = 0; i < 45; i++) {
          emettre(0.02, 1);
          bouger(0.02);
        }
        dessiner(1, 1);
      },
    };
  }
  return { creer };
})();
