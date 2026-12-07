import { AdPalette } from "./ad-palette.js";
import { CHARACTER_CATALOG } from "./character-catalog.js";
import { MOTION_PRESETS, SceneEffects } from "./scene-effects.js";
import { FontLibrary } from "./fonts.js";
import { PROJECT_SCHEMA_VERSION, migrateAdProject } from "./project-version.js";
import { CAPTION_PLATFORMS } from "../ad-studio-rules.mjs";
import { exportAdVideo } from "./video-export.js";
import { renderMarketingAd, initMarketing, syncHolidayCardControls } from "./marketing-layout.js";
import { updateCharacterSelection, initCharacterGallery } from "./character-gallery.js";
import { initAITools } from "./ai-tools.js";
import { syncSocialCopy, initSocialPublishing, useGeneratedVideo } from "./social-publish.js";
import {
  cleanPageBackground,
  paintPageBackground,
  createBackgroundEditor,
} from "./page-background.js";
import { initTemplateLibrary, cleanDocument, paintTemplateBackground } from "./template-library.js";
import { createDesignLayers, sanitizeLayers } from "./design-layers.js";
import { initEmojiPicker } from "./emoji-picker.js";
import { cleanHolidayCard, createHolidayCardScene } from "./holiday-card-scene.js";

("use strict");
const $ = (id) => document.getElementById(id),
  canvas = $("scene");
let ctx = canvas.getContext("2d");
const subjectLayer = document.createElement("canvas");
const CANVAS_WIDTH = 1080;
export let state = {
    layout: "popout",
    model: "sir-shroomalot",
    motion: "none",
    showCharacter: false,
    brand: "Pixel Shroom Studio",
    headline: "Art that breaks the frame.",
    captionFont: "Arial",
    captionFontSize: 28,
    captionWeight: "700",
    captionAlign: "left",
    socialTitle: "",
    socialCaption: "",
    youtubePrivacy: "public",
    pinterestBoard: "",
    channelCaptions: {},
    aiGenerated: true,
    cta: "Explore the collection ↗",
    website: "pixelshroomstudio.com",
    platform: "Instagram",
    depth: 100,
    size: 90,
    duration: 6,
    ratio: "portrait",
    shadows: true,
    characterImage: null,
    bgImage: null,
    outerImage: null,
    logoImage: null,
    artworkPlacement: "template",
    bgFit: "contain",
    bgZoom: 100,
    bgX: 50,
    bgY: 50,
    bgDim: 15,
    bgBlur: 0,
    subjectX: 0,
    subjectY: 0,
    characterName: "Sir Shroomalot",
    weatherType: "snow",
    weatherLayer: "both",
    weatherDensity: 65,
    weatherSpeed: 100,
    weatherWind: 15,
    burnOrigin: "bottom",
    burnIntensity: 65,
    burnSmoke: true,
    burnEmbers: true,
    emberAmount: 45,
  },
  t = 0,
  playing = true,
  last = 0,
  orbit = 0,
  tilt = 0,
  drag = null,
  recording = false;
const PLAYBACK_RATE = 0.5;
const BUNDLED_ARTWORK = "/admin-ad-studio/assets/campaign-art/orbit-roast.webp";
const OLD_BUNDLED_ARTWORK = "/assets/campaigns/orbit-roast.webp";
const BUNDLED_LOGO = "/assets/pixel-shroom-logo-128.webp";
state.holidayCard = null;
state.layers = [];
state.templateDocument = null;
state.freeformBackground = null;
state.palette = AdPalette.defaultPalette;
state.paletteName = "";
const defaults = { ...state };
state.channelCaptions = {};
let paletteTheme = AdPalette.roles(state.palette);
let renderedPalette = state.palette;
const designLayers = createDesignLayers({
  getLayers: () => state.layers,
  setLayers: (layers) => {
    state.layers = layers;
    if (state.layout === "freeform" && state.templateDocument) {
      const d = state.templateDocument;
      state.templateDocument = {
        ...d,
        pages: d.pages.map((p, i) => (i === d.page ? { ...p, layers } : p)),
      };
    }
    updateRenderRevision();
  },
  canvas,
  getHeight: logicalHeightAccessor,
  getPalette: () => paletteTheme,
  prepareImage,
  requestPreview,
  toast,
  loadFont: (family) =>
    FontLibrary.valid(family)
      ? FontLibrary.load(family)
      : FontLibrary.catalogReady.then(() => FontLibrary.load(family)),
  fontReady: FontLibrary.readyForLayer,
});
function logicalHeightAccessor() {
  return (canvas.height * 864) / canvas.width;
}
const syncPaletteEditor = AdPalette.editor((colors, name) => {
  state.palette = colors;
  state.paletteName = name;
  sync();
});

function toast(s) {
  $("toast").textContent = s;
  $("toast").style.display = "block";
  setTimeout(() => ($("toast").style.display = "none"), 3500);
}
function rounded(x, y, w, h, r, fill) {
  ctx.beginPath();
  ctx.roundRect(x, y, w, h, r);
  ctx.fillStyle = fill;
  ctx.fill();
}
const emojiFontStack =
  '"Apple Color Emoji", "Segoe UI Emoji", "Noto Color Emoji", "Noto Emoji", sans-serif';
const graphemeSegmenter =
  typeof Intl.Segmenter === "function"
    ? new Intl.Segmenter(undefined, { granularity: "grapheme" })
    : null;
const graphemes = (value) =>
  graphemeSegmenter
    ? Array.from(graphemeSegmenter.segment(value), (part) => part.segment)
    : Array.from(value);
const emojiPattern = /\p{Extended_Pictographic}|\p{Regional_Indicator}|\u20e3/u;
const runCache = new Map();
function textRuns(value) {
  if (runCache.has(value)) return runCache.get(value);
  const runs = [];
  for (const cluster of graphemes(value)) {
    // An explicit text-presentation selector must remain a text glyph.
    const emoji = !cluster.includes("\ufe0e") && emojiPattern.test(cluster);
    const previous = runs.at(-1);
    if (previous && previous.emoji === emoji) previous.value += cluster;
    else runs.push({ value: cluster, emoji });
  }
  if (runCache.size > 1024) runCache.clear();
  runCache.set(value, runs);
  return runs;
}
function fontForRun(run, size, family, weight) {
  return run.emoji
    ? `400 ${size}px ${emojiFontStack}`
    : `${FontLibrary.weight(family, weight)} ${size}px "${family}", ${emojiFontStack}`;
}
function measureTextRuns(value, size, family, weight) {
  let width = 0;
  for (const run of textRuns(value)) {
    ctx.font = fontForRun(run, size, family, weight);
    width += ctx.measureText(run.value).width;
  }
  return width;
}
function text(s, x, y, size, color = "#fff", weight = 500, family = "sans-serif", maxWidth = 0) {
  ctx.save();
  ctx.fillStyle = color;
  let width = measureTextRuns(s, size, family, weight);
  while (maxWidth && size > 8 && width > maxWidth) {
    size--;
    width = measureTextRuns(s, size, family, weight);
  }
  let cursor =
    x -
    (ctx.textAlign === "center"
      ? width / 2
      : ctx.textAlign === "right" || ctx.textAlign === "end"
        ? width
        : 0);
  ctx.textAlign = "left";
  for (const run of textRuns(s)) {
    ctx.font = fontForRun(run, size, family, weight);
    ctx.fillText(run.value, cursor, y);
    cursor += ctx.measureText(run.value).width;
  }
  ctx.restore();
}
function setText(id, value) {
  const element = $(id);
  if (element.textContent !== value) element.textContent = value;
}

