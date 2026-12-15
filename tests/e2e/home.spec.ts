import { test, expect } from "@playwright/test";

test("home page loads and shows the brand", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Nova Market/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Schiltigheim")).toBeVisible();
});

test("admin and setup routes return visitors to the public preview", async ({ page }) => {
  for (const route of ["/admin", "/setup", "/login"]) {
    await page.goto(route);
    await expect(page).toHaveURL("/");
    await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  }
});

test("catalog search preserves the search term in the URL", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("searchbox", { name: "Rechercher un produit" }).fill("Baguette");
  await page.getByRole("button", { name: "Rechercher" }).click();
  await expect(page).toHaveURL(/q=Baguette/);
});
