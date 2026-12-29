import request from "supertest";
import { afterEach, describe, expect, it, vi } from "vitest";
import { app } from "../app.ts";

describe("GET /api-docs", () => {
  it("opens the page without a session", async () => {
    const res = await request(app).get("/api-docs").redirects(1);

    expect(res.status).toBe(200);
    expect(res.type).toBe("text/html");
    expect(res.text).toContain("swagger-ui");
  });
});

describe("when the API description cannot be loaded", () => {
  afterEach(() => {
    vi.doUnmock("yaml");
    vi.resetModules();
  });

  it("logs the error, returns 500 for the page and keeps the API working", async () => {
    const failure = new Error("Broken YAML");
    vi.resetModules();
    vi.doMock("yaml", () => ({
      parse: () => {
        throw failure;
      },
    }));
    const { logger } = await import("../logger.ts");
    const logError = vi.spyOn(logger, "error");

    const { app: appWithoutDocs } = await import("../app.ts");

    expect(logError).toHaveBeenCalledWith(
      { err: failure },
      "API documentation is unavailable",
    );

    const page = await request(appWithoutDocs).get("/api-docs");
    expect(page.status).toBe(500);
    expect(page.body).toEqual({ message: "Internal server error" });

    const login = await request(appWithoutDocs)
      .post("/auth/login")
      .send({ email: "nobody@example.com", password: "password123" });
    expect(login.status).toBe(401);

    const media = await request(appWithoutDocs).get("/media");
    expect(media.status).toBe(401);
  });
});