const captionLayouts = new Map();
let captionOverflow = false;
const textLineAdvance = (row, size) => (row ? size * 1.19 : size * 0.42);
function measureCaption(s, w, h = Infinity, minimum = 14) {
  const family = s.captionFont || "Arial",
    requested = Number(s.captionFontSize) || 28;
  const weight = FontLibrary.weight(family, s.captionWeight || "700");
  const key = JSON.stringify([
    s.headline,
    requested,
    family,
    weight,
    w,
    h,
    minimum,
    FontLibrary.generation,
  ]);
  if (captionLayouts.has(key)) return captionLayouts.get(key);
  let size = requested;
  function wrap() {
    ctx.save();
    const rows = [];
    const widthOf = (value) => measureTextRuns(value, size, family, weight);
    // Keep intentional paragraphs and bullets without spending an entire
    // line of artwork space on each blank separator.
    if (s.headline.trim()) {
      for (const paragraph of s.headline.trim().split(/\r?\n/)) {
        let line = "";
        for (const word of paragraph.split(/\s+/).filter(Boolean)) {
          const next = line ? line + " " + word : word;
          if (widthOf(next) <= w) {
            line = next;
            continue;
          }
          if (line) rows.push(line);
          line = "";
          for (const char of graphemes(word)) {
            if (line && widthOf(line + char) > w) {
              rows.push(line);
              line = "";
            }
            line += char;
          }
        }
        if (line || (rows.length && rows.at(-1) !== "")) rows.push(line);
      }
    }
    ctx.restore();
    return rows;
  }
  let rows = wrap();
  const required = () =>
    rows.length ? rows.reduce((sum, row) => sum + textLineAdvance(row, size), 0) + 6 : 0;
  const minSize = Math.min(requested, minimum);
  while (size > minSize && required() > h) {
    size--;
    rows = wrap();
  }
  const height = required(),
    overflow = height > h;
  const layout = { size, rows, height, overflow, family, weight, requested };
  if (captionLayouts.size >= 32) captionLayouts.clear();
  captionLayouts.set(key, layout);
  return layout;
}
function drawCaption(s, x, y, w, h) {
  const { size, rows, overflow, family, weight, requested } = measureCaption(s, w, Math.max(0, h));
  ctx.save();
  ctx.beginPath();
  ctx.rect(x, y, w, Math.max(0, h));
  ctx.clip();
  ctx.textAlign = s.captionAlign || "left";
  const anchor = s.captionAlign === "center" ? x + w / 2 : s.captionAlign === "right" ? x + w : x;
  let offset = 0;
  for (const row of rows) {
    const advance = textLineAdvance(row, size);
    if (offset + advance + 6 > h) break;
    if (row) text(row, anchor, y + offset + size, size, s.textColor, weight, family);
    offset += advance;
  }
  ctx.restore();
  captionOverflow = overflow;
  const warning =
    "Too much on-image text for this social format. Shorten the on-image copy or put the longer message in Social post text.";
  setText(
    "captionFit",
    overflow
      ? warning
      : size < requested
        ? "Balanced image and copy at " + size + "px (selected maximum " + requested + "px)."
        : "Caption uses " + size + "px on the ad.",
  );
  setText("fit-status", overflow ? warning : "");
}
const characters = {};
for (const entry of CHARACTER_CATALOG) {
  const img = loadImage(entry.src);
  characters[entry.id] = img;
}
const isCharacterModel = (model) => model === "custom" || Object.hasOwn(characters, model);
let characterUpload = null,
  backdrop = null,
  outerBackdrop = null,
  brandLogo = null;
let characterHitArea = null;
const extraControls = [
  "captionFont",
  "captionFontSize",
  "captionWeight",
  "captionAlign",
  "artworkPlacement",
  "bgFit",
  "bgZoom",
  "bgX",
  "bgY",
  "bgDim",
  "bgBlur",
  "weatherType",
  "weatherLayer",
  "weatherDensity",
  "weatherSpeed",
  "weatherWind",
  "burnOrigin",
  "burnIntensity",
  "burnSmoke",
  "burnEmbers",
  "emberAmount",
];
function coverImage(
  image,
  x,
  y,
  width,
  height,
  zoom = 100,
  horizontal = 50,
  vertical = 50,
  fit = "cover",
) {
  const scaleToFit = fit === "contain" ? Math.min : Math.max;
  const scale = (scaleToFit(width / image.naturalWidth, height / image.naturalHeight) * zoom) / 100;
  const drawnWidth = image.naturalWidth * scale;
  const drawnHeight = image.naturalHeight * scale;
  ctx.drawImage(
    image,
    x + ((width - drawnWidth) * horizontal) / 100,
    y + ((height - drawnHeight) * vertical) / 100,
    drawnWidth,
    drawnHeight,
  );
}

function paintCanvas(height) {
  ctx.fillStyle = paletteTheme.canvas;
  ctx.fillRect(0, 0, 864, height);
  if (outerBackdrop?.complete && outerBackdrop.naturalWidth) {
    coverImage(outerBackdrop, 0, 0, 864, height);
  }
}

function paintArtwork(x, y, width, height, zoom = Number(state.bgZoom)) {
  const gradient = ctx.createLinearGradient(x, y, x + width, y + height);
  gradient.addColorStop(0, paletteTheme.post);
  gradient.addColorStop(1, paletteTheme.scene);
  ctx.fillStyle = gradient;
  ctx.fillRect(x, y, width, height);
  if (backdrop?.complete && backdrop.naturalWidth) {
    ctx.save();
    ctx.filter = `blur(${state.bgBlur}px)`;
    // Whole-image mode must never crop, even when a previous cover-mode
    // project stored an enlarged zoom value.
    coverImage(
      backdrop,
      x,
      y,
      width,
      height,
      state.bgFit === "contain" ? 100 : zoom,
      Number(state.bgX),
      Number(state.bgY),
      state.bgFit,
    );
    ctx.restore();
    ctx.fillStyle = `rgba(0,0,0,${Number(state.bgDim) / 100})`;
    ctx.fillRect(x, y, width, height);
  }
}

const canvasHeights = { square: 1080, story: 1920, portrait: 1350 };
const MARKETING_WIDTH = 752;
const ART_TOP = 132,
  CAPTION_GAPS = 48,
  FOOTER_SPACE = 148;
function naturalArtworkHeight(width) {
  return backdrop?.complete && backdrop.naturalWidth
    ? (width * backdrop.naturalHeight) / backdrop.naturalWidth
    : (width * 2) / 3;
}
function updateCanvasSize() {
  const d = state.templateDocument;
  const custom = state.ratio === "template" && state.layout === "freeform" && d;
  const width = custom ? Math.round(d.width / 2) * 2 : CANVAS_WIDTH;
  const height = custom ? Math.round(d.height / 2) * 2 : canvasHeights[state.ratio] || 1350;
  if (canvas.width !== width || canvas.height !== height) {
    canvas.width = width;
    canvas.height = height;
  }
  canvas.parentElement.style.setProperty("--scene-aspect", width / height);
  setText("output-size", width + " × " + height + " px");
}
const logicalHeight = () => (canvas.height * 864) / canvas.width;
const activeHolidayCard = () => (state.layout === "marketing" ? state.holidayCard : null);
const holidayCardScene = createHolidayCardScene(loadImage);
const hasCharacter = () =>
  state.layout === "popout" ||
  (state.layout === "marketing" && !activeHolidayCard() && state.showCharacter);
