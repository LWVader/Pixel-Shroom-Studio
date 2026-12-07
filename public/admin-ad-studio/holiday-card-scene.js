import { holidayLightTracks } from "../assets/holiday-cards/light-tracks.mjs";

const sceneWidth = 864;
const covers = new Set([
  "candy-village",
  "magical-forest",
  "aurora-village",
  "snowfall-wonderland",
]);
const assetRoot = "/assets/holiday-cards/";
const defaultGreeting =
  "May your holidays be filled with warmth, laughter, and a little everyday magic.";
const lightColors = ["#ffe49b", "#ff5d81", "#90eaff", "#88ffbe", "#ffae6a"];

export function cleanHolidayCard(input) {
  if (!input || typeof input !== "object" || Array.isArray(input)) return null;
  const field = (key, max) => (typeof input[key] === "string" ? input[key].slice(0, max) : "");
  return {
    cover: covers.has(input.cover) ? input.cover : "candy-village",
    to: field("to", 60),
    from: field("from", 60),
    greeting: field("greeting", 280),
  };
}

const limit = (value, min = 0, max = 1) => Math.max(min, Math.min(max, value));
const lerp = (start, end, progress) => start + (end - start) * progress;
const interval = (progress, start, end) => limit((progress - start) / (end - start));
const ease = (progress) => progress * progress * (3 - 2 * progress);

function box(ctx, x, y, w, h, radius, color) {
  ctx.fillStyle = color;
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, radius);
  ctx.fill();
}

function frameArt(ctx, image, x, y, width, height, fit) {
  const scale = (fit === "cover" ? Math.max : Math.min)(
    width / image.naturalWidth,
    height / image.naturalHeight,
  );
  const w = image.naturalWidth * scale;
  const h = image.naturalHeight * scale;
  ctx.drawImage(
    image,
    x + (fit === "cover" ? width - w : (width - w) / 2),
    y + (height - h) / 2,
    w,
    h,
  );
}

function snow(ctx, height, seconds) {
  ctx.fillStyle = "#fff";
  for (let i = 0; i < 42; i++) {
    const x = (i * 139.7 + Math.sin(i + seconds * 0.8) * 15 + sceneWidth) % sceneWidth;
    const y = (i * 91.7 + seconds * (23 + (i % 5) * 8)) % height;
    ctx.globalAlpha = 0.23 + (i % 5) * 0.11;
    ctx.beginPath();
    ctx.arc(x, y, 1 + (i % 4) * 0.65, 0, Math.PI * 2);
    ctx.fill();
  }
  ctx.globalAlpha = 1;
}

function printLines(ctx, value, width) {
  const lines = [];
  for (const paragraph of value.split(/\r?\n/)) {
    let line = "";
    for (const word of paragraph.trim().split(/\s+/).filter(Boolean)) {
      const joined = line ? line + " " + word : word;
      if (ctx.measureText(joined).width <= width) {
        line = joined;
        continue;
      }
      if (line) lines.push(line);
      line = "";
      for (const char of word) {
        if (line && ctx.measureText(line + char).width > width) {
          lines.push(line);
          line = "";
        }
        line += char;
      }
    }
    lines.push(line);
  }
  return lines;
}

function note(ctx, x, y, width, height, card) {
  const paper = ctx.createLinearGradient(x, y, x + width, y);
  paper.addColorStop(0, "#ddc695");
  paper.addColorStop(0.14, "#fff3d7");
  paper.addColorStop(1, "#fff9ed");
  box(ctx, x, y, width, height, 12, paper);
  ctx.strokeStyle = "#bca274";
  ctx.lineWidth = 1.4;
  ctx.strokeRect(x + 14, y + 14, width - 28, height - 28);
  ctx.save();
  ctx.textAlign = "center";
  ctx.textBaseline = "middle";
  const center = x + width / 2;
  ctx.fillStyle = "#285140";
  ctx.font = "italic " + Math.round(width * 0.1) + "px Georgia, serif";
  ctx.fillText("Made just for you", center, y + height * 0.16, width - 44);
  ctx.fillStyle = "#79562c";
  ctx.font = "italic " + Math.round(width * 0.055) + "px Georgia, serif";
  if (card.to.trim()) ctx.fillText("To: " + card.to.trim(), center, y + height * 0.27, width - 50);
  if (card.from.trim())
    ctx.fillText("From: " + card.from.trim(), center, y + height * 0.85, width - 50);

  const greeting = card.greeting.trim() || defaultGreeting;
  let size = Math.round(width * 0.067);
  let lines;
  for (; size >= 10; size--) {
    ctx.font = size + "px Georgia, serif";
    lines = printLines(ctx, greeting, width - 52);
    if (lines.length * size * 1.27 <= height * 0.47) break;
  }
  if (size < 10) {
    size = 10;
    ctx.font = "10px Georgia, serif";
    lines = printLines(ctx, greeting.replace(/\s+/g, " "), width - 52);
  }
  ctx.fillStyle = "#353123";
  const step = size * 1.27;
  lines.forEach((line, i) =>
    ctx.fillText(line, center, y + height * 0.55 + (i - (lines.length - 1) / 2) * step),
  );
  ctx.restore();
}

