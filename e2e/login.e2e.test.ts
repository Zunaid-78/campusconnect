/**
 * Selenium end-to-end smoke test.
 * Prerequisites: app running on http://localhost:3000, database seeded (npm run db:seed), Chrome installed.
 * Run: npm run e2e
 */
import { describe, it, expect, beforeAll, afterAll } from "vitest";
import { Builder, By, until, WebDriver } from "selenium-webdriver";
import chrome from "selenium-webdriver/chrome";

const BASE = process.env.E2E_BASE_URL ?? "http://localhost:3000";
let driver: WebDriver;

async function login(email: string, password: string) {
  await driver.get(`${BASE}/login`);
  await driver.findElement(By.id("email")).sendKeys(email);
  await driver.findElement(By.id("password")).sendKeys(password);
  await driver.findElement(By.id("login-submit")).click();
}

describe("CampusConnect E2E", () => {
  beforeAll(async () => {
    const options = new chrome.Options().addArguments("--headless=new");
    driver = await new Builder().forBrowser("chrome").setChromeOptions(options as any).build();
  });
  afterAll(async () => { await driver?.quit(); });

  it("student can log in and sees their role in the nav", async () => {
    await login("student@ruet.ac.bd", "Password123!");
    const who = await driver.wait(until.elementLocated(By.id("whoami")), 45000);
    expect(await who.getText()).toContain("STUDENT");
  });

  it("wrong password shows an error", async () => {
    await driver.manage().deleteAllCookies();
    await login("student@ruet.ac.bd", "wrong-password");
    const err = await driver.wait(until.elementLocated(By.id("login-error")), 10000);
    expect(await err.getText()).toMatch(/Invalid/);
  });

  it("student is redirected away from the admin analytics page", async () => {
    await driver.manage().deleteAllCookies();
    await login("student@ruet.ac.bd", "Password123!");
    await driver.wait(until.elementLocated(By.id("whoami")), 45000);
    await driver.get(`${BASE}/analytics`);
    await driver.wait(until.urlContains("/login"), 10000);
  });
});