const characterImage = () => (state.model === "custom" ? characterUpload : characters[state.model]);

function artworkRect(height) {
  const marketing = state.layout === "marketing";
  if (marketing && state.artworkPlacement === "canvas" && state.bgImage) {
    return { x: 0, y: 0, w: 864, h: height, edge: height };
  }
  if (marketing) {
    const y = ART_TOP;
    const story = state.ratio === "story";
    const buttonY = story ? height * 0.77 - 115 : height - FOOTER_SPACE;
    const available = Math.max(1, buttonY - y - CAPTION_GAPS);
    const copyWidth = story ? 688 : MARKETING_WIDTH;
    // Use the true artwork aspect and wrapped caption measurements together.
    // When copy is long, reserve roughly half of the content area for art
    // rather than letting the selected font size turn it into a thumbnail.
    const naturalHeight =
      state.bgFit === "contain" ? naturalArtworkHeight(MARKETING_WIDTH) : available;
    const idealArt = Math.min(naturalHeight, available * 0.56);
    const minimumArt = Math.min(naturalHeight, available * 0.42);
    const preferredCopyHeight = Math.max(80, available - idealArt);
    const maximumCopyHeight = Math.max(preferredCopyHeight, available - minimumArt);
    let layout = measureCaption(state, copyWidth, preferredCopyHeight, 18);
    if (layout.overflow) layout = measureCaption(state, copyWidth, maximumCopyHeight, 14);
    const textHeight = Math.min(maximumCopyHeight, Math.max(80, layout.height));
    const maxWidth = MARKETING_WIDTH,
      maxHeight = Math.max(1, available - textHeight);
    let w = maxWidth,
      h = maxHeight;
    if (state.bgFit === "contain" && backdrop?.complete && backdrop.naturalWidth) {
      const scale = Math.min(maxWidth / backdrop.naturalWidth, maxHeight / backdrop.naturalHeight);
      w = backdrop.naturalWidth * scale;
      h = backdrop.naturalHeight * scale;
    }
    const stacked = { x: (864 - w) / 2, y, w, h, edge: y + h };
    // Tall artwork and long copy can waste the side space in a stacked
    // feed post. Choose a split body only when the image becomes visibly
    // larger and the caption remains comfortably readable.
    if (
      state.ratio !== "story" &&
      state.bgFit === "contain" &&
      naturalHeight > MARKETING_WIDTH &&
      state.headline.length > 160
    ) {
      const bodyHeight = buttonY - y - 18;
      const stackedCopy = measureCaption(state, copyWidth, buttonY - stacked.edge - CAPTION_GAPS);
      let best = null;
      for (const fraction of [0.4, 0.44, 0.48, 0.52, 0.56]) {
        const columnWidth = MARKETING_WIDTH * fraction;
        const copyX = 56 + columnWidth + 22;
        const columnCopyWidth = 808 - copyX;
        const copy = measureCaption(state, columnCopyWidth, bodyHeight, 14);
        if (copy.overflow) continue;
        const maxArtHeight = naturalArtworkHeight(columnWidth);
        const artHeight = Math.min(bodyHeight, maxArtHeight);
        const artWidth = (columnWidth * artHeight) / maxArtHeight;
        const area = artHeight * artWidth;
        const minimumReadable = Math.max(18, stackedCopy.size - 1);
        if (
          area < stacked.w * stacked.h * 1.18 ||
          copy.size < Math.min(Number(state.captionFontSize), minimumReadable)
        )
          continue;
        const score = Math.sqrt(area) * Math.sqrt(copy.size);
        if (!best || score > best.score)
          best = {
            x: 56 + (columnWidth - artWidth) / 2,
            y: y + (bodyHeight - artHeight) / 2,
            w: artWidth,
            h: artHeight,
            copy: {
              x: copyX,
              y: y + (bodyHeight - copy.height) / 2,
              w: columnCopyWidth,
              h: copy.height + 0.1,
            },
            score,
          };
      }
      if (best) return { ...best, edge: best.y + best.h };
    }
    return stacked;
  }
  const y = 172,
    h = Math.min(440, height * 0.36);
  return { x: 122, y, w: 620, h, edge: y + h };
}

function characterCenterY(rect) {
  return Math.round(rect.y + rect.h * 0.49);
}

function syncPlacement(x = state.subjectX, y = state.subjectY) {
  const height = logicalHeight();
  const anchorY = characterCenterY(artworkRect(height));
  const previousX = state.subjectX,
    previousY = state.subjectY;
  state.subjectX = Math.round(Math.max(-432, Math.min(432, Number(x) || 0)));
  state.subjectY = Math.round(Math.max(-anchorY, Math.min(height - anchorY, Number(y) || 0)));
  $("subjectY").min = -anchorY;
  $("subjectY").max = height - anchorY;
  $("subjectX").value = state.subjectX;
  $("subjectY").value = state.subjectY;
  $("subjectXOut").value = Math.round(((432 + state.subjectX) / 864) * 100) + "%";
  $("subjectYOut").value = Math.round(((anchorY + state.subjectY) / height) * 100) + "%";
  $("sizeOut").value = state.size + "%";
  if (previousX !== state.subjectX || previousY !== state.subjectY) updateRenderRevision();
}

function paintCharacter(rect, height) {
  characterHitArea = null;
  if (state.motion !== "none") SceneEffects.before(ctx, state, t, rect, paletteTheme.post);
  const image = characterImage();
  if (hasCharacter() && image?.complete && image.naturalWidth) {
    const { u, emerge, bob, angle, slideX } = SceneEffects.motion(t, state);
    const reach = (emerge * Number(state.depth)) / 100;
    const h = ((rect.h * 0.73 * Number(state.size)) / 90) * (1 + reach * 0.78);
    const w = ((h * image.naturalWidth) / image.naturalHeight) * (1 + Math.sin(orbit) * 0.12);
    const drawnHeight = h * (1 - Math.abs(tilt) * 0.07);
    const x = 432 + state.subjectX + Math.sin(u * 6.28) * reach * 8 + slideX;
    const y = Math.max(
      0,
      Math.min(height, characterCenterY(rect) + state.subjectY + reach * rect.h * 0.32 + bob),
    );
    const rotation = angle + orbit * 0.1;
    const c = Math.abs(Math.cos(rotation)),
      s = Math.abs(Math.sin(rotation));
    characterHitArea = { x, y, w: c * w + s * drawnHeight, h: s * w + c * drawnHeight };

    const effects =
      state.motion === "melt" || state.motion === "explode" || state.motion === "glitch";
    if (effects && (subjectLayer.width !== canvas.width || subjectLayer.height !== canvas.height)) {
      subjectLayer.width = canvas.width;
      subjectLayer.height = canvas.height;
    }
    const layer = effects ? subjectLayer.getContext("2d") : ctx;
    if (effects) {
      const scale = canvas.width / 864;
      layer.setTransform(scale, 0, 0, scale, 0, 0);
      layer.clearRect(0, 0, 864, height);
    }
    layer.save();
    layer.translate(x, y);
    layer.rotate(rotation);
    if (state.shadows) {
      layer.shadowColor = "#10191365";
      layer.shadowBlur = Math.min(22, h * 0.04);
      layer.shadowOffsetY = Math.min(16, h * 0.035);
    }
    layer.drawImage(image, -w / 2, -drawnHeight / 2, w, drawnHeight);
    layer.restore();

    if (effects)
      SceneEffects.subject(ctx, subjectLayer, state, t, {
        cx: x,
        cy: y,
        size: h,
        width: w,
        height: drawnHeight,
      });
  }
  if (state.motion !== "none") SceneEffects.after(ctx, state, t, rect);
}

