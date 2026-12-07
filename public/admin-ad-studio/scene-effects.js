/* Deterministic effects: the same timeline position renders the same export frame. */
export const MOTION_PRESETS = [
  { id: "none", name: "None", description: "Keep the artwork and character still." },
  {
    id: "burst",
    name: "Breakthrough",
    icon: "↗",
    description: "Move toward the viewer and cross the post border.",
  },
  {
    id: "bounce",
    name: "Bounce",
    icon: "↕",
    description: "Bounce out of the post with a springy landing.",
  },
  {
    id: "float",
    name: "Float",
    icon: "≈",
    description: "Hover outside the frame with gentle swaying.",
  },
  {
    id: "spin",
    name: "Spin",
    icon: "⟳",
    description: "Make one full turn, then return to the starting pose.",
  },
  {
    id: "page-burn",
    name: "Page Burn",
    icon: "♨",
    description: "Char and dissolve the post with smoke, ash and rising embers.",
  },
  {
    id: "explode",
    name: "Explode & Reset",
    icon: "✹",
    description: "Break the subject into flying tiles, then reassemble it.",
  },
  {
    id: "slide",
    name: "Slide & Overshoot",
    icon: "⇥",
    description: "Sweep in from the side, overshoot, settle, and slide away.",
  },
  {
    id: "weather",
    name: "Weather Rain",
    icon: "❄",
    description: "Choose snowflakes, rain, storm, petals or confetti.",
  },
  {
    id: "melt",
    name: "Melt & Restore",
    icon: "⤓",
    description:
      "The scene and subject soften into long image-colored drips, then return to shape.",
  },
  {
    id: "glitch",
    name: "Glitch & Restore",
    icon: "≋",
    description: "Split the subject into flickering strips, then restore the clean image.",
  },
];
export const SceneEffects = (() => {
  const clamp = (x) => Math.max(0, Math.min(1, x)),
    ease = (x) => {
      x = clamp(x);
      return x * x * (3 - 2 * x);
    },
    hash = (n) => {
      const a = Math.sin(n * 127.1 + 311.7) * 43758.5453;
      return a - Math.floor(a);
    },
    TAU = Math.PI * 2;
  function envelope(u) {
    return ease((u - 0.08) / 0.24) * (1 - ease((u - 0.8) / 0.2));
  }
  function motion(time, state) {
    const u = clamp(time / Number(state.duration)),
      base = envelope(u);
    let emerge = base,
      bob = 0,
      angle = 0,
      slideX = 0;
    if (state.motion === "none") return { u: 0, emerge: 0, bob: 0, angle: 0, slideX: 0 };
    if (state.motion === "slide") {
      const inMove = 1 - ease((u - 0.05) / 0.32),
        outMove = ease((u - 0.79) / 0.21),
        overshoot = Math.sin(clamp((u - 0.27) / 0.25) * Math.PI) * 42;
      slideX = -864 * inMove + 864 * outMove + overshoot;
    }
    if (state.motion === "bounce") {
      bob = -Math.abs(Math.sin(Math.max(0, u - 0.25) * TAU * 2.6)) * 55 * base;
      emerge = base * (1 + Math.sin(u * TAU * 2) * 0.06);
    }
    if (state.motion === "float") {
      emerge = base * 0.9;
      bob = Math.sin(u * TAU * 2) * 25 * base;
      angle = Math.sin(u * TAU) * 0.07 * base;
    }
    if (state.motion === "spin") angle = TAU * ease((u - 0.1) / 0.75);
    if (state.motion === "page-burn")
      emerge = ease((u - 0.25) / 0.28) * (1 - ease((u - 0.85) / 0.15));
    if (state.motion === "melt") emerge = ease((u - 0.22) / 0.27) * (1 - ease((u - 0.82) / 0.18));
    return { u, emerge, bob, angle, slideX };
  }

  function burn(ctx, state, time, rect, u, e) {
    const { x, y, w, h, edge } = rect,
      progress = ease((u - 0.08) / 0.65),
      fade = 1 - ease((u - 0.82) / 0.18),
      strength = Number(state.burnIntensity) / 100;
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 8, y, w + 16, h + 90);
    ctx.clip();
    ctx.globalAlpha = fade;
    const points = [],
      center = state.burnOrigin === "center",
      cx = x + w / 2,
      cy = y + h * 0.6;
    if (center) {
      const radius = progress * w * 0.48;
      for (let i = 0; i <= 100; i++) {
        const a = (i / 100) * TAU,
          r =
            radius *
            (1 + 0.06 * Math.sin(a * 7.2) + 0.03 * Math.sin(a * 19) + 0.025 * Math.sin(a * 31));
        points.push([cx + Math.cos(a) * r, cy + Math.sin(a) * r * 0.82]);
      }
    } else {
      const front = edge + 68 - progress * (h + 88);
      for (let i = 0; i <= 70; i++) {
        const xx = x + (i * w) / 70,
          rough = Math.sin(i * 0.65) * 13 + Math.sin(i * 1.31) * 7 + Math.sin(i * 2.7) * 3;
        points.push([xx, front + rough * (0.3 + progress * 0.7)]);
      }
    }
    const trace = () => {
      ctx.beginPath();
      points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
      if (center) ctx.closePath();
      else {
        ctx.lineTo(x + w, edge + 92);
        ctx.lineTo(x, edge + 92);
        ctx.closePath();
      }
    };
    trace();
    const carbon = ctx.createLinearGradient(x, y, x, edge + 90);
    carbon.addColorStop(0, "#211c17");
    carbon.addColorStop(0.5, "#12110f");
    carbon.addColorStop(1, "#30251b");
    ctx.fillStyle = carbon;
    ctx.fill();
    ctx.save();
    ctx.clip();
    for (let i = 0; i < 100; i++) {
      const xx = x + hash(i + 91) * w,
        yy = y + hash(i + 241) * (h + 90);
      ctx.fillStyle = i % 3 ? "#55433440" : "#ac8a5e18";
      ctx.beginPath();
      ctx.ellipse(xx, yy, 2 + hash(i + 12) * 9, 1 + hash(i + 39) * 3, hash(i) * 3, 0, TAU);
      ctx.fill();
    }
    ctx.restore();
    // Layered irregular paper edge: scorched brown, curled black, intermittent hot coals.
    function edgeStroke(color, width, dash = []) {
      ctx.beginPath();
      points.forEach((p, i) => (i ? ctx.lineTo(...p) : ctx.moveTo(...p)));
      if (center) ctx.closePath();
      ctx.strokeStyle = color;
      ctx.lineWidth = width;
      ctx.setLineDash(dash);
      ctx.stroke();
      ctx.setLineDash([]);
    }
    ctx.shadowColor = "#0009";
    ctx.shadowBlur = 9;
    edgeStroke("#6c3c20", 19);
    ctx.shadowBlur = 0;
    edgeStroke("#21160e", 13);
    edgeStroke("#ae4520", 5, [3, 7, 11, 5]);
    ctx.shadowColor = "#ff701c";
    ctx.shadowBlur = 12 * strength;
    edgeStroke("#e5782d", 2, [6, 4, 2, 9]);
    ctx.shadowBlur = 0;
    ctx.globalAlpha = fade;
    if (state.burnSmoke) {
      for (let i = 0; i < 22; i++) {
        const age = (u * 1.8 + hash(i + 600)) % 1,
          p = points[Math.floor(hash(i + 54) * (points.length - 1))],
          xx = p[0] + Math.sin(age * 5 + i) * 20,
          yy = p[1] - age * 130,
          r = 10 + age * 32;
        const g = ctx.createRadialGradient(xx, yy, 1, xx, yy, r);
        g.addColorStop(0, `rgba(83,78,72,${0.09 * (1 - age) * fade})`);
        g.addColorStop(1, "rgba(80,75,70,0)");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.arc(xx, yy, r, 0, TAU);
        ctx.fill();
      }
    }
    if (state.burnEmbers)
      for (let i = 0; i < Number(state.emberAmount); i++) {
        const age = (u * 3 + hash(i + 200)) % 1,
          p = points[Math.floor(hash(i + 50) * (points.length - 1))];
        ctx.globalAlpha = fade * (1 - age) * strength;
        ctx.fillStyle = i % 3 ? "#ff8e32" : "#ffd277";
        ctx.beginPath();
        ctx.arc(p[0] + Math.sin(age * 4 + i) * 25, p[1] - age * 140, 1 + hash(i) * 2, 0, TAU);
        ctx.fill();
      }
    ctx.restore();
  }
  let meltLayer = null,
    meltSubjectLayer = null;
  // Sample the real artwork: no colored overlay or molten-rock texture.
  function meltProgress(u) {
    return ease((u - 0.06) / 0.38) * (1 - ease((u - 0.66) / 0.28));
  }
  function meltImage(ctx, image, x, y, w, h, amount, maxDrop, scale = 1) {
    const step = 6;
    ctx.save();
    ctx.imageSmoothingEnabled = true;
    for (let col = 0; col < w; col += step) {
      const cw = Math.min(step, w - col),
        nx = col / w,
        drip =
          0.2 +
          0.8 * Math.pow(0.5 + 0.5 * Math.sin(nx * TAU * 5 + Math.sin(nx * TAU * 2) * 1.8), 2),
        drop = amount * maxDrop * drip;
      // Soften the whole image, then pull its colors into deep uneven liquid ribbons.
      for (let row = 0; row < 16; row++) {
        const a = row / 16,
          b = (row + 1) / 16,
          sy = a * h,
          sh = (b - a) * h,
          dy = y + sy * (1 - amount * 0.34) + drop * Math.pow(a, 2),
          dh = sh * (1 - amount * 0.34) + drop * (Math.pow(b, 2) - Math.pow(a, 2));
        ctx.drawImage(
          image,
          col * scale,
          sy * scale,
          cw * scale,
          sh * scale,
          x + col,
          dy,
          cw + 0.35,
          dh + 0.5,
        );
      }
    }
    ctx.restore();
  }
  function melt(ctx, rect, u, postColor) {
    const amount = meltProgress(u);
    if (amount < 0.001) return;
    const { x, y, w, h } = rect;
    const scale = ctx.getTransform().a;
    const width = Math.ceil(w * scale),
      height = Math.ceil(h * scale);
    if (!meltLayer) meltLayer = document.createElement("canvas");
    if (meltLayer.width !== width || meltLayer.height !== height) {
      meltLayer.width = width;
      meltLayer.height = height;
    }
    const source = meltLayer.getContext("2d");
    source.clearRect(0, 0, width, height);
    source.drawImage(
      ctx.canvas,
      x * scale,
      y * scale,
      w * scale,
      h * scale,
      0,
      0,
      w * scale,
      h * scale,
    );
    ctx.save();
    ctx.fillStyle = postColor;
    ctx.fillRect(x, y, w, h);
    meltImage(ctx, meltLayer, x, y, w, h, amount, h * 0.34 + 150, scale);
    ctx.restore();
  }
  function weather(ctx, state, time, rect, u, e) {
    const { x, y, w, h } = rect,
      speed = Number(state.weatherSpeed) / 100,
      wind = Number(state.weatherWind),
      type = state.weatherType,
      count = Math.round(Number(state.weatherDensity) * (type === "storm" ? 1.5 : 1));
    ctx.save();
    ctx.beginPath();
    ctx.rect(x - 7, y, w + 14, h + 100);
    ctx.clip();
    ctx.globalAlpha = e;
    if (type === "storm") {
      const flash =
        Math.max(0, 1 - Math.abs(u - 0.34) * 90) + Math.max(0, 1 - Math.abs(u - 0.63) * 90);
      if (flash) {
        ctx.fillStyle = `rgba(230,245,255,${flash * 0.3})`;
        ctx.fillRect(x, y, w, h + 100);
        ctx.strokeStyle = "#f1fbff";
        ctx.lineWidth = 2;
        ctx.beginPath();
        ctx.moveTo(x + w * 0.74, y);
        ctx.lineTo(x + w * 0.64, y + 90);
        ctx.lineTo(x + w * 0.7, y + 100);
        ctx.lineTo(x + w * 0.53, y + 200);
        ctx.stroke();
      }
    }
    for (let i = 0; i < count; i++) {
      const z = 0.3 + hash(i + 1) * 0.7,
        age =
          (u * speed * (type === "rain" || type === "storm" ? (type === "storm" ? 8 : 6) : 2.2) +
            hash(i + 61)) %
          1,
        xx = x + ((hash(i + 131) * w + wind * age * 2 + Math.sin(time * 0.8 + i) * 12 + w * 3) % w),
        yy = type === "embers" ? y + (1 - age) * (h + 100) : y + age * (h + 100),
        size = (3 + hash(i + 44) * 7) * z;
      ctx.save();
      ctx.translate(xx, yy);
      ctx.globalAlpha = e * (0.4 + z * 0.6);
      if (type === "snow") {
        ctx.rotate(time * 0.4 + hash(i) * TAU);
        ctx.strokeStyle = "#eef9ff";
        ctx.lineWidth = Math.max(0.7, size * 0.12);
        for (let a = 0; a < 6; a++) {
          ctx.save();
          ctx.rotate((a * TAU) / 6);
          ctx.beginPath();
          ctx.moveTo(0, 0);
          ctx.lineTo(0, -size);
          ctx.moveTo(0, -size * 0.65);
          ctx.lineTo(-size * 0.25, -size * 0.9);
          ctx.moveTo(0, -size * 0.65);
          ctx.lineTo(size * 0.25, -size * 0.9);
          ctx.stroke();
          ctx.restore();
        }
      } else if (type === "rain" || type === "storm") {
        const g = ctx.createLinearGradient(0, -18 * z, 0, 7 * z);
        g.addColorStop(0, "#a9dbff00");
        g.addColorStop(1, "#d5edffa0");
        ctx.strokeStyle = g;
        ctx.lineWidth = 1.1 * z;
        ctx.beginPath();
        ctx.moveTo(-wind * 0.05, -20 * z);
        ctx.lineTo(0, 9 * z);
        ctx.stroke();
      } else if (type === "petals") {
        ctx.rotate(time + hash(i) * TAU);
        const g = ctx.createRadialGradient(0, -size * 0.2, 1, 0, 0, size);
        g.addColorStop(0, "#ffe0ee");
        g.addColorStop(1, "#d65e99");
        ctx.fillStyle = g;
        ctx.beginPath();
        ctx.ellipse(0, 0, size * 0.55, size, 0, 0, TAU);
        ctx.fill();
      } else if (type === "confetti") {
        ctx.rotate(time * 2 + hash(i) * TAU);
        ctx.fillStyle = ["#ff856e", "#ffe184", "#8fdbb2", "#b3a0ff", "#8ddcf3"][i % 5];
        ctx.fillRect(-size * 0.35, -size * 0.65, size * 0.7, size * 1.3);
      } else {
        ctx.fillStyle = i % 3 ? "#ff9b35" : "#ffe695";
        ctx.shadowColor = "#ff891c";
        ctx.shadowBlur = 8;
        ctx.beginPath();
        ctx.arc(0, 0, size * 0.28, 0, TAU);
        ctx.fill();
      }
      ctx.restore();
    }
    ctx.restore();
  }

  function before(ctx, state, time, rect, postColor) {
    const u = clamp(time / Number(state.duration)),
      e = envelope(u);
    if (state.motion === "page-burn" && u > 0.08 && u < 1) burn(ctx, state, time, rect, u, e);
    if (state.motion === "melt") melt(ctx, rect, u, postColor);
    if (state.motion === "weather" && state.weatherLayer !== "front")
      weather(ctx, state, time, rect, u, e);
  }
  function after(ctx, state, time, rect) {
    if (state.motion === "weather" && state.weatherLayer !== "behind") {
      const u = clamp(time / Number(state.duration));
      weather(
        ctx,
        state,
        time + 1.2,
        rect,
        (u + 0.41) % 1,
        envelope(u) * (state.weatherLayer === "both" ? 0.6 : 1),
      );
    }
  }
  function subject(ctx, layer, state, time, bounds) {
    const u = clamp(time / Number(state.duration)),
      e = envelope(u),
      scale = ctx.getTransform().a,
      layerWidth = layer.width / scale,
      layerHeight = layer.height / scale;
    ctx.save();
    if (state.motion === "melt") {
      const amount = meltProgress(u);
      if (amount > 0.001) {
        const top = Math.max(0, bounds.cy - bounds.size * 0.7),
          bottom = Math.min(layerHeight, bounds.cy + bounds.size * 0.7),
          height = bottom - top;
        ctx.beginPath();
        ctx.rect(0, 0, layerWidth, layerHeight);
        ctx.clip();
        if (!meltSubjectLayer) meltSubjectLayer = document.createElement("canvas");
        const crop = meltSubjectLayer;
        if (crop.width !== layer.width || crop.height !== Math.ceil(height * scale)) {
          crop.width = layer.width;
          crop.height = Math.ceil(height * scale);
        }
        crop.getContext("2d").clearRect(0, 0, crop.width, crop.height);
        crop
          .getContext("2d")
          .drawImage(
            layer,
            0,
            top * scale,
            layer.width,
            height * scale,
            0,
            0,
            layer.width,
            height * scale,
          );
        meltImage(
          ctx,
          crop,
          0,
          top,
          layerWidth,
          height,
          amount,
          Math.min(330, bounds.size * 0.65),
          scale,
        );
        ctx.restore();
        return;
      }
    }
    if (state.motion === "explode") {
      const blast = u < 0.52 ? ease((u - 0.27) / 0.25) : 1 - ease((u - 0.52) / 0.27);
      if (blast > 0.001) {
        const size = Math.max(bounds.size * 1.12, (bounds.width || 0) * 1.1),
          objectHeight = Math.max(bounds.size * 1.3, (bounds.height || 0) * 1.15),
          x = Math.max(0, bounds.cx - size / 2),
          y = Math.max(0, bounds.cy - objectHeight / 2),
          w = Math.min(size, layerWidth - x),
          h = Math.min(objectHeight, layerHeight - y),
          cols = 10,
          rows = 12,
          tw = w / cols,
          th = h / rows;
        for (let r = 0; r < rows; r++)
          for (let c = 0; c < cols; c++) {
            const id = r * cols + c,
              sx = x + c * tw,
              sy = y + r * th,
              cx = sx + tw / 2,
              cy = sy + th / 2,
              dx = (c - (cols - 1) / 2) * (25 + hash(id) * 24),
              dy = (r - (rows - 1) / 2) * (18 + hash(id + 90) * 24);
            ctx.save();
            ctx.translate(cx + dx * blast, cy + dy * blast + Math.sin(blast * Math.PI) * 55);
            ctx.rotate((hash(id + 70) - 0.5) * blast * 2.7);
            ctx.globalAlpha = 1 - blast * 0.13;
            ctx.drawImage(
              layer,
              sx * scale,
              sy * scale,
              tw * scale,
              th * scale,
              -tw / 2,
              -th / 2,
              tw,
              th,
            );
            ctx.restore();
          }
        ctx.restore();
        return;
      }
    }
    if (state.motion === "glitch") {
      const intensity = (1 - ease((u - 0.7) / 0.14)) * e * 0.8,
        frame = Math.floor(u * 45);
      if (intensity > 0.03) {
        const bands = 24,
          height = layerHeight / bands;
        for (let i = 0; i < bands; i++) {
          const off = (hash(i + frame * 43) - 0.5) * 110 * intensity;
          ctx.drawImage(
            layer,
            0,
            i * height * scale,
            layer.width,
            height * scale,
            off,
            i * height,
            layerWidth,
            height,
          );
          if (
            i % 4 === 0 &&
            i * height > bounds.cy - bounds.size * 0.6 &&
            i * height < bounds.cy + bounds.size * 0.6
          ) {
            ctx.globalAlpha = 0.3 * intensity;
            ctx.fillStyle = i % 8 ? "#ff64c6" : "#74ffe9";
            ctx.fillRect(bounds.cx - bounds.size * 0.4 + off, i * height, bounds.size * 0.8, 2);
            ctx.globalAlpha = 1;
          }
        }
        ctx.restore();
        return;
      }
    }
    ctx.drawImage(layer, 0, 0, layerWidth, layerHeight);
    ctx.restore();
  }
  return { motion, before, subject, after, fireReady: () => true };
})();
