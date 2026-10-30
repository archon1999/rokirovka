import { afterEach, describe, expect, it, vi } from "vitest";
import { api, post } from "./api";

afterEach(() => vi.unstubAllGlobals());
describe("Session HTTP contract", () => {
  it("explains a network interruption in Uzbek", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockRejectedValue(new TypeError("Failed to fetch")),
    );
    await expect(api("/resources/")).rejects.toThrow(
      "Serverga ulanib bo‘lmadi.",
    );
  });
  it("preserves request cancellation so it is not shown as a network error", async () => {
    const cancellation = new DOMException("Cancelled", "AbortError");
    vi.stubGlobal("fetch", vi.fn().mockRejectedValue(cancellation));
    await expect(api("/resources/")).rejects.toBe(cancellation);
  });
  it("uses the newly rotated CSRF token on the next mutation", async () => {
    const fetch = vi
      .fn()
      .mockResolvedValueOnce(new Response(JSON.stringify({ csrf: "first" })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ csrf: "rotated" })))
      .mockResolvedValueOnce(new Response(JSON.stringify({ correct: true })));
    vi.stubGlobal("fetch", fetch);
    await api("/session/");
    await post("/session/guest/");
    await post("/training/start/", { mode: "practice" });
    const guest = fetch.mock.calls[1][1];
    const mutation = fetch.mock.calls[2][1];
    expect(guest.headers["X-CSRFToken"]).toBe("first");
    expect(mutation.headers["X-CSRFToken"]).toBe("rotated");
    expect(mutation.credentials).toBe("same-origin");
  });
  it("preserves a useful validation message instead of returning a successful-looking state", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ email: ["Email band."] }), {
          status: 400,
        }),
      ),
    );
    await expect(post("/auth/register/", {})).rejects.toThrow("Email band.");
  });
  it("uses the current CSRF cookie even when the initial session request could not complete", async () => {
    const browser = { cookie: "other=value; rokirovka_csrf=current-cookie" };
    const fetch = vi.fn().mockResolvedValue(new Response("{}"));
    vi.stubGlobal("document", browser);
    vi.stubGlobal("fetch", fetch);
    await post("/auth/login/", {});
    expect(fetch.mock.calls[0][1].headers["X-CSRFToken"]).toBe(
      "current-cookie",
    );
    browser.cookie = "rokirovka_csrf=rotated-cookie";
    fetch.mockResolvedValueOnce(new Response("{}"));
    await post("/preferences/", {});
    expect(fetch.mock.calls[1][1].headers["X-CSRFToken"]).toBe(
      "rotated-cookie",
    );
  });
  it("distinguishes a session verification failure from a network interruption", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response("<html>Forbidden</html>", { status: 403 }),
        ),
    );
    await expect(post("/auth/login/", {})).rejects.toThrow(
      "Sessiyani tekshirib bo‘lmadi.",
    );
  });
  it("explains rate limiting in Uzbek without exposing an untranslated upstream message", async () => {
    vi.stubGlobal(
      "fetch",
      vi.fn().mockResolvedValue(
        new Response(JSON.stringify({ detail: "Request was throttled." }), {
          status: 429,
        }),
      ),
    );
    await expect(api("/session/")).rejects.toThrow("So‘rovlar juda ko‘paydi.");
  });
  it("handles a non-JSON upstream failure with an actionable error", async () => {
    vi.stubGlobal(
      "fetch",
      vi
        .fn()
        .mockResolvedValue(
          new Response("<html>Bad Gateway</html>", { status: 502 }),
        ),
    );
    await expect(api("/curriculum/")).rejects.toThrow(
      "Server bilan aloqa uzildi.",
    );
  });
});