function draw() {
  if (!recording) updateCanvasSize();
  captionOverflow = false;
  if (state.layout === "marketing" && state.artworkPlacement === "canvas" && state.bgImage) {
    setText("fit-status", "");
    setText(
      "captionFit",
      "Full canvas uses your finished image; editor copy stays in the social post text.",
    );
  }
  const s = canvas.width / 864;
  ctx.setTransform(s, 0, 0, s, 0, 0);
  const h = logicalHeight();
  const holidayCard = activeHolidayCard();
  if (holidayCard) {
    setText("fit-status", "");
    setText("captionFit", "");
    holidayCardScene.draw(ctx, holidayCard, t / PLAYBACK_RATE, state.duration / PLAYBACK_RATE, h);
    designLayers.paint(ctx, h, t / PLAYBACK_RATE);
    updatePlaybackClock();
    return;
  }
  paintCanvas(h);
  if (state.layout === "freeform") {
    setText("fit-status", "");
    setText("captionFit", "Freeform designs use independent text layers.");
    const background = getFreeformBackground();
    if (background) paintPageBackground(ctx, background, 864, h, currentPageBackgroundImage());
    else if (state.bgImage) paintArtwork(0, 0, 864, h);
    designLayers.paint(ctx, h, t / PLAYBACK_RATE);
    updatePlaybackClock();
    return;
  }
  if (state.layout === "marketing") {
    renderMarketingAd(ctx, state, t, h, brandLogo);
    paintCharacter(artworkRect(h), h);
    designLayers.paint(ctx, h, t / PLAYBACK_RATE);
    updatePlaybackClock();
    return;
  }
  const px = 104,
    pw = 656,
    py = 62,
    ph = h - 124;
  const { post, ink, outline, button, buttonInk } = paletteTheme;
  const rect = artworkRect(h);
  const { x, y, w, h: mediaHeight, edge } = rect;
  ctx.save();
  ctx.shadowColor = "#0005";
  ctx.shadowBlur = 28;
  ctx.shadowOffsetY = 12;
  rounded(px, py, pw, ph, 18, outline);
  ctx.restore();
  rounded(px + 1, py + 1, pw - 2, ph - 2, 17, post);
  let brandX = px + 29;
  if (brandLogo?.complete && brandLogo.naturalWidth) {
    ctx.save();
    ctx.beginPath();
    ctx.arc(px + 51, py + 53, 25, 0, Math.PI * 2);
    ctx.clip();
    coverImage(brandLogo, px + 26, py + 28, 50, 50);
    ctx.restore();
    brandX = px + 91;
  }
  text(state.brand, brandX, py + 47, 22, ink, 700, state.captionFont, pw - 156);
  text(state.platform, brandX, py + 73, 15, ink);
  text("•••", px + pw - 60, py + 55, 25, ink);

  ctx.save();
  ctx.beginPath();
  ctx.roundRect(x, y, w, mediaHeight, 5);
  ctx.clip();
  paintArtwork(x, y, w, mediaHeight);
  ctx.restore();

  const story = state.ratio === "story";
  const buttonY = story ? h * 0.77 - 115 : h - 171;
  const copyY = story ? edge + 30 : Math.max(edge + 30, h - 300);
  drawCaption({ ...state, textColor: ink }, px + 30, copyY, pw - 60, buttonY - 20 - copyY);
  if (state.cta.trim()) {
    rounded(px + 28, buttonY, pw - 56, 55, 8, button);
    text(state.cta, px + 49, buttonY + 35, 20, buttonInk, 700, state.captionFont, pw - 100);
  }
  text(
    state.website,
    px + 30,
    story ? buttonY + 83 : h - 88,
    15,
    ink,
    400,
    state.captionFont,
    pw - 60,
  );
  paintCharacter(rect, h);
  designLayers.paint(ctx, h, t / PLAYBACK_RATE);
  updatePlaybackClock();
}

function updatePlaybackClock() {
  setText(
    "time",
    (t / PLAYBACK_RATE).toFixed(1) + " / " + (state.duration / PLAYBACK_RATE).toFixed(1) + "s",
  );
  const seek = $("seek"),
    value = (t / PLAYBACK_RATE).toFixed(2);
  if (Number(seek.value) !== Number(value)) seek.value = value;
}

const renderFields = Object.keys(defaults).filter(
  (key) =>
    ![
      "socialTitle",
      "socialCaption",
      "channelCaptions",
      "youtubePrivacy",
      "pinterestBoard",
      "aiGenerated",
      "paletteName",
      "characterName",
    ].includes(key),
);
let renderRevision = 0;
let lastVisual;
function updateRenderRevision() {
  const visual = [...renderFields.map((key) => state[key]), orbit, tilt];
  if (lastVisual && visual.every((value, i) => Object.is(value, lastVisual[i]))) return;
  lastVisual = visual;
  renderRevision++;
  requestPreview();
}

let previewFrame = 0;
let previewDirty = true;
function canPreview() {
  return !$("editorPage").hidden && !document.hidden && !recording;
}
function requestPreview() {
  previewDirty = true;
  if (!previewFrame && canPreview()) previewFrame = requestAnimationFrame(frame);
}
function frame(now) {
  previewFrame = 0;
  if (!canPreview()) {
    last = 0;
    return;
  }
  if (previewDirty || (playing && !drag && (!last || now - last >= 1000 / 30 - 0.25))) {
    if (last && playing && !drag) t = (t + ((now - last) / 1000) * PLAYBACK_RATE) % state.duration;
    last = now;
    const dirty = previewDirty;
    previewDirty = false;
    if (
      dirty ||
      activeHolidayCard() ||
      state.motion !== "none" ||
      designLayers.hasAnimation() ||
      playing === false ||
      lastPaintedRevision !== renderRevision
    ) {
      draw();
      lastPaintedRevision = renderRevision;
    } else updatePlaybackClock();
  }
  if (playing && !drag) previewFrame = requestAnimationFrame(frame);
}
let lastPaintedRevision = -1;
document.addEventListener("visibilitychange", () => {
  last = 0;
  requestPreview();
});
const regularControls = [
  "brand",
  "headline",
  "cta",
  "website",
  "platform",
  "depth",
  "size",
  "duration",
  "ratio",
  "shadows",
  "showCharacter",
];

