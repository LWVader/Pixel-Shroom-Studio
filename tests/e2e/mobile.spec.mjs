import { expect, test } from "@playwright/test";

test("holiday card page fits phone widths", async ({ page }) => {
  await page.goto("/holiday-cards");
  await expect(page.getByRole("heading", { name: "Send a little holiday magic." })).toBeVisible();
  await page.setViewportSize({ width: 1024, height: 844 });
  await expect(page.locator(".hero-art .holiday-card-scroll-hint")).toBeHidden();
  for (const width of [320, 375, 390]) {
    await page.setViewportSize({ width, height: 844 });
    await expect
      .poll(() => page.evaluate(() => document.documentElement.scrollWidth))
      .toBeLessThanOrEqual(width);
  }
  const newYearSign = page.getByRole("link", { name: "New Years Cards are Here!" });
  await expect(newYearSign).toBeVisible();
  await expect(newYearSign).toHaveCSS("animation-name", "neon-breathe");
  await page.emulateMedia({ reducedMotion: "reduce" });
  await expect(newYearSign).toHaveCSS("animation-name", "none");
  await page.emulateMedia({ reducedMotion: "no-preference" });
  await expect(page.locator("#editor")).toBeVisible();
  await expect(page.getByRole("button", { name: "Continue to Stripe · $2.95" })).toBeVisible();
  await page.setViewportSize({ width: 320, height: 844 });
  await page.locator(".hero-art .open-button").click();
  await expect(page.locator(".hero-art .holiday-card-stage")).toHaveClass(/is-open/);
  await expect(page.locator(".hero-art .holiday-card-scroll-hint")).toBeVisible();
  await expect(page.locator(".hero-art .holiday-card-scroll-hint")).toHaveCSS(
    "color",
    "rgb(217, 255, 85)",
  );
  await expect(page.locator(".hero-art .holiday-card-scroll-hint")).toHaveCSS("font-size", "14px");
  await expect(page.locator(".hero-art .holiday-card-scroll-hint")).toHaveCSS("font-weight", "700");
  const scrollState = await page.locator(".hero-art .holiday-card-stage").evaluate((stage) => {
    const { scrollWidth, clientWidth } = stage;
    stage.scrollLeft = scrollWidth;
    const stageBounds = stage.getBoundingClientRect();
    const pageBounds = stage.querySelector(".holiday-card-right").getBoundingClientRect();
    return {
      scrollWidth,
      clientWidth,
      scrollLeft: stage.scrollLeft,
      overflowX: getComputedStyle(stage).overflowX,
      touchAction: getComputedStyle(stage.querySelector(".holiday-card-cover")).touchAction,
      pageVisible:
        pageBounds.left >= stageBounds.left - 1 && pageBounds.right <= stageBounds.right + 1,
    };
  });
  expect(scrollState.scrollWidth).toBeGreaterThan(scrollState.clientWidth);
  expect(scrollState.scrollLeft).toBeGreaterThan(0);
  expect(scrollState.overflowX).toBe("auto");
  expect(scrollState.touchAction).toBe("pan-x pan-y");
  expect(scrollState.pageVisible).toBeTruthy();
});

test("shared holiday card viewer can scroll to the inside page on mobile", async ({ page }) => {
  await page.goto("/holiday-cards");
  await page.setViewportSize({ width: 390, height: 844 });
  await page.evaluate(() => {
    const viewer = document.createElement("div");
    viewer.className = "viewer";
    const scene = document.createElement("div");
    scene.className = "holiday-scene";
    scene.innerHTML = document.querySelector(".hero-art .holiday-card-display").outerHTML;
    viewer.append(scene);
    document.body.append(viewer);
    scene.querySelector(".holiday-card-stage").classList.add("is-open");
  });
  const scrollState = await page.locator(".viewer .holiday-card-stage").evaluate((stage) => {
    const { scrollWidth, clientWidth } = stage;
    stage.scrollLeft = scrollWidth;
    const stageBounds = stage.getBoundingClientRect();
    const pageBounds = stage.querySelector(".holiday-card-right").getBoundingClientRect();
    const hintStyle = getComputedStyle(stage.nextElementSibling);
    const buttonStyle = getComputedStyle(stage.parentElement.querySelector(".open-button"));
    return {
      scrollWidth,
      clientWidth,
      scrollLeft: stage.scrollLeft,
      pageVisible:
        pageBounds.left >= stageBounds.left - 1 && pageBounds.right <= stageBounds.right + 1,
      hintFontSize: hintStyle.fontSize,
      buttonFontSize: buttonStyle.fontSize,
      hintFontWeight: hintStyle.fontWeight,
      buttonFontWeight: buttonStyle.fontWeight,
    };
  });
  expect(scrollState.scrollWidth).toBeGreaterThan(scrollState.clientWidth);
  expect(scrollState.scrollLeft).toBeGreaterThan(0);
  expect(scrollState.pageVisible).toBeTruthy();
  expect(scrollState.hintFontSize).toBe(scrollState.buttonFontSize);
  expect(scrollState.hintFontWeight).toBe(scrollState.buttonFontWeight);
});