function paintFallingBulbs(ctx, width, height, seconds) {
  const scale = width / 350;
  for (const track of holidayLightTracks) {
    const phase = ((seconds - track.delay) % track.fallTime) / track.fallTime;
    const x = (width * track.column) / 100;
    const y = height * lerp(-0.3, 1.04, phase);
    const bulbWidth = track.bulbWidth * scale;
    const trailLength = track.trailLength * scale;
    const tip = y + trailLength;
    const bulbHeight = bulbWidth * 1.6;
    const rgb = track.color.join(" ");
    if (tip + bulbHeight < 0 || y > height) continue;

    ctx.globalAlpha = 0.8 * Math.min(interval(phase, 0, 0.15), 1 - interval(phase, 0.76, 1));
    const trail = ctx.createLinearGradient(x, y, x, tip);
    trail.addColorStop(0, `rgb(${rgb} / 0)`);
    trail.addColorStop(1, `rgb(${rgb} / .64)`);
    ctx.shadowBlur = 7 * scale;
    ctx.shadowColor = `rgb(${rgb} / .76)`;
    box(ctx, x - scale, y, 2 * scale, trailLength, scale, trail);

    const glass = ctx.createRadialGradient(
      x - bulbWidth * 0.18,
      tip + bulbHeight * 0.28,
      0,
      x,
      tip + bulbHeight * 0.45,
      bulbHeight * 0.7,
    );
    glass.addColorStop(0, "#fff8e7");
    glass.addColorStop(0.26, `rgb(${rgb})`);
    glass.addColorStop(0.82, `rgb(${rgb} / .75)`);
    glass.addColorStop(1, "#effbff");
    ctx.shadowBlur = 13 * scale;
    box(
      ctx,
      x - bulbWidth / 2,
      tip,
      bulbWidth,
      bulbHeight,
      [bulbWidth * 0.27, bulbWidth * 0.27, bulbWidth * 0.48, bulbWidth * 0.48],
      glass,
    );
    ctx.shadowBlur = 0;
    const socket = ctx.createLinearGradient(x - bulbWidth / 2, tip, x + bulbWidth / 2, tip);
    socket.addColorStop(0, "#102821");
    socket.addColorStop(0.4, "#56806b");
    socket.addColorStop(1, "#102821");
    box(
      ctx,
      x - bulbWidth * 0.35,
      tip - bulbHeight * 0.23,
      bulbWidth * 0.7,
      bulbHeight * 0.25,
      scale,
      socket,
    );
  }
}