function sync() {
  document.body.dataset.adLayout = state.layout;
  document.body.classList.toggle("holiday-card-mode", Boolean(activeHolidayCard()));
  $("creative-layout").value = state.layout;
  syncSocialCopy();
  if (renderedPalette !== state.palette) {
    renderedPalette = state.palette;
    paletteTheme = AdPalette.roles(state.palette);
  }
  syncPaletteEditor(state.palette, state.paletteName, paletteTheme);
  FontLibrary.sync(state, paletteTheme);

  const isPopout = state.layout === "popout";
  if (
    !Object.hasOwn(canvasHeights, state.ratio) &&
    !(state.ratio === "template" && state.templateDocument && state.layout === "freeform")
  )
    state.ratio = "portrait";
  const hasTemplateSize = !!state.templateDocument && state.layout === "freeform",
    existingOption = $("template-ratio-option");
  if (hasTemplateSize && !existingOption) {
    const option = new Option("Original template size", "template");
    option.id = "template-ratio-option";
    $("ratio").append(option);
  } else if (!hasTemplateSize && existingOption) existingOption.remove();
  const visible = hasCharacter();
  $("characterSection").hidden =
    $("character-placement").hidden =
    $("character-stage-note").hidden =
      !visible;
  $("depth-setting").hidden = state.motion === "none";
  canvas.classList.toggle("character-visible", visible);
  updateCharacterSelection();

  $("artwork-title").textContent = isPopout ? "Scene background" : "Campaign artwork";
  $("bgAdjust").hidden = !state.bgImage;
  $("artwork-placement-help").hidden = isPopout;
  $("artwork-placement-help").textContent =
    state.artworkPlacement === "canvas"
      ? "Full canvas shows your artwork without an extra logo, headline or button."
      : "The artwork area automatically fits the complete image between the brand header and the caption and button.";
  for (const id of ["bgZoom", "bgX", "bgY"]) $(id).disabled = state.bgFit === "contain";
  $("clearBg").hidden = !state.bgImage;
  $("clearOuter").hidden = !state.outerImage;
  $("clearLogo").hidden = !state.logoImage;

  const motion = MOTION_PRESETS.find((preset) => preset.id === state.motion);
  $("motionHint").textContent = motion?.description || "";
  $("effectSettings").hidden = !["weather", "page-burn"].includes(state.motion);
  $("weatherSettings").hidden = state.motion !== "weather";
  $("burnSettings").hidden = state.motion !== "page-burn";
  $("effectTitle").textContent = state.motion === "weather" ? "Weather settings" : "Burn settings";
  for (const id of [...regularControls, ...extraControls]) {
    const input = $(id);
    const value = state[id];
    if (input.type === "checkbox") input.checked = value;
    else input.value = id === "duration" ? Number(value) / PLAYBACK_RATE : value;
  }
  $("depthOut").value = state.depth + "%";
  $("durationOut").value = Number(state.duration) / PLAYBACK_RATE + "s";
  $("seek").max = Number(state.duration) / PLAYBACK_RATE;
  updateCanvasSize();
  $("safe-zone-control").hidden = state.ratio !== "story";
  $("safe-zone-guide").hidden = state.ratio !== "story" || !$("safe-zone").checked;
  syncPlacement();
  updateRenderRevision();
  designLayers.sync();
  templateLibrary?.sync();
  backgroundEditor?.sync(state.layout === "freeform");
  $("legacy-artwork-section").hidden = state.layout === "freeform" || Boolean(activeHolidayCard());
  $("freeform-image-actions").hidden = state.layout !== "freeform";
  for (const button of document.querySelectorAll("[data-motion]")) {
    const selected = button.dataset.motion === state.motion;
    button.classList.toggle("selected", selected);
    button.setAttribute("aria-pressed", selected);
  }
}

for (const id of [...regularControls, ...extraControls]) {
  $(id).addEventListener("input", (event) => {
    const input = event.currentTarget;
    state[id] =
      id === "duration"
        ? Number(input.value) * PLAYBACK_RATE
        : input.type === "checkbox"
          ? input.checked
          : input.value;
    t = Math.min(t, Number(state.duration));
    sync();
  });
}

$("fit-artwork-copy").onclick = () => {
  if (state.layout !== "marketing") return;
  state.artworkPlacement = "template";
  state.bgFit = "contain";
  state.bgZoom = 100;
  sync();
};

$("subjectX").oninput = () => syncPlacement($("subjectX").value, state.subjectY);
$("subjectY").oninput = () => syncPlacement(state.subjectX, $("subjectY").value);

for (const button of document.querySelectorAll("[data-motion]")) {
  button.addEventListener("click", () => {
    state.motion = button.dataset.motion;
    t = 0;
    sync();
    requestPreview();
  });
}

function setPlaying(value) {
  playing = value;
  last = 0;
  requestPreview();
  $("play").textContent = playing ? "Pause" : "Play";
  $("play").setAttribute("aria-label", playing ? "Pause preview" : "Play preview");
}

$("play").onclick = () => {
  if (!recording) setPlaying(!playing);
};
$("restart").onclick = () => {
  if (!recording) {
    t = 0;
    last = 0;
    requestPreview();
  }
};
$("seek").oninput = () => {
  if (recording) return;
  t = Number($("seek").value) * PLAYBACK_RATE;
  setPlaying(false);
};

