import {$, state, BUNDLED_ARTWORK, BUNDLED_LOGO, artworkRect, paletteTheme, rounded, text, coverImage,
  paintArtwork, drawCaption, restoreCustomAssets, restartPreview, recording, renderRevision, sync} from "./app.js";
import {AdPalette} from "./ad-palette.js";

'use strict';

export function renderMarketingAd(ctx, state, time, height, logo) {
  const {x: mediaX, w: mediaWidth, y: mediaTop, h: mediaHeight, edge: mediaBottom, copy: splitCopy} = artworkRect(height);
  const margin = 56, width = 752;
  const {ink, post, outline, button, buttonInk} = paletteTheme;

  if (state.artworkPlacement === "canvas" && state.bgImage) {
    // Finished ads already contain their own logo and copy. Use the entire
    // output canvas, with the same image-fit calculation for preview/export.
    ctx.save();
    ctx.beginPath();
    ctx.rect(0, 0, 864, height);
    ctx.clip();
    const progress = time / Math.max(1, Number(state.duration));
    const animateZoom = state.motion !== "none" && state.bgFit === "cover";
    const zoom = Number(state.bgZoom) + (animateZoom ? (1 - Math.cos(progress * Math.PI * 2)) * 2.5 : 0);
    paintArtwork(0, 0, 864, height, zoom);
    ctx.restore();
    return;
  }

  rounded(22, 22, 820, height - 44, 24, outline);
  rounded(23, 23, 818, height - 46, 23, post);
  let brandX = margin;
  if (logo?.complete && logo.naturalWidth) {
    ctx.save();
    ctx.beginPath();
    ctx.roundRect(margin, 44, 58, 58, 12);
    ctx.clip();
    coverImage(logo, margin, 44, 58, 58);
    ctx.restore();
    brandX += 76;
  }
  text(state.brand, brandX, 83, 26, ink, 700, state.captionFont, width - (brandX - margin));

  ctx.save();
  ctx.beginPath();
  if (state.bgFit === "contain") ctx.rect(mediaX, mediaTop, mediaWidth, mediaHeight);
  else ctx.roundRect(mediaX, mediaTop, mediaWidth, mediaHeight, 18);
  ctx.clip();
  const progress = time / Math.max(1, Number(state.duration));
  const animateZoom = state.motion !== "none" && state.bgFit === "cover";
  const zoom = Number(state.bgZoom) + (animateZoom ? (1 - Math.cos(progress * Math.PI * 2)) * 2.5 : 0);
  paintArtwork(mediaX, mediaTop, mediaWidth, mediaHeight, zoom);
  ctx.restore();

  const story = state.ratio === "story";
  const copyX = story ? 88 : margin;
  const copyWidth = 864 - 2 * copyX;
  const buttonY = story ? height * .77 - 115 : height - 148;
  const caption = splitCopy || {x: copyX, y: mediaBottom + 30, w: copyWidth, h: buttonY - mediaBottom - 48};
  drawCaption({...state, textColor: ink}, caption.x, caption.y, caption.w, caption.h);
  if (state.cta.trim()) {
    rounded(copyX, buttonY, copyWidth, 62, 11, button);
    text(state.cta, copyX + 24, buttonY + 40, 23, buttonInk, 700, state.captionFont, copyWidth - 48);
  }
  text(state.website, copyX, story ? buttonY + 91 : height - 53, 18, ink, 400, state.captionFont, copyWidth);
}

const studioDomain = "pixelshroomstudio.com";
const holidayPalette = ["#181921", "#FFF4DC", "#E9C46A", "#891E30", "#1C543D"];
const portfolioUpdateKey = "pss:portfolio-updated";