function insideCover(ctx, width, height, seconds) {
  const background = ctx.createRadialGradient(
    width / 2,
    height / 3,
    0,
    width / 2,
    height / 3,
    height * 0.8,
  );
  background.addColorStop(0, "#172f3e");
  background.addColorStop(1, "#08171e");
  box(ctx, 0, 0, width, height, 12, background);
  ctx.save();
  ctx.beginPath();
  ctx.roundRect(0, 0, width, height, 12);
  ctx.clip();
  paintFallingBulbs(ctx, width, height, seconds);
  ctx.restore();
  ctx.strokeStyle = "#d4b36c";
  ctx.lineWidth = 2;
  ctx.strokeRect(14, 14, width - 28, height - 28);
  const center = width / 2;
  const badgeY = height * 0.36;
  const radius = width * 0.18;
  const enamel = ctx.createRadialGradient(
    center - radius * 0.35,
    badgeY - radius * 0.45,
    0,
    center,
    badgeY,
    radius,
  );
  enamel.addColorStop(0, "#e1f7e9");
  enamel.addColorStop(0.58, "#9cd2b4");
  enamel.addColorStop(1, "#275b4f");
  ctx.fillStyle = enamel;
  ctx.strokeStyle = "#c7e8cf";
  ctx.beginPath();
  ctx.arc(center, badgeY, radius, 0, Math.PI * 2);
  ctx.fill();
  ctx.stroke();
  ctx.fillStyle = "#69472b";
  ctx.fillRect(center - radius * 0.11, badgeY + radius * 0.38, radius * 0.22, radius * 0.23);
  ctx.fillStyle = "#174d38";
  for (let tier = 0; tier < 3; tier++) {
    const half = radius * (0.31 + tier * 0.13);
    const top = badgeY - radius * (0.52 - tier * 0.26);
    ctx.beginPath();
    ctx.moveTo(center, top);
    ctx.lineTo(center + half, top + radius * 0.55);
    ctx.lineTo(center - half, top + radius * 0.55);
    ctx.closePath();
    ctx.fill();
  }
  ctx.textAlign = "center";
  ctx.fillStyle = "#ffe2a0";
  ctx.font = Math.round(radius * 0.36) + "px Georgia, serif";
  ctx.fillText("✦", center, badgeY - radius * 0.45);
  ctx.fillStyle = "#fff0ce";
  ctx.font = "italic " + Math.round(width * 0.065) + "px Georgia, serif";
  ctx.fillText("A little holiday magic,", center, height * 0.62, width * 0.84);
  ctx.fillText("just for you.", center, height * 0.68, width * 0.84);
  ctx.fillStyle = "#f2d095";
  ctx.font = "600 " + Math.round(width * 0.04) + "px system-ui, sans-serif";
  ctx.fillText("HAPPY HOLIDAYS", center, height * 0.78, width * 0.84);
}

function teamPose(progress, top, width, height, foot, touchX) {
  const teamWidth = width * 1.34;
  const teamHeight = teamWidth / 3;
  const contactY = top + height * 0.44;
  if (progress < 0.27) {
    const fly = interval(progress, 0, 0.27);
    return {
      x: lerp(sceneWidth + teamWidth, -teamWidth, fly),
      y: top + height * (0.06 + Math.sin(fly * Math.PI) * 0.23),
      angle: Math.sin(fly * 6) * 0.12,
      sx: -1,
      sy: 1,
      opacity: 1,
      width: teamWidth,
      height: teamHeight,
    };
  }
  const approach = ease(interval(progress, 0.27, 0.38));
  const splat = interval(progress, 0.38, 0.41);
  const slide = interval(progress, 0.5, 0.72) ** 2;
  const settle = ease(interval(progress, 0.72, 0.76));
  const sx = lerp(lerp(1, 0.3, splat), 0.57, settle);
  const sy = lerp(lerp(1, 1.4, splat), 0.83, settle);
  const y = lerp(lerp(top - 25, contactY, approach), foot - (teamHeight * sy) / 2, slide);
  return {
    x: lerp(-teamWidth, touchX - teamWidth * sx * 0.46, approach),
    y,
    angle: 0,
    sx,
    sy,
    opacity: 1 - interval(progress, 0.76, 0.81),
    width: teamWidth,
    height: teamHeight,
  };
}

function impactStars(ctx, x, y, progress) {
  if (progress <= 0.38 || progress >= 0.48) return;
  const amount = interval(progress, 0.38, 0.48);
  ctx.save();
  ctx.globalAlpha = 1 - amount;
  ctx.textAlign = "center";
  ctx.font = "28px Georgia, serif";
  for (let i = 0; i < 9; i++) {
    const angle = (i * Math.PI * 2) / 9;
    ctx.fillStyle = lightColors[i % lightColors.length];
    const radius = 8 + amount * (42 + (i % 3) * 18);
    ctx.fillText(i % 3 ? "✦" : "✧", x + Math.cos(angle) * radius, y + Math.sin(angle) * radius);
  }
  ctx.restore();
}