canvas.onpointerdown = (event) => {
  if (recording || !event.isPrimary || event.button !== 0) return;
  if (designLayers.start(event)) {
    setPlaying(false);
    return;
  }
  if (!hasCharacter() || !characterHitArea) return;
  const bounds = canvas.getBoundingClientRect();
  const sx = 864 / bounds.width,
    sy = logicalHeight() / bounds.height;
  const x = (event.clientX - bounds.left) * sx,
    y = (event.clientY - bounds.top) * sy;
  const area = characterHitArea;
  if (Math.abs(x - area.x) > area.w / 2 || Math.abs(y - area.y) > area.h / 2) return;
  drag = {
    pointer: event.pointerId,
    x: event.clientX,
    y: event.clientY,
    sx,
    sy,
    startX: state.subjectX,
    startY: state.subjectY,
  };
  canvas.setPointerCapture(event.pointerId);
  canvas.classList.add("character-dragging");
};
canvas.onpointermove = (event) => {
  if (designLayers.dragMove(event)) return;
  if (drag?.pointer !== event.pointerId) return;
  syncPlacement(
    drag.startX + (event.clientX - drag.x) * drag.sx,
    drag.startY + (event.clientY - drag.y) * drag.sy,
  );
};
canvas.onlostpointercapture = () => {
  designLayers.end();
  drag = null;
  last = 0;
  canvas.classList.remove("character-dragging");
  requestPreview();
};
function download(blob, name) {
  let url = URL.createObjectURL(blob),
    a = document.createElement("a");
  a.href = url;
  a.download = name;
  a.click();
  setTimeout(() => URL.revokeObjectURL(url), 1000);
}
$("save").onclick = () => {
  const project = JSON.stringify(
    {
      ...state,
      schemaVersion: PROJECT_SCHEMA_VERSION,
      duration: state.duration / PLAYBACK_RATE,
      orbit,
      tilt,
    },
    null,
    2,
  );
  download(
    new Blob([project], { type: "application/json" }),
    state.layout === "freeform"
      ? "design-project.json"
      : state.layout === "marketing"
        ? "campaign-project.json"
        : "popout-project.json",
  );
  toast("Project downloaded as JSON.");
};
$("load").onclick = () => {
  if (!recording) $("projectFile").click();
};
$("projectFile").onchange = async (event) => {
  const file = event.target.files[0];
  event.target.value = "";
  if (!file || recording) return;
  try {
    const original = JSON.parse(await file.text());
    const data = migrateAdProject(original);
    const oldProduct = ["canvas", "box"].includes(original.model);
    if (!isCharacterModel(data.model) || !MOTION_PRESETS.some(({ id }) => id === data.motion))
      throw Error("Invalid project.");
    await FontLibrary.catalogReady;
    if (recording) return;
    state = { ...defaults };
    for (const key of Object.keys(state)) if (Object.hasOwn(data, key)) state[key] = data[key];
    state.duration = Number(data.duration) * PLAYBACK_RATE;
    sanitizeProject(!Object.hasOwn(data, "freeformBackground"));
    orbit = Number.isFinite(Number(data.orbit)) ? Number(data.orbit) : 0;
    tilt = Math.max(-0.8, Math.min(0.8, Number(data.tilt) || 0));
    restoreCustomAssets();
    syncHolidayCardControls();
    characterUpload = loadImage(state.characterImage);
    t = 0;
    sync();
    requestPreview();
    toast(oldProduct ? "Project opened as a character ad." : "Project opened.");
  } catch (error) {
    toast(
      error.message === "This project version is unsupported."
        ? error.message
        : "Please select a valid AD Studio project JSON.",
    );
  }
};
$("snapshot").onclick = () => {
  if (!assetsReady()) return toast("Wait for your images and selected font to load.");
  draw();
  if (captionOverflow) return toast("Shorten the on-image copy before exporting.");
  canvas.toBlob(
    (b) =>
      download(
        b,
        activeHolidayCard()
          ? "holiday-card.png"
          : state.layout === "marketing"
            ? "campaign-ad.png"
            : "popout-frame.png",
      ),
    "image/png",
  );
};
let downloadingFreeformImage = false;
async function downloadFreeformImage(mime) {
  if (downloadingFreeformImage || state.layout !== "freeform") return;
  const buttons = [$("download-freeform-png"), $("download-freeform-jpg")],
    status = $("freeform-export-status");
  const revision = renderRevision,
    doc = state.templateDocument,
    extension = mime === "image/jpeg" ? "jpg" : "png";
  downloadingFreeformImage = true;
  buttons.forEach((b) => (b.disabled = true));
  status.textContent = "Preparing " + extension.toUpperCase() + "…";
  try {
    const blob = await renderStillImage(mime);
    if (revision !== renderRevision || state.layout !== "freeform")
      throw Error("The design changed during export. Download again.");
    const slug =
      (doc?.name || "pixel-shroom-design")
        .toLowerCase()
        .replace(/[^a-z0-9]+/g, "-")
        .replace(/^-|-$/g, "")
        .slice(0, 80) || "pixel-shroom-design";
    const filename =
      slug +
      (doc && doc.pages.length > 1 ? "-page-" + (doc.page + 1) : "") +
      "-" +
      canvas.width +
      "x" +
      canvas.height +
      "." +
      extension;
    download(blob, filename);
    status.textContent =
      extension.toUpperCase() + " downloaded · " + canvas.width + " × " + canvas.height + " px";
  } catch (error) {
    status.textContent = error.message || "Image export failed.";
    toast(status.textContent);
  } finally {
    downloadingFreeformImage = false;
    buttons.forEach((b) => (b.disabled = false));
  }
}
$("download-freeform-png").onclick = () => downloadFreeformImage("image/png");
$("download-freeform-jpg").onclick = () => downloadFreeformImage("image/jpeg");
async function renderStillImage(mime = "image/png") {
  if (!["image/png", "image/jpeg"].includes(mime)) throw Error("Choose PNG or JPG.");
  if (recording) throw Error("Wait for the current video render to finish.");
  // Direct navigation to #publish starts before the bundled artwork loads.
  // Wait briefly for the assets instead of showing an empty preview.
  const deadline = Date.now() + 5000;
  while (!assetsReady() && Date.now() < deadline && !recording)
    await new Promise((resolve) => setTimeout(resolve, 100));
  if (!assetsReady()) throw Error("Wait for your images and selected font to load.");
  await prepareExportSymbols().catch(() => {});
  if (recording) throw Error("Wait for the current video render to finish.");
  updateCanvasSize();
  draw();
  if (captionOverflow) throw Error("Shorten the on-image copy before capturing the post.");
  // The social publisher continues to request PNG by default. A JPEG has
  // no alpha channel, so composite onto white if the canvas contains transparency.
  let output = canvas;
  if (mime === "image/jpeg") {
    output = document.createElement("canvas");
    output.width = canvas.width;
    output.height = canvas.height;
    const jpg = output.getContext("2d");
    jpg.fillStyle = "#ffffff";
    jpg.fillRect(0, 0, output.width, output.height);
    jpg.drawImage(canvas, 0, 0);
  }
  return new Promise((resolve, reject) =>
    output.toBlob(
      (blob) => {
        if (!blob || blob.type !== mime)
          return reject(Error("Could not create the requested image format."));
        resolve(blob);
      },
      mime,
      mime === "image/jpeg" ? 0.95 : undefined,
    ),
  );
}
async function renderAnimation(
  onProgress = () => {},
  { publish = false, announce = () => {} } = {},
) {
  if (recording) throw Error("Already recording.");
  if (!assetsReady()) throw Error("Wait for your images and selected font to load.");
  const previous = playing,
    oldTime = t;
  recording = true;
  playing = false;
  $("editorPage").inert = true;
  $("export").disabled = true;
  $("export").textContent = "Rendering…";
  try {
    await prepareExportSymbols().catch(() => {});
    updateCanvasSize();
    draw();
    if (captionOverflow) throw Error("Shorten the on-image copy before exporting or publishing.");
    return await exportAdVideo(canvas, state.duration / PLAYBACK_RATE, {
      publish,
      announce,
      progress: onProgress,
      paint(seconds) {
        t = seconds * PLAYBACK_RATE;
        draw();
      },
    });
  } finally {
    recording = false;
    playing = previous;
    t = oldTime;
    last = 0;
    lastPaintedRevision = -1;
    $("editorPage").inert = false;
    $("export").disabled = false;
    $("export").textContent = "Export video";
    requestPreview();
  }
}
$("export").onclick = async () => {
  try {
    const blob = await renderAnimation();
    download(
      blob,
      (activeHolidayCard()
        ? "holiday-card."
        : state.layout === "marketing"
          ? "campaign-ad."
          : "popout-ad.") + (blob.type.includes("mp4") ? "mp4" : "webm"),
    );
    toast("Video downloaded.");
  } catch (error) {
    toast(error.message);
  }
};

