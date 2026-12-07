// Page-level backgrounds follow Canvix's BackgroundPanel and setPageBackground
// model (MIT; see canvix/LICENSE.txt). Image backgrounds are a native AD Studio extension.
import { safeColor, safeGradient, gradientPaint } from "./design-layers.js";

export const backgroundSwatches = [
  "#FFFFFF",
  "#F4F5F7",
  "#1F2226",
  "#000000",
  "#FF5C8A",
  "#FFB84C",
  "#FFE066",
  "#B8E986",
  "#34C77B",
  "#00C4CC",
  "#5AC8FA",
  "#7D2AE8",
];
export const backgroundGradients = [
  { from: "#00C4CC", to: "#7D2AE8", angle: 135 },
  { from: "#FF5C8A", to: "#FFB84C", angle: 135 },
  { from: "#7D2AE8", to: "#C3A6FF", angle: 160 },
  { from: "#00C4CC", to: "#5AC8FA", angle: 120 },
  { from: "#FFE066", to: "#FFD6A5", angle: 140 },
  { from: "#1F2226", to: "#7D2AE8", angle: 160 },
];
const clamp = (v, min, max, fallback) =>
  Number.isFinite(Number(v)) ? Math.min(max, Math.max(min, Number(v))) : fallback;
const bundled = "/admin-ad-studio/assets/campaign-art/orbit-roast.webp";
const validImage = (v) =>
  typeof v === "string" &&
  (v === bundled ||
    (v.length <= 8_000_000 && /^data:image\/(?:png|jpeg|webp);base64,[a-z0-9+/=]+$/i.test(v)));
export function cleanPageBackground(value, fallback = "#ffffff") {
  if (value?.type === "gradient")
    return { ...safeGradient({ ...value, type: "linear" }), type: "gradient" };
  if (value?.type === "image" && validImage(value.image))
    return {
      type: "image",
      image: value.image,
      color: safeColor(value.color, fallback),
      fit: value.fit === "contain" ? "contain" : "cover",
      zoom: clamp(value.zoom, 100, 250, 100),
      x: clamp(value.x, 0, 100, 50),
      y: clamp(value.y, 0, 100, 50),
      name: typeof value.name === "string" ? value.name.slice(0, 100) : "Background image",
    };
  return { type: "solid", color: safeColor(value?.color, fallback) };
}

export function paintPageBackground(ctx, bg, width, height, image) {
  if (!bg) return;
  ctx.save();
  ctx.beginPath();
  ctx.rect(0, 0, width, height);
  ctx.clip();
  ctx.fillStyle =
    bg.type === "gradient"
      ? gradientPaint(ctx, { ...bg, type: "linear" }, width, height)
      : bg.color;
  ctx.fillRect(0, 0, width, height);
  if (bg.type === "image" && image?.complete && image.naturalWidth && image.naturalHeight) {
    const base = (bg.fit === "contain" ? Math.min : Math.max)(
      width / image.naturalWidth,
      height / image.naturalHeight,
    );
    const scale = base * (bg.fit === "contain" ? 1 : bg.zoom / 100),
      w = image.naturalWidth * scale,
      h = image.naturalHeight * scale;
    ctx.drawImage(image, ((width - w) * bg.x) / 100, ((height - h) * bg.y) / 100, w, h);
  }
  ctx.restore();
}