function applyMarketingAd(kind, campaign, artwork) {
  state.layout = "marketing";
  state.brand = "Pixel Shroom Studio";
  const holiday = kind === "holiday";
  state.headline = holiday ? "Send a little holiday magic." : kind === "spotlight" && campaign
    ? `${campaign.name}\n${campaign.tagline}`
    : kind === "portfolio" ? "Good ads. Weird worlds." : "Five campaign visuals for your next launch.";
  state.cta = holiday ? "Make a holiday card" : kind === "offer" ? "Get the $79 Attention Pack" : "Explore the campaign work";
  state.website = holiday ? studioDomain + "/holiday-cards" : studioDomain;
  state.socialTitle = holiday ? "Holiday Cards · Pixel Shroom Studio" : campaign?.name || "Pixel Shroom Studio";
  const destination = holiday ? `https://www.${studioDomain}/holiday-cards` : campaign ? `https://www.${studioDomain}${campaign.sharePath || `/campaigns/${campaign.id}`}` :
    `https://www.${studioDomain}/#${kind === "offer" ? "pack" : "work"}`;
  const body = holiday ? "Pick a festive cover, add a personal message and share a folded holiday card with someone you love." :
    kind === "spotlight" && campaign ? `${campaign.name} · ${campaign.tagline}` :
    kind === "portfolio" ? "Surreal campaigns for independent brands with a strange streak." :
      "Launching something new? Get five coordinated campaign visuals in the $79 Attention Pack.";
  state.socialCaption = `${body}\n\n${destination}`;
  state.captionFontSize = 40;
  state.captionAlign = "left";
  const campaignPalette = AdPalette.normalize(holiday ? holidayPalette : campaign?.colors);
  if (campaignPalette) {
    state.palette = campaignPalette;
    state.paletteName = "";
  }
  state.artworkPlacement = "template";
  state.bgFit = "contain";
  state.bgZoom = 100;
  state.bgX = state.bgY = 50;
  state.bgDim = state.bgBlur = 0;
  state.bgImage = artwork;
  state.logoImage ||= BUNDLED_LOGO;
  restoreCustomAssets();
  restartPreview();
  sync();
}

async function campaignArtwork(campaign) {
  const response = await fetch(
    `/api/admin/portfolio/${encodeURIComponent(campaign.id)}/image?v=${encodeURIComponent(campaign.version)}`,
    {cache: "no-store"}
  );
  if (!response.ok) throw new Error("Campaign artwork could not be loaded.");
  const blob = await response.blob();
  return new Promise((resolve, reject) => {
    const reader = new FileReader();
    reader.onload = () => resolve(reader.result);
    reader.onerror = () => reject(new Error("Campaign artwork could not be opened."));
    reader.readAsDataURL(blob);
  });
}

async function readPublishedCampaign(id) {
  const response = await fetch(`/api/portfolio?id=${encodeURIComponent(id)}`, {cache: "no-store"});
  if (response.status === 404) return null;
  if (!response.ok) throw new Error("The published campaign could not be checked. Try again.");
  return response.json();
}

