import {expect, test} from "@playwright/test";

test("holiday card page fits phone widths", async ({page}) => {
  await page.goto("/holiday-cards");
  await expect(page.getByRole("heading", {name: "Send a little holiday magic."})).toBeVisible();
  for (const width of [320, 375, 390]) {
    await page.setViewportSize({width, height:844});
    await expect.poll(() => page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(width);
  }
  await expect(page.locator(".new-year-ribbon")).toHaveCSS("transform", "none");
  await expect(page.locator("#editor")).toBeVisible();
  await expect(page.getByRole("button", {name: "Continue to Stripe · $2.95"})).toBeVisible();
  await page.setViewportSize({width:320,height:844});
  await page.locator(".hero-art .open-button").click();
  await expect(page.locator(".hero-art .holiday-card-stage")).toHaveClass(/is-open/);
  await expect(page.locator(".hero-art .holiday-card-cover")).toHaveCSS("visibility", "hidden");
  const cardBounds=await page.locator(".hero-art .holiday-card-right").evaluate(element=>{
    const {left,right,width,height}=element.getBoundingClientRect();
    return {left,right,width,height,position:getComputedStyle(element).position};
  });
  expect(cardBounds.left).toBeGreaterThanOrEqual(0);
  expect(cardBounds.right).toBeLessThanOrEqual(320);
  expect(cardBounds.width).toBeGreaterThan(200);
  expect(cardBounds.width).toBeLessThanOrEqual(350);
  expect(cardBounds.width/cardBounds.height).toBeCloseTo(5/7,1);
  expect(cardBounds.position).toBe("relative");
});

test("mobile homepage fits the viewport and the footer login opens", async ({page}) => {
  await page.goto("/");
  await expect(page.locator(".hero h1")).toBeVisible();
  await expect.poll(() => page.locator(".hero-background img").evaluate((image) => image.naturalWidth)).toBeGreaterThan(0);
  expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(
    await page.evaluate(() => window.innerWidth)
  );
  await expect(page.locator("#landing")).toBeVisible();
  await expect(page.locator("#monthly")).toBeVisible();
  await expect(page.locator(".asset-examples img")).toHaveCount(10);
  await page.getByRole("link", {name: "Studio administrator sign-in"}).click();
  await expect(page.getByRole("heading", {name: "Administrator sign-in"})).toBeVisible();
  await expect(page.getByRole("button", {name: "Sign in", exact: true})).toBeEnabled();
});

test("AD Studio design layers fit a small viewport and can be edited without dragging", async ({page}) => {
  await page.context().setExtraHTTPHeaders({"CF-Connecting-IP":"192.0.2.122"});
  const {testPassword}=await import("../fixture.mjs");
  await page.setViewportSize({width:375,height:812});
  await page.goto("/admin.html");
  await page.getByLabel("Administrator password").fill(testPassword);
  await page.getByRole("button",{name:"Sign in",exact:true}).click();
  await page.getByRole("link",{name:"Open AD Studio"}).click();
  await page.locator("#design-add-text").click();
  await page.locator("#layer-x").fill("20");
  await page.locator("#layer-x").press("Tab");
  await expect(page.locator("#layer-x")).toHaveValue("20");
  await page.getByLabel("Creative layout").selectOption("freeform");
  await expect(page.locator("#freeform-background-panel")).toBeVisible();
  await expect(page.getByRole("button",{name:"Download PNG",exact:true})).toBeVisible();
  await expect(page.getByRole("button",{name:"Download JPG",exact:true})).toBeVisible();
  await page.locator("#page-background-mode").selectOption("gradient");
  await expect(page.locator("#page-gradient-swatches")).toBeVisible();
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(376);
  await page.setViewportSize({width:812,height:375});
  expect(await page.evaluate(()=>document.documentElement.scrollWidth)).toBeLessThanOrEqual(813);
});