test("shared holiday card viewer centers and fits in landscape", async ({ page }) => {
  await page.goto("/holiday-cards");
  await page.setViewportSize({ width: 844, height: 390 });
  await page.evaluate(() => {
    const viewer = document.createElement("div");
    viewer.className = "viewer landscape-test";
    const heading = document.createElement("header");
    heading.className = "recipient-header";
    heading.innerHTML = "<h1>A holiday card for you</h1>";
    const scene = document.createElement("div");
    scene.className = "holiday-scene";
    scene.innerHTML = document.querySelector(".hero-art .holiday-card-display").outerHTML;
    viewer.append(heading, scene);
    document.querySelector(".nav").after(viewer);
    scene.querySelector(".holiday-card-stage").classList.add("is-open");
    window.scrollTo(0, 0);
  });
  const layout = await page.locator(".landscape-test .holiday-card-stage").evaluate((stage) => {
    const stageBounds = stage.getBoundingClientRect();
    const frontBounds = stage.querySelector(".holiday-card-front").getBoundingClientRect();
    const insideBounds = stage.querySelector(".holiday-card-right").getBoundingClientRect();
    const button = stage.parentElement.querySelector(".open-button");
    const buttonBounds = button.getBoundingClientRect();
    return {
      frontWithinStage: frontBounds.left >= stageBounds.left - 1,
      insideWithinStage: insideBounds.right <= stageBounds.right + 1,
      buttonBottom: buttonBounds.bottom,
      viewportHeight: innerHeight,
      cardWidth: parseFloat(getComputedStyle(stage.querySelector(".holiday-book")).width),
      buttonWidth: buttonBounds.width,
      buttonHeight: buttonBounds.height,
      documentWidth: document.documentElement.scrollWidth,
      viewportWidth: innerWidth,
    };
  });
  expect(layout.frontWithinStage).toBeTruthy();
  expect(layout.insideWithinStage).toBeTruthy();
  expect(layout.buttonBottom).toBeLessThanOrEqual(layout.viewportHeight);
  expect(layout.cardWidth).toBeGreaterThan(150);
  expect(layout.buttonWidth).toBeLessThan(160);
  expect(layout.buttonHeight).toBeLessThanOrEqual(40);
  expect(layout.documentWidth).toBeLessThanOrEqual(layout.viewportWidth);
});

test("mobile homepage fits the viewport and the footer login opens", async ({ page }) => {
  await page.goto("/");
  await expect(page.locator(".hero h1")).toBeVisible();
  await expect
    .poll(() => page.locator(".hero-background img").evaluate((image) => image.naturalWidth))
    .toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerWidth),
  );
  const menu = page.getByRole("button", { name: "Menu", exact: true });
  const navigation = page.getByRole("navigation", { name: "Main navigation" });
  await expect(navigation).toBeHidden();
  await menu.click();
  await navigation.getByRole("link", { name: "Services" }).focus();
  await page.keyboard.press("Escape");
  await expect(menu).toBeFocused();
  await expect(navigation).toBeHidden();
  await menu.click();
  await navigation.getByRole("link", { name: "Services" }).click();
  await expect(page).toHaveURL(/#services$/);
  await expect(navigation).toBeHidden();
  await expect(page.locator("#landing")).toBeVisible();
  await expect(page.locator("#monthly")).toBeVisible();
  await expect(page.locator(".asset-examples img")).toHaveCount(10);
  await page.getByRole("link", { name: "Studio administrator sign-in" }).click();
  await expect(page.getByRole("heading", { name: "Administrator sign-in" })).toBeVisible();
  await expect(page.getByRole("button", { name: "Sign in", exact: true })).toBeEnabled();
});

test("AD Studio design layers fit a small viewport and can be edited without dragging", async ({
  page,
}) => {
  await page.context().setExtraHTTPHeaders({ "CF-Connecting-IP": "192.0.2.122" });
  const { testPassword } = await import("../fixture.mjs");
  await page.setViewportSize({ width: 375, height: 812 });
  await page.goto("/admin.html");
  await page.getByLabel("Administrator password").fill(testPassword);
  await page.getByRole("button", { name: "Sign in", exact: true }).click();
  const directory = page.getByRole("navigation", { name: "Campaign admin sections" });
  await directory.getByRole("link", { name: "Orders & briefs" }).click();
  await expect(page.locator("#orders")).toBeFocused();
  await page.getByRole("link", { name: "Open AD Studio" }).click();
  const editorPanels = page.getByRole("navigation", { name: "Editor panels" });
  await editorPanels.getByRole("link", { name: "Ad settings" }).click();
  await expect(page.locator("#ad-settings")).toBeFocused();
  await page.locator("#design-add-text").click();
  await page.locator("#layer-x").fill("20");
  await page.locator("#layer-x").press("Tab");
  await expect(page.locator("#layer-x")).toHaveValue("20");
  await page.getByLabel("Creative layout").selectOption("freeform");
  await expect(page.locator("#freeform-background-panel")).toBeVisible();
  await expect(page.getByRole("button", { name: "Download PNG", exact: true })).toBeVisible();
  await expect(page.getByRole("button", { name: "Download JPG", exact: true })).toBeVisible();
  await page.locator("#page-background-mode").selectOption("gradient");
  await expect(page.locator("#page-gradient-swatches")).toBeVisible();
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(376);
  await page.setViewportSize({ width: 812, height: 375 });
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(813);
});