function assetsReady() {
  if (!designLayers.ready()) return false;
  if (activeHolidayCard()) return holidayCardScene.ready(state.holidayCard);
  if (!FontLibrary.ready(state.captionFont)) return false;
  if (state.layout === "freeform" && getFreeformBackground()) {
    const bg = getFreeformBackground(),
      image = currentPageBackgroundImage();
    return bg.type !== "image" || !!(image?.complete && image.naturalWidth > 0);
  }
  const images = [brandLogo];
  images.push(backdrop, outerBackdrop);
  if (hasCharacter()) images.push(characterImage());
  return images.filter(Boolean).every((image) => image.complete && image.naturalWidth > 0);
}
async function prepareImage(file) {
  if (file.size > 12 * 1024 * 1024) throw Error("Choose an image under 12 MB.");
  const url = URL.createObjectURL(file);
  try {
    const image = new Image();
    image.src = url;
    await image.decode();
    const scale = Math.min(1, 2048 / Math.max(image.naturalWidth, image.naturalHeight));
    const resized = document.createElement("canvas");
    resized.width = Math.max(1, Math.round(image.naturalWidth * scale));
    resized.height = Math.max(1, Math.round(image.naturalHeight * scale));
    resized.getContext("2d").drawImage(image, 0, 0, resized.width, resized.height);
    const data = resized.toDataURL("image/webp", 0.9);
    const source = loadImage(data);
    await source.decode();
    return { source, data };
  } finally {
    URL.revokeObjectURL(url);
  }
}

function bindImageUpload(id, apply) {
  $(id).onchange = async (event) => {
    const input = event.currentTarget;
    const file = input.files[0];
    if (!file) return;
    const project = state;
    try {
      const image = await prepareImage(file);
      if (state !== project || input.files[0] !== file || recording) return;
      apply(image, file);
      sync();
    } catch (error) {
      toast(file.size > 12 * 1024 * 1024 ? error.message : "This image could not be loaded.");
    }
  };
}

bindImageUpload("characterUpload", ({ source, data }, file) => {
  characterUpload = source;
  state.characterImage = data;
  state.model = "custom";
  state.characterName = file.name.replace(/\.[^.]+$/, "").slice(0, 60);
  toast("Character loaded. Name it and save it to your character collection.");
});

function loadImage(source) {
  if (!source) return null;
  const image = new Image();
  image.addEventListener("load", () => {
    lastPaintedRevision = -1;
    requestPreview();
  });
  image.src = source;
  return image;
}

function restoreCustomAssets() {
  for (const id of ["bgUpload", "outerUpload", "logoUpload"]) $(id).value = "";
  backdrop = loadImage(state.bgImage);
  outerBackdrop = loadImage(state.outerImage);
  brandLogo = loadImage(state.logoImage);
}
bindImageUpload("bgUpload", ({ source, data }) => {
  backdrop = source;
  state.bgImage = data;
  if (state.layout !== "marketing") state.artworkPlacement = "template";
  state.bgFit = "contain";
  state.bgZoom = 100;
  state.bgX = state.bgY = 50;
  state.bgDim = state.bgBlur = 0;
});
bindImageUpload("outerUpload", ({ source, data }) => {
  outerBackdrop = source;
  state.outerImage = data;
});
bindImageUpload("logoUpload", ({ source, data }) => {
  brandLogo = source;
  state.logoImage = data;
});
$("clearBg").onclick = () => {
  state.bgImage = null;
  backdrop = null;
  $("bgUpload").value = "";
  sync();
};
$("clearOuter").onclick = () => {
  state.outerImage = null;
  outerBackdrop = null;
  $("outerUpload").value = "";
  sync();
};
$("clearLogo").onclick = () => {
  state.logoImage = null;
  brandLogo = null;
  $("logoUpload").value = "";
  sync();
};
$("resetView").onclick = () => {
  orbit = tilt = state.subjectX = state.subjectY = 0;
  state.size = defaults.size;
  sync();
};

let backgroundEditor;
let pageBackgroundImage = null,
  pageBackgroundSource = "";