export function createBackgroundEditor({
  getBackground,
  setBackground,
  prepareImage,
  getTarget,
  isCurrent,
  toast,
  hasLegacyImage,
  getFallbackColor,
}) {
  const $ = (id) => document.getElementById(id);
  const panel = $("freeform-background-panel"),
    mode = $("page-background-mode"),
    upload = $("page-background-upload"),
    status = $("page-background-status");
  const toHex = (v) =>
    /^#[0-9a-f]{6}$/i.test(v || "")
      ? v
      : /^#[0-9a-f]{3}$/i.test(v || "")
        ? "#" + [...v.slice(1)].map((c) => c + c).join("")
        : "#ffffff";
  const apply = (bg) => {
    setBackground(cleanPageBackground(bg));
    status.textContent = "Background updated.";
  };
  const colorInput = $("page-background-color"),
    start = $("page-gradient-start"),
    end = $("page-gradient-end"),
    angle = $("page-gradient-angle");
  const solidSwatches = $("page-solid-swatches"),
    gradientSwatches = $("page-gradient-swatches");
  for (const color of backgroundSwatches) {
    const b = document.createElement("button");
    b.type = "button";
    b.style.background = color;
    b.setAttribute("aria-label", "Background " + color);
    b.dataset.color = color;
    b.onclick = () => apply({ type: "solid", color });
    solidSwatches.append(b);
  }
  for (const g of backgroundGradients) {
    const b = document.createElement("button");
    b.type = "button";
    b.style.background = "linear-gradient(" + (g.angle + 90) + "deg," + g.from + "," + g.to + ")";
    b.setAttribute("aria-label", "Gradient " + g.from + " to " + g.to);
    b.dataset.gradient = JSON.stringify(g);
    b.onclick = () => apply({ type: "gradient", ...g });
    gradientSwatches.append(b);
  }
  function showMode() {
    $("page-background-solid").hidden = mode.value !== "solid";
    $("page-background-gradient").hidden = mode.value !== "gradient";
    $("page-background-image").hidden = mode.value !== "image";
  }
  function sync(visible) {
    panel.hidden = !visible;
    if (!visible) return;
    const bg = getBackground(),
      legacy = !bg && hasLegacyImage();
    mode.value = bg?.type || (legacy ? "image" : "solid");
    showMode();
    colorInput.value = toHex(bg?.color || getFallbackColor());
    start.value = toHex(bg?.from || "#00C4CC");
    end.value = toHex(bg?.to || "#7D2AE8");
    angle.value = bg?.type === "gradient" ? ((bg.angle % 360) + 360) % 360 : 135;
    $("page-gradient-angle-value").textContent = angle.value + "°";
    $("page-image-matte").value = toHex(bg?.color || "#ffffff");
    $("page-image-fit").value = bg?.fit || "cover";
    $("page-image-zoom").value = bg?.zoom || 100;
    $("page-image-x").value = bg?.x ?? 50;
    $("page-image-y").value = bg?.y ?? 50;
    const image = bg?.type === "image";
    $("page-image-options").hidden = !image;
    $("page-image-name").textContent = image
      ? bg.name
      : legacy
        ? "Existing artwork (replace using upload)"
        : "No background image selected.";
    $("page-background-remove").hidden = !(image || legacy);
    $("page-image-zoom").disabled =
      $("page-image-x").disabled =
      $("page-image-y").disabled =
        bg?.fit === "contain";
    for (const b of solidSwatches.children)
      b.setAttribute(
        "aria-pressed",
        String(bg?.type === "solid" && bg.color.toUpperCase() === b.dataset.color),
      );
    for (const b of gradientSwatches.children) {
      const g = JSON.parse(b.dataset.gradient);
      b.setAttribute(
        "aria-pressed",
        String(
          bg?.type === "gradient" && bg.from === g.from && bg.to === g.to && bg.angle === g.angle,
        ),
      );
    }
  }
  mode.onchange = () => {
    if (mode.value === "solid") apply({ type: "solid", color: colorInput.value });
    else if (mode.value === "gradient")
      apply({ type: "gradient", from: start.value, to: end.value, angle: Number(angle.value) });
    else showMode();
  };
  colorInput.oninput = () => apply({ type: "solid", color: colorInput.value });
  for (const input of [start, end, angle])
    input.oninput = () =>
      apply({ type: "gradient", from: start.value, to: end.value, angle: Number(angle.value) });
  upload.onchange = async () => {
    const file = upload.files[0];
    if (!file) return;
    const target = getTarget();
    status.textContent = "Loading background…";
    try {
      const { data } = await prepareImage(file);
      if (!isCurrent(target)) {
        status.textContent = "Page changed. Choose the background again.";
        return;
      }
      apply({ type: "image", image: data, color: "#ffffff", fit: "cover", name: file.name });
    } catch (e) {
      status.textContent = e.message || "The background image could not be loaded.";
      toast(status.textContent);
    } finally {
      upload.value = "";
    }
  };
  $("page-background-remove").onclick = () =>
    apply({ type: "solid", color: getBackground()?.color || "#ffffff" });
  for (const [id, key, numeric] of [
    ["page-image-matte", "color", false],
    ["page-image-fit", "fit", false],
    ["page-image-zoom", "zoom", true],
    ["page-image-x", "x", true],
    ["page-image-y", "y", true],
  ]) {
    $(id).oninput = () => {
      const bg = getBackground();
      if (bg?.type === "image")
        apply({ ...bg, [key]: numeric ? Number($(id).value) : $(id).value });
    };
  }
  return { sync };
}
