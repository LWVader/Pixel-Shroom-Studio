/* Image-based product templates. Detect chroma panels and map photos into them. */
const ProductCutouts = (() => {
  const definitions = [
    ["frame-oak", "Natural oak", "canvas"],
    ["frame-black", "Black gallery", "canvas"],
    ["frame-gold", "Antique gold", "canvas"],
    ["frame-white", "White gallery", "canvas"],
    ["frame-vintage-keys", "Vintage keys", "canvas"],
    ["frame-gothic-oval", "Gothic oval", "canvas"],
    ["frame-rustic-arch", "Rustic arch", "canvas"],
    ["frame-driftwood", "Twisted driftwood", "canvas"],
    ["frame-weathered-timber", "Weathered timber", "canvas"],
    ["frame-grandpa", "Grandpa engraving", "canvas"],
    ["frame-mushroom-roots", "Mushroom root crown", "canvas"],
    ["frame-crystal-landscape", "Landscape crystal", "canvas"],
    ["frame-crystal-portrait", "Portrait crystal", "canvas"],
    ["cube-white", "White ceramic", "box"],
    ["cube-black", "Black acrylic", "box"],
  ];
  const maskedStyles = new Set([
      "frame-vintage-keys",
      "frame-gothic-oval",
      "frame-rustic-arch",
      "frame-driftwood",
      "frame-weathered-timber",
      "frame-grandpa",
      "frame-mushroom-roots",
      "frame-crystal-landscape",
      "frame-crystal-portrait",
    ]),
    shapedStyles = new Set(["frame-gothic-oval", "frame-rustic-arch"]);
  const assets = {},
    composites = new Map();
  let generation = 0;
  function keyPixel(d, i) {
    return (
      d[i] > 20 &&
      d[i + 2] > 20 &&
      Math.min(d[i], d[i + 2]) - d[i + 1] > 15 &&
      d[i + 1] < Math.min(d[i], d[i + 2]) * 0.55 &&
      d[i + 3] > 80
    );
  }
  function solve(a, b) {
    a = a.map((r, i) => [...r, b[i]]);
    for (let c = 0; c < 8; c++) {
      let m = c;
      for (let r = c + 1; r < 8; r++) if (Math.abs(a[r][c]) > Math.abs(a[m][c])) m = r;
      [a[c], a[m]] = [a[m], a[c]];
      let div = a[c][c];
      if (Math.abs(div) < 1e-9) return null;
      for (let k = c; k < 9; k++) a[c][k] /= div;
      for (let r = 0; r < 8; r++)
        if (r !== c) {
          let f = a[r][c];
          for (let k = c; k < 9; k++) a[r][k] -= f * a[c][k];
        }
    }
    return a.map((r) => r[8]);
  }
  function homography(q) {
    const A = [],
      B = [];
    for (let i = 0; i < 4; i++) {
      const [x, y] = q[i],
        [u, v] = [
          [0, 0],
          [1, 0],
          [1, 1],
          [0, 1],
        ][i];
      A.push([x, y, 1, 0, 0, 0, -u * x, -u * y], [0, 0, 0, x, y, 1, -v * x, -v * y]);
      B.push(u, v);
    }
    return solve(A, B);
  }
  function corners(points) {
    const cross = (a, b, c) => (b[0] - a[0]) * (c[1] - a[1]) - (b[1] - a[1]) * (c[0] - a[0]);
    points.sort((a, b) => a[0] - b[0] || a[1] - b[1]);
    const low = [],
      up = [];
    for (const p of points) {
      while (low.length > 1 && cross(low.at(-2), low.at(-1), p) <= 0) low.pop();
      low.push(p);
    }
    for (let i = points.length - 1; i >= 0; i--) {
      const p = points[i];
      while (up.length > 1 && cross(up.at(-2), up.at(-1), p) <= 0) up.pop();
      up.push(p);
    }
    low.pop();
    up.pop();
    const hull = low.concat(up);
    while (hull.length > 4) {
      let min = Infinity,
        index = 0;
      for (let i = 0; i < hull.length; i++) {
        const area = Math.abs(
          cross(hull[(i + hull.length - 1) % hull.length], hull[i], hull[(i + 1) % hull.length]),
        );
        if (area < min) {
          min = area;
          index = i;
        }
      }
      hull.splice(index, 1);
    }
    let first = 0;
    for (let i = 1; i < 4; i++)
      if (hull[i][0] + hull[i][1] < hull[first][0] + hull[first][1]) first = i;
    return hull.slice(first).concat(hull.slice(0, first));
  }
  function prepare(img, kind = "") {
    const c = document.createElement("canvas"),
      scale = Math.min(1, 1024 / img.naturalWidth);
    c.width = Math.round(img.naturalWidth * scale);
    c.height = Math.round(img.naturalHeight * scale);
    const x = c.getContext("2d", { willReadFrequently: true });
    x.drawImage(img, 0, 0, c.width, c.height);
    const base = x.getImageData(0, 0, c.width, c.height),
      d = base.data,
      w = c.width,
      h = c.height,
      seen = new Uint8Array(w * h),
      groups = [];
    for (let i = 0; i < w * h; i++) {
      if (seen[i] || !keyPixel(d, i * 4)) continue;
      const queue = [i];
      seen[i] = 1;
      let n = 0,
        points = [];
      while (n < queue.length) {
        const j = queue[n++],
          xx = j % w,
          yy = Math.floor(j / w);
        if (
          xx === 0 ||
          xx === w - 1 ||
          yy === 0 ||
          yy === h - 1 ||
          !keyPixel(d, (j - 1) * 4) ||
          !keyPixel(d, (j + 1) * 4) ||
          !keyPixel(d, (j - w) * 4) ||
          !keyPixel(d, (j + w) * 4)
        )
          points.push([xx, yy]);
        for (const k of [j - w, j + w, xx > 0 ? j - 1 : -1, xx < w - 1 ? j + 1 : -1])
          if (k >= 0 && k < w * h && !seen[k] && keyPixel(d, k * 4)) {
            seen[k] = 1;
            queue.push(k);
          }
      }
      if (queue.length < 900) continue;
      const q = shapedStyles.has(kind)
          ? (() => {
              const xs = points.map((p) => p[0]),
                ys = points.map((p) => p[1]),
                left = Math.min(...xs),
                right = Math.max(...xs),
                top = Math.min(...ys),
                bottom = Math.max(...ys);
              return [
                [left, top],
                [right, top],
                [right, bottom],
                [left, bottom],
              ];
            })()
          : corners(points),
        map = homography(q);
      if (map) {
        const cx = q.reduce((n, p) => n + p[0], 0) / 4,
          cy = q.reduce((n, p) => n + p[1], 0) / 4;
        for (const p of q) {
          const r = Math.hypot(p[0] - cx, p[1] - cy);
          if (!maskedStyles.has(kind)) {
            p[0] += ((p[0] - cx) * 2) / r;
            p[1] += ((p[1] - cy) * 2) / r;
          }
        }
        groups.push({
          pixels: queue,
          q,
          map: homography(q),
          cx: queue.reduce((n, k) => n + (k % w), 0) / queue.length,
          cy: queue.reduce((n, k) => n + Math.floor(k / w), 0) / queue.length,
        });
      }
    }
    groups.sort((a, b) => b.pixels.length - a.pixels.length);
    if (kind.startsWith("frame") && groups.length > 1) groups.splice(1);
    if (kind.startsWith("cube") && groups.length > 3) groups.splice(3);
    if (groups.length === 3) {
      const top = groups.reduce((a, b) => (a.cy < b.cy ? a : b));
      top.face = "top";
      const sides = groups.filter((g) => g !== top).sort((a, b) => a.cx - b.cx);
      sides[0].face = "front";
      sides[1].face = "right";
    } else groups.forEach((g) => (g.face = "front"));
    if (maskedStyles.has(kind)) for (const group of groups) closePanelHoles(group, w, h);
    return { base, w, h, groups };
  }
  // Fill enclosed gaps in generated photo panels while preserving curved openings.
  function closePanelHoles(group, w, h) {
    const mask = new Uint8Array(w * h),
      seen = new Uint8Array(w * h);
    for (const p of group.pixels) mask[p] = 1;
    const xs = group.q.map((p) => p[0]),
      ys = group.q.map((p) => p[1]),
      left = Math.max(0, Math.floor(Math.min(...xs))),
      right = Math.min(w - 1, Math.ceil(Math.max(...xs))),
      top = Math.max(0, Math.floor(Math.min(...ys))),
      bottom = Math.min(h - 1, Math.ceil(Math.max(...ys))),
      queue = [];
    const push = (p) => {
      if (!mask[p] && !seen[p]) {
        seen[p] = 1;
        queue.push(p);
      }
    };
    for (let x = left; x <= right; x++) {
      push(top * w + x);
      push(bottom * w + x);
    }
    for (let y = top; y <= bottom; y++) {
      push(y * w + left);
      push(y * w + right);
    }
    for (let n = 0; n < queue.length; n++) {
      const p = queue[n],
        x = p % w,
        y = Math.floor(p / w);
      if (x > left) push(p - 1);
      if (x < right) push(p + 1);
      if (y > top) push(p - w);
      if (y < bottom) push(p + w);
    }
    for (let y = top; y <= bottom; y++)
      for (let x = left; x <= right; x++) {
        const p = y * w + x;
        if (!mask[p] && !seen[p]) group.pixels.push(p);
      }
  }
  function photoTile(img, fit, bg, ratio = 1) {
    const c = document.createElement("canvas");
    c.width = 400;
    c.height = Math.max(100, Math.min(800, Math.round(400 / ratio)));
    const x = c.getContext("2d", { willReadFrequently: true });
    x.fillStyle = bg;
    x.fillRect(0, 0, c.width, c.height);
    if (img?.complete && img.naturalWidth) {
      const k =
        fit === "contain"
          ? Math.min(c.width / img.naturalWidth, c.height / img.naturalHeight)
          : Math.max(c.width / img.naturalWidth, c.height / img.naturalHeight);
      x.drawImage(
        img,
        (c.width - img.naturalWidth * k) / 2,
        (c.height - img.naturalHeight * k) / 2,
        img.naturalWidth * k,
        img.naturalHeight * k,
      );
    } else {
      const g = x.createLinearGradient(0, 0, c.width, c.height);
      g.addColorStop(0, "#233444");
      g.addColorStop(0.45, "#81729d");
      g.addColorStop(1, "#a1c89c");
      x.fillStyle = g;
      x.fillRect(0, 0, c.width, c.height);
      x.fillStyle = "#f7e6c5";
      x.beginPath();
      x.arc(c.width * 0.6, c.height * 0.31, c.width * 0.16, 0, Math.PI * 2);
      x.fill();
      for (let i = 0; i < 4; i++) {
        x.fillStyle = ["#364e55", "#42645c", "#203e3f", "#172e35"][i];
        x.beginPath();
        x.moveTo(0, c.height);
        for (let k = 0; k <= 8; k++)
          x.lineTo(
            (k * c.width) / 8,
            c.height * (0.56 + i * 0.1) + Math.sin(k * 2 + i) * c.height * 0.06,
          );
        x.lineTo(c.width, c.height);
        x.fill();
      }
    }
    return { x, w: c.width, h: c.height, data: x.getImageData(0, 0, c.width, c.height).data };
  }
  function compose(id, state, images = {}) {
    const asset = assets[id];
    if (!asset?.prepared) return null;
    const signature =
      id +
      "|" +
      generation +
      "|" +
      state.photoFit +
      "|" +
      state.matColor +
      "|" +
      Object.keys(images)
        .sort()
        .map((k) => k + ":" + (images[k]?.src || ""))
        .join("|");
    if (composites.has(signature)) return composites.get(signature);
    const { base, w, h, groups } = asset.prepared,
      c = document.createElement("canvas");
    c.width = w;
    c.height = h;
    const x = c.getContext("2d"),
      out = x.createImageData(w, h);
    out.data.set(base.data);
    for (const group of groups) {
      const q = group.q,
        ratio = id.startsWith("frame")
          ? Math.hypot(q[1][0] - q[0][0], q[1][1] - q[0][1]) /
            Math.hypot(q[3][0] - q[0][0], q[3][1] - q[0][1])
          : 1,
        tile = photoTile(images[group.face] || images.front, state.photoFit, state.matColor, ratio),
        m = group.map;
      const minX = Math.max(0, Math.floor(Math.min(...q.map((p) => p[0])))),
        maxX = Math.min(w - 1, Math.ceil(Math.max(...q.map((p) => p[0])))),
        minY = Math.max(0, Math.floor(Math.min(...q.map((p) => p[1])))),
        maxY = Math.min(h - 1, Math.ceil(Math.max(...q.map((p) => p[1]))));
      if (!maskedStyles.has(id))
        for (let yy = minY; yy <= maxY; yy++)
          for (let xx = minX; xx <= maxX; xx++) {
            const pixel = yy * w + xx,
              den = m[6] * xx + m[7] * yy + 1,
              u = (m[0] * xx + m[1] * yy + m[2]) / den,
              v = (m[3] * xx + m[4] * yy + m[5]) / den,
              tx = Math.max(0, Math.min(tile.w - 1, Math.round(u * (tile.w - 1)))),
              ty = Math.max(0, Math.min(tile.h - 1, Math.round(v * (tile.h - 1)))),
              i = pixel * 4,
              j = (ty * tile.w + tx) * 4;
            if (u < 0 || v < 0 || u > 1 || v > 1) continue;
            out.data[i] = tile.data[j];
            out.data[i + 1] = tile.data[j + 1];
            out.data[i + 2] = tile.data[j + 2];
            out.data[i + 3] = 255;
          }
      for (const pixel of group.pixels) {
        const xx = pixel % w,
          yy = Math.floor(pixel / w),
          den = m[6] * xx + m[7] * yy + 1,
          u = (m[0] * xx + m[1] * yy + m[2]) / den,
          v = (m[3] * xx + m[4] * yy + m[5]) / den,
          tx = Math.max(0, Math.min(tile.w - 1, Math.round(u * (tile.w - 1)))),
          ty = Math.max(0, Math.min(tile.h - 1, Math.round(v * (tile.h - 1)))),
          i = pixel * 4,
          j = (ty * tile.w + tx) * 4;
        out.data[i] = tile.data[j];
        out.data[i + 1] = tile.data[j + 1];
        out.data[i + 2] = tile.data[j + 2];
        out.data[i + 3] = 255;
      }
    }
    x.putImageData(out, 0, 0);
    if (composites.size > 16) composites.clear();
    composites.set(signature, c);
    return c;
  }
  function render(ctx, id, state, images, cx, cy, height, angle = 0) {
    const c = compose(id, state, images);
    if (!c) return false;
    ctx.save();
    ctx.translate(cx, cy);
    ctx.rotate(angle);
    ctx.shadowColor = "#0e180c55";
    ctx.shadowBlur = state.shadows ? 18 : 0;
    ctx.shadowOffsetX = state.shadows ? 9 : 0;
    ctx.shadowOffsetY = state.shadows ? 14 : 0;
    const width = (height * c.width) / c.height;
    ctx.drawImage(c, -width / 2, -height / 2, width, height);
    ctx.restore();
    return true;
  }
  function thumbnails(state, images) {
    for (const c of document.querySelectorAll("[data-cutout-preview]")) {
      const image = compose(c.dataset.cutoutPreview, state, images);
      if (!image) continue;
      const x = c.getContext("2d");
      x.clearRect(0, 0, c.width, c.height);
      const scale = Math.min(c.width / image.width, c.height / image.height),
        w = image.width * scale,
        h = image.height * scale;
      x.drawImage(image, (c.width - w) / 2, (c.height - h) / 2, w, h);
    }
  }
  function clear() {
    generation++;
    composites.clear();
  }
  function load() {
    for (const [id, label, model] of definitions) {
      const image = new Image();
      assets[id] = { image, label, model };
      image.onload = () => {
        try {
          assets[id].prepared = prepare(image, id);
          clear();
          if (typeof sync === "function") sync();
        } catch {
          assets[id].error = true;
        }
      };
      image.onerror = () => (assets[id].error = true);
      image.src = "assets/" + id + ".png";
    }
  }
  function ready(id) {
    return !!assets[id]?.prepared;
  }
  return { definitions, assets, compose, render, thumbnails, clear, load, ready, prepare };
})();
