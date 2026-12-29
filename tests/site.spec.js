import AxeBuilder from "@axe-core/playwright";
import { expect, test } from "@playwright/test";

const paths = ["/", "/projects/package-delivery/", "/projects/fraud-detection/", "/projects/debt-tracker/", "/projects/lean-kitchen/", "/demos/debt-tracker/"];

for (const path of [...paths, "/missing/"]) {
  for (const colorScheme of ["light", "dark"]) {
    test(`${path} in ${colorScheme} has no errors or accessibility issues`, async ({ browser }) => {
      const page = await (await browser.newContext({ colorScheme })).newPage();
      const problems = [];
      page.on("pageerror", (error) => problems.push(error.message));
      page.on("console", (message) => {
        const expected = path === "/missing/" && message.text().includes("404");
        if (message.type() === "error" && !expected) problems.push(message.text());
      });
      await page.goto(path);
      await expect(page.locator("html")).toHaveAttribute("data-theme", colorScheme);
      const { violations } = await new AxeBuilder({ page }).withTags(["wcag2a", "wcag2aa", "wcag21a", "wcag21aa", "wcag22aa", "best-practice"]).analyze();
      expect(violations.map((v) => `${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
      expect(problems).toEqual([]);
    });
  }
}

test("pages fit a 320px screen", async ({ page }) => {
  await page.setViewportSize({ width: 320, height: 640 });
  for (const path of paths) {
    await page.goto(path);
    expect(await page.evaluate(() => document.documentElement.scrollWidth)).toBeLessThanOrEqual(320);
  }
});

test("pages can be read without JavaScript", async ({ browser }) => {
  const page = await (await browser.newContext({ javaScriptEnabled: false })).newPage();
  await page.goto("/");
  await expect(page.getByRole("heading", { name: "First-Level Supervisor" })).toBeVisible();
});

test("links to pages on this site work", async ({ page, request }) => {
  for (const path of paths) {
    await page.goto(path);
    const links = await page.locator('a[href^="/"]').evaluateAll((all) => all.map((a) => a.getAttribute("href")));
    for (const link of new Set(links)) expect((await request.get(link)).status(), link).toBe(200);
  }
});

test("slowing the trucks and dropping the deadline check makes package 31 late", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("button", { name: "Breaking point, 12.3" }).click();
  await expect(page.getByText("Every deadline met in 131.0 miles.")).toBeVisible();
  await page.getByLabel("Check deadlines before each stop").uncheck();
  await expect(page.getByText(/^Package 31: due 10:30 AM/)).toBeVisible();
});

test("the delivery day plays to the end from the keyboard", async ({ page }) => {
  await page.goto("/");
  await page.getByRole("slider", { name: "Time of day" }).focus();
  await page.keyboard.press("End");
  await expect(page.locator(".demo-counts dd").last()).toHaveText("40");
  await page.getByRole("button", { name: "Play the day" }).click();
  await expect(page.getByRole("button", { name: "Pause" })).toBeVisible();
});

test("the fraud chart switches models, and the theme is remembered", async ({ page }) => {
  await page.goto("/");
  await page.getByLabel("After tuning").check();
  await expect(page.getByText("121 of 198 fraud cases caught")).toBeVisible();
  await page.getByRole("button", { name: "Dark theme" }).click();
  await page.goto("/projects/fraud-detection/");
  await expect(page.locator("html")).toHaveAttribute("data-theme", "dark");
});

test("every tab of the debt demo is accessible", async ({ page }) => {
  await page.goto("/demos/debt-tracker/");
  for (const name of ["This month", "Payday", "Spending", "Debts", "What-if", "Payments"]) {
    await page.getByRole("tab", { name }).click();
    const { violations } = await new AxeBuilder({ page }).analyze();
    expect(violations.map((v) => `${name} ${v.id}: ${v.nodes.map((n) => n.target).join(", ")}`)).toEqual([]);
  }
});

test("the debt demo takes a payment, imports transactions, and shows a what-if", async ({ page }) => {
  await page.goto("/demos/debt-tracker/");
  const total = page.locator("#s-total");
  const before = await total.innerText();
  await page.getByRole("button", { name: "+ Log payment" }).click();
  await page.getByRole("button", { name: "Save" }).click();
  await expect(total).not.toHaveText(before);
  await page.getByRole("tab", { name: "Spending" }).click();
  await page.getByRole("button", { name: "Use sample transactions" }).click();
  await page.getByRole("button", { name: "Read transactions" }).click();
  expect((await new AxeBuilder({ page }).analyze()).violations.map((v) => v.id)).toEqual([]);
  await page.getByRole("button", { name: /^Import \d/ }).click();
  await expect(page.getByText(/^Saved \d+ purchases/)).toBeVisible();
  await page.getByRole("tab", { name: "What-if" }).click();
  await page.getByLabel("One-time extra payment").fill("2000");
  await page.keyboard.press("Tab");
  await expect(page.getByText(/^saves \$/)).toBeVisible();
});
