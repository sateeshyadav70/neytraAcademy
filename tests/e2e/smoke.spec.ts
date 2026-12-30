import { expect, test, type Page } from "@playwright/test";
const widths = [320, 375, 425, 768, 1024, 1280, 1440, 1920];

const testPath = "/online-test/arithmetic-aptitude-quick-drill";
async function responsive(page: Page) {
  for (const width of widths) {
    await page.setViewportSize({ width, height: 860 });
    await page.evaluate(
      () =>
        new Promise<void>((resolve) => requestAnimationFrame(() => resolve())),
    );
    const overflow = await page.evaluate(
      () => document.documentElement.scrollWidth - innerWidth,
    );
    expect(overflow, page.url() + " at " + width).toBeLessThanOrEqual(0);
  }
}

test("directory, exercise, check, explanation, saved question and discussion", async ({
  page,
}) => {
  await page.goto("/");
  await expect(
    page.getByRole("heading", { name: "Practice by Category" }),
  ).toBeVisible();
  await responsive(page);
  await page
    .locator("main")
    .getByRole("link", { name: "Arithmetic Aptitude", exact: true })
    .click();
  await expect(page.locator("h1")).toHaveText("Arithmetic Aptitude");
  await page.getByRole("link", { name: /^Percentage\s*\d+ questions/ }).click();
  await expect(page.locator("h1")).toHaveText("Percentage");
  await expect(page.locator(".question")).toHaveCount(5);
  await expect(page.locator(".question").first()).toBeVisible();
  await responsive(page);
  await page.setViewportSize({ width: 375, height: 800 });
  await page.getByRole("link", { name: "Next", exact: true }).click();
  await expect(page).toHaveURL(/page=2/);
  const question = page.locator(".question").first();
  await expect(question.locator("h2")).toHaveText("Q6");
  const id = (await question.getAttribute("id"))!.slice(2);
  const solution = await page.request.get(
    "/api/v1/questions/" + id + "/explanation",
  );
  expect(solution.ok()).toBe(true);
  const { correctOptionId, explanation } = (await solution.json()).data;
  const choices = question.locator(".choice");
  const correct = await question
    .locator("input")
    .evaluateAll(
      (inputs, key) => inputs.findIndex((input) => input instanceof HTMLInputElement && input.value === key),
      correctOptionId,
    );
  expect(correct).toBeGreaterThanOrEqual(0);
  await choices.nth(correct === 0 ? 1 : 0).click();
  await expect(question.locator(".solution")).toContainText("Incorrect.");
  await question.getByText("Try again").click();
  await expect(question.locator(".solution")).toHaveCount(0);
  await choices.nth(correct).click();
  await expect(question.locator(".solution")).toContainText("Correct!");
  await expect(question.locator(".solution")).toContainText(explanation);
  await question.getByText("Try again").click();
  await question.getByText("View Answer").click();
  await expect(question.locator(".solution")).toContainText("Answer");
  await question.getByRole("button", { name: "Bookmark", exact: true }).click();
  await question.getByText("Discuss").click();
  await expect(
    question.getByRole("button", { name: "Post comment" }),
  ).toBeEnabled();
  {
    const name = "Practice reader";
    const comment =
      "Can someone explain <b>another approach</b> to this question?";
    await question.getByLabel("Display name").fill(name);
    await question.getByLabel("Comment", { exact: true }).fill(comment);
    await question.getByText("Post comment").click();
    await expect(question.getByText("Comment posted.")).toBeVisible();
    await expect(question.locator(".comment").first()).toContainText(comment);
    await expect(
      question.locator(".comment b").filter({ hasText: "another approach" }),
    ).toHaveCount(0);
    await question
      .locator(".comment")
      .first()
      .getByText("Reply", { exact: true })
      .first()
      .click();
    await question
      .getByLabel("Comment", { exact: true })
      .fill("Try writing the change as a fraction first.");
    await question.getByText("Post reply").click();
    await expect(question.locator(".comment.reply").first()).toBeVisible();
  }
  await page.getByRole("link", { name: "Bookmarks" }).first().click();
  await page.reload();
  await page.getByText("Open question").click();
  await expect(page).toHaveURL(/page=2#q-/);
  const saved = page.locator(new URL(page.url()).hash);
  await expect(saved.locator("h2")).toHaveText("Q6");
  await expect(saved).toBeInViewport();
  await page.goto("/bookmarks");
  await page.getByRole("button", { name: "Remove" }).click();
  await expect(page.getByText(/No bookmarks/)).toBeVisible();
});

test("navbar practice links open the matching category with topics", async ({ page }) => {
  await page.setViewportSize({ width: 1440, height: 900 });
  await page.goto("/");
  const nav = page.getByRole("navigation", { name: "Main navigation" });
  const cases = [
    ["Aptitude", "Arithmetic Aptitude"],
    ["Reasoning", "Logical Reasoning"],
    ["Verbal Ability", "Verbal Ability"],
    ["General Knowledge", "General Knowledge"],
    ["Programming", "Programming"],
  ] as const;
  for (const [link, heading] of cases) {
    await nav.getByRole("link", { name: link, exact: true }).click();
    await expect(page.locator("main h1")).toHaveText(heading);
    await expect(page.locator("main .row-link").filter({ hasText: /\d+ questions/ }).first()).toBeVisible();
  }

  await page.setViewportSize({ width: 375, height: 800 });
  for (const [menu, category] of [
    ["Aptitude", "Data Interpretation"],
    ["Reasoning", "Verbal Reasoning"],
    ["Reasoning", "Non-Verbal Reasoning"],
    ["Programming", "Computer Science"],
    ["Programming", "Engineering"],
  ] as const) {
    await page.getByLabel("Toggle navigation menu").click();
    await nav.getByRole("button", { name: menu + " menu" }).click();
    await nav.getByRole("link", { name: category, exact: true }).click();
    await expect(page.locator("main h1")).toHaveText(category);
  }
});

test("mobile navigation, articles, keyboard suggestions, paginated search", async ({
  page,
}) => {
  await page.setViewportSize({ width: 320, height: 750 });
  await page.goto("/");
  await page.getByLabel("Toggle navigation menu").click();
  await page.getByRole("button", { name: "Interview menu" }).click();
  await page.locator("header").getByText("Group Discussion").click();
  await expect(page.locator("h1")).toHaveText("Group Discussion Topics");
  await page.locator("main a.listing").first().click();
  await expect(page.locator(".reading")).toBeVisible();
  const search = page.getByRole("combobox", { name: "Search Neytr Academy" });
  await search.fill("percent");
  await expect(page.getByRole("option").first()).toBeVisible();
  await search.press("ArrowDown");
  await search.press("Enter");
  await expect(page.locator("h1")).toHaveText("Percentage");
  await search.fill("percentage");
  await search.press("Enter");
  await expect(page.locator("h2").first()).toContainText("results");
  await page.getByRole("link", { name: "Next" }).click();
  await expect(page).toHaveURL(/page=2/);
  await responsive(page);
  await page
    .locator(".listing")
    .filter({ hasText: "Difficulty:" })
    .first()
    .click();
  await expect(page).toHaveURL(/#q-/);
  await expect(page.locator(new URL(page.url()).hash)).toBeInViewport();
});

test("server timer, edits, failure recovery, review flags, submission and private results", async ({
  page,
  browser,
}) => {
  await page.goto("/online-test");
  await responsive(page);
  await page.goto(testPath);
  await page.getByRole("button", { name: "Start Test" }).click();
  await expect(page).toHaveURL(/\/attempt\//);
  const timer = page.getByRole("timer");
  await expect(timer).toBeVisible();
  const time = await timer.textContent();
  await expect(timer).not.toHaveText(time!);
  await responsive(page);
  await page.setViewportSize({ width: 320, height: 800 });
  const options = page.locator(".choice");
  await options.first().click();
  await options.nth(1).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.getByText("Mark for review").click();
  await page.getByText("Save and Next").click();
  await expect(page.getByText("Question 2 of 10")).toBeVisible();
  await page.reload();
  await expect(page.getByText("Question 2 of 10")).toBeVisible();
  await page
    .getByRole("button", { name: "Question 1, marked", exact: true })
    .click();
  await expect(page.getByRole("radio").nth(1)).toBeChecked();
  await page.getByText("Clear response").click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.route("**/answers", (route) => route.abort(), { times: 1 });
  await options.nth(2).click();
  await expect(page.getByText("Not saved", { exact: true })).toBeVisible();
  await page.getByText("Submit Test", { exact: true }).click();
  await page.getByText("Confirm submission").click();
  await expect(
    page.getByText("Retry all unsaved answers before submitting."),
  ).toBeVisible();
  await page.getByRole("button", { name: "Retry unsaved answers" }).click();
  await expect(page.getByText("Saved", { exact: true })).toBeVisible();
  await page.route(
    "**/answers",
    async (route) => {
      await new Promise((r) => setTimeout(r, 900));
      await route.continue();
    },
    { times: 1 },
  );
  await options.first().click();
  await page.getByText("Submit Test", { exact: true }).click();
  await page.getByText("Confirm submission").click();
  await expect(page).toHaveURL(/\/result\//);
  await expect(page.getByText("Question review")).toBeVisible();
  await expect(page.locator("article").first()).toContainText(
    "Your answer — A",
  );
  const response = await page.request.get(
    "/api/v1/attempts/" + page.url().split("/").pop() + "/result",
  );
  expect(response.headers()["cache-control"]).toContain("no-store");
  const result = (await response.json()).data;
  const score = result.review[0].correctOptionId === "a" ? 1 : 0;
  expect(result).toMatchObject({
    score,
    correctCount: score,
    incorrectCount: 1 - score,
    attemptedCount: 1,
    unansweredCount: 9,
    percentage: score * 10,
  });
  await expect(page.locator("dd").first()).toHaveText(score + " / 10");
  const session = (await page.context().cookies()).find(
    (c) => c.name === "prepbix_sid",
  );
  expect(session).toMatchObject({
    httpOnly: true,
    secure: true,
    sameSite: "Lax",
  });
  await page.getByRole("button", { name: "Unanswered", exact: true }).click();
  await expect(page.locator("article")).toHaveCount(9);
  await responsive(page);
  const other = await browser.newPage();
  await other.goto(page.url());
  await expect(other.locator("h1")).toHaveText("Private results");
  await other.close();
});

test("random test automatically submits once when the browser timer reaches zero", async ({
  page,
}) => {
  await page.clock.install();
  await page.goto("/online-test/arithmetic-full-mock-test");
  let submissions = 0;
  page.on("request", (req) => {
    if (req.url().endsWith("/submit")) submissions++;
  });
  await page.getByRole("button", { name: "Start Test" }).click();
  await expect(page.getByRole("timer")).toBeVisible();
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  const active = await page.request.get(
    "/api/v1/attempts/" + page.url().split("/").pop(),
  );
  expect(await active.text()).not.toMatch(
    /correctOptionId|explanation|gradingSnapshot/,
  );
  await page.clock.fastForward(30 * 60 * 1000);
  await expect(page).toHaveURL(/\/result\//);
  await expect(page.getByText("Question review")).toBeVisible();
  expect(submissions).toBe(1);
});

test("public content, print styles, tables, code and metadata", async ({
  page,
}) => {
  await page.emulateMedia({ reducedMotion: "reduce" });
  await page.goto("/practice/data-interpretation/table-charts");
  await expect(page.locator("table").first()).toBeVisible();
  await page.getByRole("button", { name: "Show chart" }).first().click();
  await page
    .getByRole("combobox", { name: "Compare by" })
    .selectOption({ index: 1 });
  await expect(page.locator("figure")).toBeVisible();
  await responsive(page);
  await page.goto("/practice/programming/javascript");
  await expect(page.locator("pre").first()).toBeVisible();
  await responsive(page);
  await expect(page.locator("html")).not.toHaveClass(/lenis/);
  await page.emulateMedia({ media: "print" });
  await expect(page.locator("header")).toBeHidden();
  await expect(page.getByText("View Answer").first()).toBeHidden();
  await expect(page.locator(".prompt").first()).toBeVisible();
  await page.emulateMedia({ media: "screen" });
  for (const section of [
    "interview",
    "current-affairs",
    "placement-papers",
    "group-discussion",
  ]) {
    await page.goto("/" + section);
    await page.locator("main .listing").first().click();
    await expect(page.locator(".reading")).toBeVisible();
    const canonical = await page
      .locator('link[rel="canonical"]')
      .getAttribute("href");
    expect(new URL(canonical!).pathname).toEqual(new URL(page.url()).pathname);
  }
  const sitemap = await page.request.get("/sitemap.xml");
  expect(await sitemap.text()).toContain(
    "/practice/arithmetic-aptitude/percentage",
  );
  await page.goto("/practice/no-such-category");
  await expect(page.locator("h1")).toContainText("404");
});

test("public practice is readable without JavaScript and contains no key", async ({
  browser,
  baseURL,
}) => {
  const page = await browser.newPage({ javaScriptEnabled: false, baseURL });
  await page.goto("/");
  await expect(page.locator(".directory-card").first()).toBeVisible();
  await page.goto("/practice/arithmetic-aptitude/percentage");
  await expect(page.locator(".question")).toHaveCount(5);
  await expect(page.locator(".question").first()).toBeVisible();
  expect(await page.content()).not.toMatch(/correctOptionId|gradingSnapshot/);
  await page.close();
});

test("practice recovers after an API error and rejects invalid parameters", async ({
  page,
}) => {
  await page.goto("/practice/arithmetic-aptitude/percentage");
  const question = page.locator(".question").first();
  await page.route(
    "**/check",
    (route) =>
      route.fulfill({
        status: 503,
        json: {
          success: false,
          message: "Service temporarily unavailable",
          error: { code: "SERVICE_UNAVAILABLE" },
        },
      }),
    { times: 1 },
  );
  await question.locator("label").first().click();
  await expect(question.getByRole("alert")).toHaveText(
    "Service temporarily unavailable",
  );
  await question.locator("label").first().click();
  await expect(question.locator(".solution")).toBeVisible();
  await expect(question.getByRole("alert")).toHaveCount(0);
  const invalid = await page.request.get("/api/v1/questions/invalid");
  expect(invalid.status()).toBe(400);
  expect(await invalid.json()).toMatchObject({
    success: false,
    error: { code: "VALIDATION_ERROR" },
  });
  await page.goto("/result/invalid");
  await expect(page.locator("h1")).toContainText("404");
});
