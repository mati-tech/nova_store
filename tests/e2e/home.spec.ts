import { test, expect } from "@playwright/test";

test("home page loads and shows the brand", async ({ page }) => {
  await page.goto("/");
  await expect(page).toHaveTitle(/Nova Market/);
  await expect(page.getByRole("heading", { level: 1 })).toBeVisible();
  await expect(page.getByText("Schiltigheim")).toBeVisible();
});
