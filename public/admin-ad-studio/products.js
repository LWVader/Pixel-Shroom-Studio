/* Beveled photo cube and mitered gallery frame with perspective-correct image tiles. */
const Product3D = (() => {
  let surfaces = [],
    cache = new Map();
  function face(points, normal, color, texture = null, metal = 0) {
    surfaces.push({ points, normal, color, texture, metal });
  }
  function slab(w, h, d, z, color) {
    const x = w / 2,
      y = h / 2,
      a = z - d / 2,
      b = z + d / 2;
    face(
      [
        [-x, -y, b],
        [x, -y, b],
        [x, y, b],
        [-x, y, b],
      ],
      [0, 0, 1],
      color,
    );
    face(
      [
        [x, -y, a],
        [-x, -y, a],
        [-x, y, a],
        [x, y, a],
      ],
      [0, 0, -1],
      color,
    );
    face(
      [
        [x, -y, b],
        [x, -y, a],
        [x, y, a],
        [x, y, b],
      ],
      [1, 0, 0],
      color,
    );
    face(
      [
        [-x, -y, a],
        [-x, -y, b],
        [-x, y, b],
        [-x, y, a],
      ],
      [-1, 0, 0],
      color,
    );
    face(
      [
        [-x, -y, a],
        [x, -y, a],
        [x, -y, b],
        [-x, -y, b],
      ],
      [0, -1, 0],
      color,
    );
    face(
      [
        [-x, y, b],
        [x, y, b],
        [x, y, a],
        [-x, y, a],
      ],
      [0, 1, 0],
      color,
    );
  }
  function ring(ow, oh, iw, ih, z1, z2, color, metal) {
    const o = [
        [-ow / 2, -oh / 2, z1],
        [ow / 2, -oh / 2, z1],
        [ow / 2, oh / 2, z1],
        [-ow / 2, oh / 2, z1],
      ],
      i = [
        [-iw / 2, -ih / 2, z2],
        [iw / 2, -ih / 2, z2],
        [iw / 2, ih / 2, z2],
        [-iw / 2, ih / 2, z2],
      ];
    for (let k = 0; k < 4; k++) {
      const n = [0, 0, 1];
      let q = (k + 1) % 4;
      face([o[k], o[q], i[q], i[k]], n, color, null, metal);
    }
  }
  function imageTile(img, fit, bg, ratio = 1) {
    const key = (img ? img.src : "default") + fit + bg + ratio;
    if (cache.has(key)) return cache.get(key);
    const c = document.createElement("canvas");
    c.width = 512;
    c.height = Math.round(512 / ratio);
    const x = c.getContext("2d");
    x.fillStyle = bg;
    x.fillRect(0, 0, 512, c.height);
    if (img && img.complete && img.naturalWidth) {
      const w = img.naturalWidth,
        h = img.naturalHeight,
        k = fit === "contain" ? Math.min(512 / w, c.height / h) : Math.max(512 / w, c.height / h);
      x.drawImage(img, (512 - w * k) / 2, (c.height - h * k) / 2, w * k, h * k);
    } else {
      x.scale(1, c.height / 512);
      let g = x.createLinearGradient(0, 0, 512, 512);
      g.addColorStop(0, "#192e42");
      g.addColorStop(0.5, "#7161a0");
      g.addColorStop(1, "#9dd08c");
      x.fillStyle = g;
      x.fillRect(0, 0, 512, 512);
      x.fillStyle = "#fbeacb";
      x.beginPath();
      x.arc(280, 150, 80, 0, Math.PI * 2);
      x.fill();
      for (let i = 0; i < 6; i++) {
        x.fillStyle = ["#182c34", "#284447", "#3a5951"][i % 3];
        x.beginPath();
        x.moveTo(-80, 512);
        for (let j = 0; j < 9; j++) x.lineTo(j * 80, 290 + i * 28 + Math.sin(j * 2 + i) * 50);
        x.lineTo(580, 512);
        x.fill();
      }
    }
    if (cache.size > 18) cache.clear();
    cache.set(key, c);
    return c;
  }
  function tri(ctx, img, src, dst) {
    const [a, b, c] = src,
      [p, q, r] = dst,
      det = (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    if (Math.abs(det) < 0.00001) return;
    const A = ((q[0] - p[0]) * (c[1] - a[1]) - (r[0] - p[0]) * (b[1] - a[1])) / det,
      B = ((q[1] - p[1]) * (c[1] - a[1]) - (r[1] - p[1]) * (b[1] - a[1])) / det,
      C = ((r[0] - p[0]) * (b[0] - a[0]) - (q[0] - p[0]) * (c[0] - a[0])) / det,
      D = ((r[1] - p[1]) * (b[0] - a[0]) - (q[1] - p[1]) * (c[0] - a[0])) / det;
    ctx.save();
    ctx.beginPath();
    const mx = dst.reduce((n, v) => n + v[0], 0) / 3,
      my = dst.reduce((n, v) => n + v[1], 0) / 3;
    dst.forEach((v, i) => {
      const k = 1 + 0.7 / (Math.hypot(v[0] - mx, v[1] - my) || 1),
        p = [mx + (v[0] - mx) * k, my + (v[1] - my) * k];
      i ? ctx.lineTo(...p) : ctx.moveTo(...p);
    });
    ctx.closePath();
    ctx.clip();
    ctx.transform(A, B, C, D, p[0] - A * a[0] - C * a[1], p[1] - B * a[0] - D * a[1]);
    ctx.drawImage(img, 0, 0);
    ctx.restore();
  }
  function shade(hex, l) {
    let n = parseInt(hex.slice(1), 16);
    return `rgb(${Math.min(255, (n >> 16) * l) | 0},${Math.min(255, ((n >> 8) & 255) * l) | 0},${Math.min(255, (n & 255) * l) | 0})`;
  }
  function render(ctx, state, time, cx, cy, height, orbit, tilt, images) {
    surfaces = [];
    let material =
        { wood: "#936943", black: "#242628", white: "#e4e2dc", gold: "#c2a163" }[
          state.frameMaterial
        ] || "#936943",
      metal = state.frameMaterial === "gold" ? 0.8 : 0.1,
      w = 240,
      h = state.productAspect === "square" ? 240 : state.productAspect === "landscape" ? 185 : 295,
      d = Number(state.productDepth),
      get = (name, ratio = 1) =>
        imageTile(images[name] || images.front, state.photoFit, state.matColor, ratio);
    if (state.model === "canvas") {
      slab(w, h, d, 0, material);
      surfaces.shift();
      let bw = Number(state.borderWidth),
        iw = w - 2 * bw,
        ih = h - 2 * bw,
        z = d / 2;
      ring(w, h, w - 5, h - 5, z, z + 3, material, metal);
      ring(w - 5, h - 5, iw + 4, ih + 4, z + 3, z + 3, material, metal);
      ring(iw + 4, ih + 4, iw, ih, z + 3, z - 2, material, metal);
      face(
        [
          [-iw / 2, -ih / 2, z - 2],
          [iw / 2, -ih / 2, z - 2],
          [iw / 2, ih / 2, z - 2],
          [-iw / 2, ih / 2, z - 2],
        ],
        [0, 0, 1],
        state.matColor,
      );
      let mat = Number(state.matWidth),
        aw = Math.max(30, iw - mat * 2),
        ah = Math.max(30, ih - mat * 2);
      face(
        [
          [-aw / 2, -ah / 2, z - 1.8],
          [aw / 2, -ah / 2, z - 1.8],
          [aw / 2, ah / 2, z - 1.8],
          [-aw / 2, ah / 2, z - 1.8],
        ],
        [0, 0, 1],
        "#fff",
        get("front", aw / ah),
      );
    } else {
      w = h = 225;
      d = 225;
      const half = w / 2,
        b = Number(state.bevel);
      for (const [name, n, U, V] of [
        ["front", [0, 0, 1], [1, 0, 0], [0, 1, 0]],
        ["back", [0, 0, -1], [-1, 0, 0], [0, 1, 0]],
        ["right", [1, 0, 0], [0, 0, -1], [0, 1, 0]],
        ["left", [-1, 0, 0], [0, 0, 1], [0, 1, 0]],
        ["top", [0, -1, 0], [1, 0, 0], [0, 0, 1]],
        ["bottom", [0, 1, 0], [1, 0, 0], [0, 0, -1]],
      ]) {
        const p = [
          [-1, -1],
          [1, -1],
          [1, 1],
          [-1, 1],
        ].map(([x, y]) =>
          n.map((v, i) => v * half + U[i] * x * (half - b) + V[i] * y * (half - b)),
        );
        face(p, n, state.edgeColor, get(name), 0.1);
      }
      for (let axis = 0; axis < 3; axis++) {
        let a = (axis + 1) % 3,
          c = (axis + 2) % 3;
        for (const sa of [-1, 1])
          for (const sc of [-1, 1]) {
            let pts = [];
            for (const [end, side] of [
              [-1, 0],
              [1, 0],
              [1, 1],
              [-1, 1],
            ]) {
              let p = [0, 0, 0];
              p[axis] = end * (half - b);
              p[a] = sa * (side ? half - b : half);
              p[c] = sc * (side ? half : half - b);
              pts.push(p);
            }
            let n = [0, 0, 0];
            n[a] = sa / Math.sqrt(2);
            n[c] = sc / Math.sqrt(2);
            face(pts, n, state.edgeColor, null, 0.6);
          }
      }
      for (const x of [-1, 1])
        for (const y of [-1, 1])
          for (const z of [-1, 1])
            face(
              [
                [x * half, y * (half - b), z * (half - b)],
                [x * (half - b), y * half, z * (half - b)],
                [x * (half - b), y * (half - b), z * half],
              ],
              [x / Math.sqrt(3), y / Math.sqrt(3), z / Math.sqrt(3)],
              state.edgeColor,
              null,
              0.6,
            );
    }
    let rotation =
        orbit +
        (state.motion === "spin"
          ? (time / Number(state.duration)) * Math.PI * 2
          : Math.sin(time * 1.1) * 0.12) +
        0.26,
      rx = tilt + (state.model === "box" ? -0.13 : 0),
      scale = height / (state.model === "box" ? 295 : h),
      turn = (p) => {
        let [x, y, z] = p;
        [x, z] = [
          x * Math.cos(rotation) + z * Math.sin(rotation),
          -x * Math.sin(rotation) + z * Math.cos(rotation),
        ];
        return [x, y * Math.cos(rx) - z * Math.sin(rx), y * Math.sin(rx) + z * Math.cos(rx)];
      },
      project = (p) => {
        const v = turn(p),
          f = 800 / (800 - v[2] * scale);
        return [cx + v[0] * scale * f, cy + v[1] * scale * f, v[2]];
      };
    const visible = surfaces
      .map((f) => ({ ...f, n: turn(f.normal), p: f.points.map(project) }))
      .filter((f) => f.n[2] > 0.005)
      .sort(
        (a, b) =>
          a.p.reduce((n, p) => n + p[2], 0) / a.p.length -
          b.p.reduce((n, p) => n + p[2], 0) / b.p.length,
      );
    for (const f of visible) {
      const l = 0.47 + Math.max(0, -f.n[0] * 0.45 - f.n[1] * 0.65 + f.n[2] * 0.65) * 0.65;
      ctx.beginPath();
      f.p.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
      ctx.closePath();
      ctx.fillStyle = shade(f.color, l);
      ctx.fill();
      if (f.texture) {
        const count = 6;
        let point = (u, v) =>
          f.points[0].map((n, i) => n + (f.points[1][i] - n) * u + (f.points[3][i] - n) * v);
        ctx.save();
        ctx.beginPath();
        f.p.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
        ctx.clip();
        for (let x = 0; x < count; x++)
          for (let y = 0; y < count; y++) {
            let coords = [
                [x / count, y / count],
                [(x + 1) / count, y / count],
                [(x + 1) / count, (y + 1) / count],
                [x / count, (y + 1) / count],
              ],
              s = coords.map((p) => [p[0] * f.texture.width, p[1] * f.texture.height]),
              d = coords.map((p) => project(point(...p)));
            tri(ctx, f.texture, [s[0], s[1], s[2]], [d[0], d[1], d[2]]);
            tri(ctx, f.texture, [s[0], s[2], s[3]], [d[0], d[2], d[3]]);
          }
        ctx.fillStyle = `rgba(0,0,0,${Math.max(0, (1 - l) * 0.7)})`;
        ctx.beginPath();
        f.p.forEach((p, i) => (i ? ctx.lineTo(p[0], p[1]) : ctx.moveTo(p[0], p[1])));
        ctx.closePath();
        ctx.fill();
        ctx.restore();
      }
      const gloss = (Number(state.gloss) / 100) * (f.texture ? 0.18 : 0.25 + f.metal * 0.2);
      if (gloss) {
        const g = ctx.createLinearGradient(f.p[0][0], f.p[0][1], f.p[2][0], f.p[2][1]);
        g.addColorStop(0, `rgba(255,255,255,${gloss})`);
        g.addColorStop(0.45, "rgba(255,255,255,0)");
        g.addColorStop(0.55, `rgba(255,255,255,${gloss * 0.25})`);
        g.addColorStop(1, "rgba(255,255,255,0)");
        ctx.fillStyle = g;
        ctx.fill();
      }
      ctx.strokeStyle = "rgba(255,255,255,.13)";
      ctx.lineWidth = 0.65;
      ctx.stroke();
    }
  }
  return { render, clear: () => cache.clear() };
})();