export function createHolidayCardScene(loadImage) {
  const images = new Map();
  const leaf = document.createElement("canvas");
  leaf.width = 380;
  leaf.height = 532;
  const leafCtx = leaf.getContext("2d");
  const image = (name) => {
    if (!images.has(name)) images.set(name, loadImage(assetRoot + name));
    return images.get(name);
  };
  const loaded = (img) => img.complete && img.naturalWidth > 0;
  const cardImages = (card) => ({
    winter: image("winter-wonderland.webp"),
    cover: image(card.cover + ".webp"),
    sleigh: image("santa-sleigh.webp?v=2"),
  });
  return {
    ready(card) {
      return Object.values(cardImages(card)).every(loaded);
    },
    draw(ctx, card, seconds, duration, height) {
      const { winter, cover, sleigh } = cardImages(card);
      // Leave time to read the open card and see the falling bulbs before the loop resets.
      const openAt = duration - limit(duration * 0.29, 2.6, 4);
      const progress = limit((seconds * 0.91) / openAt);
      const insideTime = Math.max(0, seconds - (openAt * 0.81) / 0.91);
      ctx.save();
      ctx.fillStyle = "#153a54";
      ctx.fillRect(0, 0, sceneWidth, height);
      if (loaded(winter)) frameArt(ctx, winter, 0, 0, sceneWidth, height, "cover");
      snow(ctx, height, seconds);
      const width = Math.min(374, (height * 0.58) / 1.4);
      const pageHeight = width * 1.4;
      const y = (height - pageHeight) / 2 + height * 0.02;
      const partial = ease(interval(progress, 0.27, 0.38));
      const open = ease(interval(progress, 0.81, 0.91));
      const angle = ((42 * partial + 138 * open) * Math.PI) / 180;
      const hinge = lerp((sceneWidth - width) / 2, sceneWidth / 2, open);
      const shadow = ctx.createRadialGradient(
        sceneWidth / 2,
        y + pageHeight + 10,
        0,
        sceneWidth / 2,
        y + pageHeight + 10,
        width,
      );
      shadow.addColorStop(0, "#03152288");
      shadow.addColorStop(1, "#03152200");
      ctx.save();
      ctx.translate(sceneWidth / 2, y + pageHeight + 10);
      ctx.scale(1, 0.12);
      ctx.translate(-sceneWidth / 2, -y - pageHeight - 10);
      ctx.fillStyle = shadow;
      ctx.fillRect(sceneWidth / 2 - width, y + pageHeight + 10 - width, width * 2, width * 2);
      ctx.restore();

      if (partial > 0) note(ctx, hinge, y, width, pageHeight, card);
      leafCtx.clearRect(0, 0, leaf.width, leaf.height);
      if (angle < Math.PI / 2) {
        box(leafCtx, 0, 0, leaf.width, leaf.height, 20, "#e9c983");
        box(leafCtx, 4, 4, leaf.width - 8, leaf.height - 8, 17, "#08171d");
        leafCtx.strokeStyle = "#b49858";
        leafCtx.strokeRect(22, 22, leaf.width - 44, leaf.height - 44);
        if (loaded(cover))
          frameArt(leafCtx, cover, 26, 26, leaf.width - 52, leaf.height - 52, "contain");
      } else {
        insideCover(leafCtx, leaf.width, leaf.height, insideTime);
      }
      const projected = Math.cos(angle) * width;
      const span = Math.abs(projected);
      if (span >= 1) {
        const start = Math.min(hinge, hinge + projected);
        if (span >= width * 0.995) ctx.drawImage(leaf, start, y, span, pageHeight);
        else {
          // Draw the hinged face with perspective as it rotates around the spine.
          const strips = 38;
          for (let i = 0; i < strips; i++) {
            const fraction = i / strips;
            const edge = projected > 0 ? fraction : 1 - fraction;
            const stretch = 1 + Math.sin(angle) * edge * 0.085;
            ctx.drawImage(
              leaf,
              fraction * leaf.width,
              0,
              leaf.width / strips,
              leaf.height,
              start + span * fraction,
              y + (pageHeight * (1 - stretch)) / 2,
              span / strips + 0.35,
              pageHeight * stretch,
            );
          }
        }
      }
      const touchX = (sceneWidth - width) / 2 + Math.cos((42 * Math.PI) / 180) * width * 0.75;
      const team = teamPose(progress, y, width, pageHeight, height - 32, touchX);
      if (loaded(sleigh) && team.opacity > 0) {
        ctx.save();
        ctx.globalAlpha = team.opacity;
        ctx.translate(team.x, team.y);
        ctx.rotate(team.angle);
        ctx.scale(team.sx, team.sy);
        ctx.drawImage(sleigh, -team.width / 2, -team.height / 2, team.width, team.height);
        ctx.restore();
      }
      impactStars(ctx, touchX, y + pageHeight * 0.44, progress);
      ctx.restore();
    },
  };
}
