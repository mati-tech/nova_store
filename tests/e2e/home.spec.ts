import { test, expect } from "@playwright/test";

test("home page loads and shows the brand", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Nova Market/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Schiltigheim")).toBeVisible();
});

test("public setup route redirects to staff login", async ({ page }) => {
  const response = await page.request.get("/setup", { maxRedirects: 0 });

  expect(response.status()).toBe(307);
  expect(response.headers().location).toBe("/login");
});

test("catalog search preserves the search term in the URL", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Rechercher un produit" }).fill("Baguette");
  await page.getByRole("button", { name: "Rechercher" }).click();
  await expect(page).toHaveURL(/q=Baguette/);
});
