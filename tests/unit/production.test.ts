import { afterEach, describe, expect, it, vi } from "vitest";
import { getEnv, resetEnvCacheForTests } from "@/config/env";
import { verifySameOrigin } from "@/lib/security/origin";
import { parseCookieHeader } from "@/lib/security/session";
import { normalizeError } from "@/lib/errors";
import { readJsonBody } from "@/lib/validation/body";
import { createDiscussionBodySchema } from "@/modules/discussion/validation";
import { searchQuerySchema } from "@/modules/search/validation";

afterEach(() => {
  vi.unstubAllEnvs();
  resetEnvCacheForTests();
});
function production() {
  vi.stubEnv("NODE_ENV", "production");
  vi.stubEnv("NEXT_PUBLIC_APP_URL", "https://example.test");
  vi.stubEnv("MONGODB_URI", "mongodb://127.0.0.1:27017/unit");
  vi.stubEnv("REDIS_URL", "rediss://cache.example.test:6379");
  vi.stubEnv("SESSION_SECRET", "a".repeat(48));
  resetEnvCacheForTests();
}
describe("production boundaries", () => {
  it("rejects placeholder secrets, plaintext hosted Redis and HTTP origins", () => {
    production();
    vi.stubEnv("SESSION_SECRET", "replace-with-" + "b".repeat(40));
    expect(getEnv).toThrow(/SESSION_SECRET/);
    production();
    vi.stubEnv("REDIS_URL", "redis://cache.example.test");
    expect(getEnv).toThrow(/TLS/);
    production();
    vi.stubEnv("NEXT_PUBLIC_APP_URL", "http://example.test");
    expect(getEnv).toThrow(/HTTPS/);
  });
  it("limits browser writes to the configured production origin", () => {
    production();
    const post = (origin: string) =>
      verifySameOrigin(
        new Request("https://example.test", {
          method: "POST",
          headers: { origin },
        }),
      );
    expect(() => post("https://example.test")).not.toThrow();
    expect(() => post("https://different.test")).toThrow();
    expect(() => post("http://example.test")).toThrow();
  });
  it("sanitizes unexpected errors and ignores malformed cookies", () => {
    production();
    expect(normalizeError(new Error("private message")).message).not.toContain(
      "private",
    );
    expect(parseCookieHeader("sid=%", "sid")).toBeNull();
  });
  it("bounds JSON, comments and search before service use", async () => {
    const body = (value: string) =>
      readJsonBody(
        new Request("http://localhost", { method: "POST", body: value }),
      );
    await expect(body("invalid")).rejects.toThrow(/JSON/);
    await expect(body("a".repeat(16385))).rejects.toThrow(/large/);
    expect(
      createDiscussionBodySchema.safeParse({
        displayName: "Reader",
        message: "a".repeat(1501),
      }).success,
    ).toBe(false);
    expect(searchQuerySchema.safeParse({ q: "x".repeat(101) }).success).toBe(
      false,
    );
  });
});
