import { test, expect } from "@playwright/test";
import { readFile } from "node:fs/promises";

test("shows the card's contact details and profile link", async ({ page }) => {
  await page.goto("/");

  await expect(page.getByRole("heading", { name: "Ada Lovelace" })).toBeVisible();
  await expect(page.locator('a[href="mailto:ada@example.edu"]')).toBeVisible();
  await expect(page.getByRole("link", { name: "GitHub" })).toHaveAttribute(
    "href",
    "https://github.com/example",
  );
  await expect(page.locator('.bg[data-bg="spectrum"]')).toHaveClass(/\bon\b/);
});

test("switches backgrounds and keeps the selected one in the URL", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Waves" }).click();
  await expect(page.locator('.bg[data-bg="waves"]')).toHaveClass(/\bon\b/);
  await expect(page).toHaveURL(/#waves$/);
  await expect(page.getByRole("button", { name: "Waves" })).toHaveAttribute("aria-pressed", "true");

  await page.keyboard.press("ArrowRight");
  await expect(page.locator('.bg[data-bg="paul"]')).toHaveClass(/\bon\b/);
  await expect(page).toHaveURL(/#paul$/);
});

test("switches QR types and opens a dismissible enlarged code", async ({ page }) => {
  await page.goto("/");

  await page.getByRole("button", { name: "Contact", exact: true }).click();
  await expect(page.locator('.qr-container [data-qr-code="contact"]')).toBeVisible();
  await expect(page.getByRole("button", { name: "Contact", exact: true })).toHaveAttribute(
    "aria-pressed",
    "true",
  );
  expect(
    await page.locator('[data-qr-code="contact"]').evaluateAll((codes) => codes.map((code) => code.hidden)),
  ).toEqual([false, false, false]);

  await page.getByRole("button", { name: "Show enlarged QR code" }).click();
  const dialog = page.getByRole("dialog", { name: "QR code for Ada Lovelace" });
  await expect(dialog).toBeVisible();
  await expect(dialog.locator('.qr-full-code [data-qr-code="contact"]')).toBeVisible();

  await page.keyboard.press("Escape");
  await expect(dialog).not.toBeVisible();
});

test("downloads a vCard with the contact photo included", async ({ page }) => {
  await page.goto("/");

  const downloadPromise = page.waitForEvent("download");
  await page.getByRole("link", { name: "Save Contact" }).click();
  const download = await downloadPromise;

  expect(download.suggestedFilename()).toBe("Ada_Lovelace.vcf");
  const file = await download.path();
  expect(file).not.toBeNull();
  const vcard = await readFile(file, "utf8");
  expect(vcard).toContain("FN:Ada Lovelace");
  expect(vcard).toContain("ada@example.edu");
  expect(vcard).toMatch(/PHOTO;ENCODING=b;TYPE=JPEG:/);
});

test("shares the page metadata when the browser supports sharing", async ({ page }) => {
  let shared;
  await page.exposeFunction("recordShare", (data) => {
    shared = data;
  });
  await page.addInitScript(() => {
    Object.defineProperty(navigator, "share", {
      configurable: true,
      value: (data) => window.recordShare(data),
    });
  });
  await page.goto("/");

  const share = page.getByRole("button", { name: "Share" });
  await expect(share).toBeVisible();
  await share.click();

  await expect.poll(() => shared).toBeTruthy();
  expect(shared.title).toBe(await page.locator('meta[property="og:title"]').getAttribute("content"));
  expect(shared.text).toBe(await page.locator('meta[property="og:description"]').getAttribute("content"));
  expect(shared.url).toBe(await page.locator('meta[property="og:url"]').getAttribute("content"));
});