function getFreeformBackground() {
  const d = state.templateDocument;
  return d ? d.pages[d.page]?.background : state.freeformBackground;
}
function currentPageBackgroundImage() {
  const bg = getFreeformBackground(),
    src = bg?.type === "image" ? bg.image : "";
  if (src !== pageBackgroundSource) {
    pageBackgroundSource = src;
    pageBackgroundImage = loadImage(src);
  }
  return pageBackgroundImage;
}
function setFreeformBackground(bg) {
  if (state.layout !== "freeform" || recording) return;
  const next = cleanPageBackground(bg),
    d = state.templateDocument;
  if (d)
    state.templateDocument = {
      ...d,
      pages: d.pages.map((p, i) => (i === d.page ? { ...p, background: next } : p)),
    };
  else state.freeformBackground = next;
  currentPageBackgroundImage();
  sync();
}
function applyTemplateDocument(doc) {
  const d = cleanDocument(doc);
  if (!d || recording) return;
  state.layout = "freeform";
  state.ratio = "template";
  state.templateDocument = d;
  state.layers = d.pages[d.page].layers;
  state.freeformBackground = null;
  state.bgImage = null;
  state.outerImage = null;
  restoreCustomAssets();
  restartPreview();
  sync();
}
function changeTemplatePage(index) {
  const d = state.templateDocument;
  if (!d || recording || !d.pages[index]) return;
  state.templateDocument = { ...d, page: index };
  state.layers = d.pages[index].layers;
  restartPreview();
  sync();
}
function showTemplatePreview(preview, d) {
  const h = (864 * d.height) / d.width;
  preview.width = 300;
  preview.height = Math.max(1, Math.round((300 * d.height) / d.width));
  const pc = preview.getContext("2d");
  pc.setTransform(300 / 864, 0, 0, 300 / 864, 0, 0);
  paintTemplateBackground(pc, d.pages[0].background, 864, h);
  designLayers.paint(pc, h, 10, d.pages[0].layers);
}
let templateLibrary;
function sanitizeProject(legacyBackground = false) {
  const textFields = {
    brand: 45,
    cta: 45,
    website: 60,
    headline: 600,
    socialTitle: 100,
    socialCaption: 25000,
    pinterestBoard: 100,
    characterName: 60,
  };
  for (const [id, limit] of Object.entries(textFields)) {
    state[id] = String(state[id] ?? "").slice(0, limit);
  }
  const bounds = {
    size: [10, 180],
    duration: [3, 12],
    depth: [0, 100],
    captionFontSize: [14, 40],
    bgZoom: [100, 250],
    bgX: [0, 100],
    bgY: [0, 100],
    bgDim: [0, 80],
    bgBlur: [0, 12],
    weatherDensity: [20, 120],
    weatherSpeed: [40, 200],
    weatherWind: [-80, 80],
    burnIntensity: [20, 100],
    emberAmount: [10, 100],
  };
  for (const [key, [low, high]] of Object.entries(bounds)) {
    const value = Number(state[key]);
    state[key] = Math.max(low, Math.min(high, Number.isFinite(value) ? value : defaults[key]));
  }
  for (const key of ["showCharacter", "aiGenerated", "shadows", "burnSmoke", "burnEmbers"]) {
    if (typeof state[key] !== "boolean") state[key] = defaults[key];
  }
  state.channelCaptions =
    state.channelCaptions && typeof state.channelCaptions === "object"
      ? Object.fromEntries(
          Object.entries(state.channelCaptions)
            .filter(([key, value]) => CAPTION_PLATFORMS.includes(key) && typeof value === "string")
            .map(([key, value]) => [key, value.slice(0, 25000)]),
        )
      : {};
  state.layers = sanitizeLayers(state.layers);
  state.holidayCard = cleanHolidayCard(state.holidayCard);
  state.templateDocument = cleanDocument(state.templateDocument);
  state.freeformBackground = state.freeformBackground
    ? cleanPageBackground(state.freeformBackground)
    : null;
  if (state.templateDocument && state.layout === "freeform") {
    const d = state.templateDocument;
    state.layers = d.pages[d.page].layers;
  }
  state.palette = AdPalette.normalize(state.palette) || defaults.palette;
  state.paletteName =
    typeof state.paletteName === "string" ? state.paletteName.trim().slice(0, 48) : "";
  const options = {
    layout: ["marketing", "popout", "freeform"],
    artworkPlacement: ["canvas", "template"],
    bgFit: ["cover", "contain"],
    ratio: [...Object.keys(canvasHeights), "template"],
    platform: ["Instagram", "Facebook", "TikTok"],
    captionAlign: ["left", "center", "right"],
    captionWeight: ["400", "700"],
    youtubePrivacy: ["public", "unlisted", "private"],
    weatherType: ["snow", "rain", "storm", "petals", "confetti"],
    weatherLayer: ["behind", "front", "both"],
    burnOrigin: ["bottom", "center"],
  };
  state.captionWeight = String(state.captionWeight);
  for (const [key, values] of Object.entries(options))
    if (!values.includes(state[key])) state[key] = defaults[key];
  if (!FontLibrary.valid(state.captionFont)) state.captionFont = defaults.captionFont;
  if (state.bgImage === OLD_BUNDLED_ARTWORK) state.bgImage = BUNDLED_ARTWORK;
  const bundledImages = { bgImage: BUNDLED_ARTWORK, logoImage: BUNDLED_LOGO };
  for (const key of ["bgImage", "outerImage", "logoImage", "characterImage"]) {
    const value = state[key];
    if (typeof value !== "string" || (value !== bundledImages[key] && !/^data:image\//.test(value)))
      state[key] = null;
  }
  if (legacyBackground && state.layout === "freeform" && state.templateDocument && state.bgImage) {
    const d = state.templateDocument,
      bg = cleanPageBackground({
        type: "image",
        image: state.bgImage,
        fit: state.bgFit,
        zoom: state.bgZoom,
        x: state.bgX,
        y: state.bgY,
        color: "#ffffff",
      });
    if (bg.type === "image")
      state.templateDocument = {
        ...d,
        pages: d.pages.map((p, i) => (i === d.page ? { ...p, background: bg } : p)),
      };
  }
  if (state.model === "custom" && !state.characterImage) state.model = "shroom";
  state.characterName ||= "Custom character";
}

$("resetEffect").onclick = () => {
  for (const id of [
    "weatherType",
    "weatherLayer",
    "weatherDensity",
    "weatherSpeed",
    "weatherWind",
    "burnOrigin",
    "burnIntensity",
    "burnSmoke",
    "burnEmbers",
    "emberAmount",
  ])
    state[id] = defaults[id];
  t = 0;
  sync();
  toast("Effect settings reset.");
};

$("safe-zone").onchange = () => {
  $("safe-zone-guide").hidden = !$("safe-zone").checked;
};
function restartPreview() {
  t = 0;
  last = 0;
  requestPreview();
}

function selectGalleryCharacter(entry) {
  orbit = tilt = 0;
  state.characterName = entry.name;
  state.model = entry.custom ? "custom" : entry.id;
  state.characterImage = entry.custom ? entry.src : null;
  characterUpload = loadImage(state.characterImage);
  restartPreview();
  sync();
}

let exportSymbolsReady = false;
async function prepareExportSymbols() {
  if (exportSymbolsReady) return;
  await document.fonts.load('14px "Noto Emoji"', "🍄");
  if (!document.fonts.check('14px "Noto Emoji"', "🍄")) return;
  exportSymbolsReady = true;
  captionLayouts.clear();
  requestPreview();
}

backgroundEditor = createBackgroundEditor({
  getBackground: getFreeformBackground,
  setBackground: setFreeformBackground,
  prepareImage,
  toast,
  getTarget: () => ({ state, doc: state.templateDocument, bg: state.freeformBackground }),
  isCurrent: (target) =>
    state.layout === "freeform" &&
    !recording &&
    state === target.state &&
    state.templateDocument === target.doc &&
    state.freeformBackground === target.bg,
  hasLegacyImage: () => !!(state.bgImage || state.outerImage),
  getFallbackColor: () => paletteTheme.canvas,
});
templateLibrary = initTemplateLibrary({
  getDocument: () => (state.layout === "freeform" ? state.templateDocument : null),
  applyDocument: applyTemplateDocument,
  changePage: changeTemplatePage,
  drawPreview: showTemplatePreview,
});
initCharacterGallery();
initEmojiPicker();
initMarketing();
initSocialPublishing();
initAITools({
  canvas,
  getState: () => state,
  getSelected: designLayers.getSelected,
  prepareImage,
  applyDocument: (d) => {
    state.aiGenerated = true;
    applyTemplateDocument(d);
  },
  addLayer: designLayers.addLayer,
  applyText: (value) => {
    const selected = designLayers.getSelected();
    if (selected?.type === "text") designLayers.updateSelected({ text: value });
    else {
      state.socialCaption = value.slice(0, 25000);
      sync();
    }
  },
  applyPalette: (colors, name) => {
    const p = AdPalette.normalize(colors);
    if (!p) throw Error("Invalid AI palette.");
    state.palette = p;
    state.paletteName = name;
    if (state.layout === "freeform") {
      const roles = AdPalette.roles(p);
      setFreeformBackground({ type: "solid", color: roles.post });
      const recolor = (l) =>
        l.type === "image"
          ? l
          : l.type === "text"
            ? { ...l, color: roles.ink }
            : {
                ...l,
                color: l.color === "transparent" ? "transparent" : roles.button,
                stroke: l.stroke === "transparent" ? "transparent" : roles.outline,
                gradient: l.gradient
                  ? { ...l.gradient, from: roles.scene, to: roles.button }
                  : null,
              };
      designLayers.replaceLayers(state.layers.map(recolor));
    }
    sync();
  },
  applyImage: async (image, replace) => {
    const l = designLayers.getSelected();
    state.aiGenerated = true;
    if (replace && l?.type === "image") designLayers.updateSelected({ image });
    else {
      const im = loadImage(image);
      await im.decode();
      const w = 0.7,
        h = Math.min(0.7, (((w * 864) / logicalHeight()) * im.naturalHeight) / im.naturalWidth);
      designLayers.addLayer("image", { image, name: "AI artwork", shape: "none", w, h });
    }
    sync();
  },
  useVideo: (blob) => {
    state.aiGenerated = true;
    sync();
    useGeneratedVideo(blob);
  },
});
prepareExportSymbols().catch(() => {});
sync();

export {
  $,
  toast,
  sync,
  isCharacterModel,
  selectGalleryCharacter,
  BUNDLED_ARTWORK,
  BUNDLED_LOGO,
  artworkRect,
  paletteTheme,
  rounded,
  text,
  coverImage,
  paintArtwork,
  drawCaption,
  restoreCustomAssets,
  restartPreview,
  requestPreview,
  prepareExportSymbols,
  renderAnimation,
  renderStillImage,
  renderRevision,
};