export function initMarketing() {
  const creative = $("creative-layout");
  const campaignPicker = $("marketing-campaign");
  const campaignMore = $("marketing-more");
  const campaignRefresh = $("marketing-refresh");
  const campaignStatus = $("campaign-list-status");
  const preset = $("marketing-preset");
  const presetButton = $("apply-marketing");
  const spotlightSettings = $("spotlight-settings");
  const holidaySettings = $("holiday-marketing-settings");
  const holidayCover = $("marketing-holiday-cover");
  const adStatus = $("marketing-status");
  let pagesShown = 1;
  let refreshInProgress = false;
  let refreshQueued = false;
  let publishedCampaigns = new Map();

  function renderCampaignChoices(campaigns) {
    const selected = campaignPicker.value;
    const items = Array.from(campaigns.values());
    const existing = Array.from(campaignPicker.options).slice(1);
    const unchanged = existing.length === items.length && items.every(
      (item, index) => existing[index].value === item.id && existing[index].text === item.name
    );
    publishedCampaigns = campaigns;
    if (unchanged) return;
    campaignPicker.replaceChildren(
      new Option("Choose a published campaign", ""),
      ...items.map(item => new Option(item.name, item.id))
    );
    campaignPicker.value = campaigns.has(selected) ? selected : "";
  }

  async function loadCampaigns(loadMore = false) {
    if (refreshInProgress) {
      refreshQueued = true;
      return;
    }
    refreshInProgress = true;
    campaignMore.disabled = campaignRefresh.disabled = true;
    const requestedPages = pagesShown + Number(loadMore);
    try {
      const campaigns = new Map();
      let offset = 0;
      let hasMore = false;
      let loadedPages = 0;
      do {
        const response = await fetch(`/api/portfolio?offset=${offset}`, {cache: "no-store"});
        if (!response.ok) throw new Error("Could not refresh published campaigns. Try Refresh campaigns.");
        const data = await response.json();
        for (const item of data.campaigns) campaigns.set(item.id, item);
        offset += data.campaigns.length;
        hasMore = data.more && data.campaigns.length > 0;
        loadedPages++;
      } while (hasMore && loadedPages < requestedPages);

      // A selected campaign can be older than the displayed pages, especially
      // after opening a publisher link or when a newer campaign takes its slot.
      const selected = campaignPicker.value;
      if (selected && !campaigns.has(selected)) {
        const item = await readPublishedCampaign(selected);
        if (item) campaigns.set(item.id, item);
      }
      renderCampaignChoices(campaigns);
      pagesShown = loadedPages;
      campaignMore.hidden = !hasMore;
      const unavailable = selected && !campaigns.has(selected);
      campaignStatus.textContent = unavailable ? "That campaign is no longer published." :
        campaigns.size ? "" : "No campaigns are published yet.";
    } catch (error) {
      campaignStatus.textContent = error.message;
    } finally {
      refreshInProgress = false;
      campaignMore.disabled = campaignRefresh.disabled = false;
      if (refreshQueued) {
        refreshQueued = false;
        void loadCampaigns();
      }
    }
  }

  async function loadMarketingPreset(initialRevision = renderRevision) {
    if (recording || presetButton.disabled) return;
    const kind = preset.value;
    const campaignId = campaignPicker.value;
    const cover = holidayCover.value;
    if (kind === "spotlight" && !campaignId) {
      adStatus.textContent = "Choose a published campaign for the spotlight.";
      return;
    }
    presetButton.disabled = true;
    try {
      const campaign = kind === "spotlight" ? await readPublishedCampaign(campaignId) : null;
      if (kind === "spotlight" && !campaign) throw new Error("This campaign is no longer published.");
      const artwork = campaign ? await campaignArtwork(campaign) :
        kind === "holiday" ? `/assets/holiday-cards/${cover}.webp` : BUNDLED_ARTWORK;
      if (recording || creative.value !== "marketing" || preset.value !== kind ||
          renderRevision !== initialRevision || (kind === "spotlight" && campaignPicker.value !== campaignId) ||
          (kind === "holiday" && holidayCover.value !== cover)) return;
      applyMarketingAd(kind, campaign, artwork);
      adStatus.textContent = "Template loaded. Edit the copy, then export or publish.";
    } catch (error) {
      adStatus.textContent = error.message;
    } finally {
      presetButton.disabled = false;
    }
  }

  function syncTemplateSettings() {
    spotlightSettings.hidden = preset.value !== "spotlight";
    holidaySettings.hidden = preset.value !== "holiday";
    adStatus.textContent = "";
  }

  function refreshSpotlightCampaigns() {
    if (creative.value === "marketing" && preset.value === "spotlight") void loadCampaigns();
  }

  function refreshVisibleCampaigns() {
    if (!document.hidden) refreshSpotlightCampaigns();
  }

  preset.addEventListener("change", () => {
    syncTemplateSettings();
    refreshVisibleCampaigns();
  });
  creative.addEventListener("change", () => {
    state.layout = creative.value;
    sync();
    refreshVisibleCampaigns();
  });
  presetButton.addEventListener("click", () => void loadMarketingPreset());
  campaignRefresh.addEventListener("click", () => void loadCampaigns());
  campaignMore.addEventListener("click", () => void loadCampaigns(true));
  window.addEventListener("storage", event => {
    if (event.key === portfolioUpdateKey) refreshSpotlightCampaigns();
  });
  window.addEventListener("focus", refreshVisibleCampaigns);
  document.addEventListener("visibilitychange", refreshVisibleCampaigns);
  window.setInterval(refreshVisibleCampaigns, 30_000);
  $("edit-marketing-copy").addEventListener("click", () => {
    const headline = $("headline");
    $("ad-copy-settings").open = true;
    headline.focus();
  });

  applyMarketingAd("offer", null, BUNDLED_ARTWORK);
  syncTemplateSettings();
  const requestedCampaign = new URL(location.href).searchParams.get("campaign");
  if (!/^[a-f0-9]{8}(?:-[a-f0-9]{4}){3}-[a-f0-9]{12}$/.test(requestedCampaign || "")) return;

  const initialRevision = renderRevision;
  void (async () => {
    try {
      const item = await readPublishedCampaign(requestedCampaign);
      if (!item) throw new Error("This campaign is no longer published.");
      if (renderRevision !== initialRevision || preset.value !== "offer") return;
      renderCampaignChoices(new Map([[item.id, item]]));
      campaignPicker.value = item.id;
      preset.value = "spotlight";
      syncTemplateSettings();
      await loadMarketingPreset(initialRevision);
      void loadCampaigns();
    } catch (error) {
      adStatus.textContent = error.message;
    }
  })();
}
