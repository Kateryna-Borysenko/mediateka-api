import request from "supertest";
import { beforeEach, describe, expect, it } from "vitest";
import { app } from "../app.ts";
import { prisma } from "../db/prisma.ts";

// An agent keeps the session cookie between requests, like a browser.
let agent = request.agent(app);

beforeEach(async () => {
  // Sessions and media items are deleted together with their user.
  await prisma.user.deleteMany();

  agent = request.agent(app);
  await agent
    .post("/auth/register")
    .send({ email: "user@example.com", password: "password123" });
});

describe("POST /media", () => {
  it("creates an item with the planned status by default", async () => {
    const res = await agent
      .post("/media")
      .send({ title: "Dune", type: "book" });

    expect(res.status).toBe(201);
    expect(res.body).toMatchObject({
      title: "Dune",
      type: "book",
      status: "planned",
      rating: null,
      completedAt: null,
    });
  });

  it("sets the completion date when creating a completed item", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed", rating: 5 });

    const item = await prisma.mediaItem.findFirstOrThrow();
    expect(item.completedAt).toBeInstanceOf(Date);
  });

  it("rejects an item without a title", async () => {
    const res = await agent.post("/media").send({ type: "book" });

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.title");
  });
});

describe("GET /media/:id", () => {
  it("returns an item by id", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ id: item.id, title: "Dune" });
  });

  it("returns 404 for an item that does not exist", async () => {
    const res = await agent.get("/media/999999");

    expect(res.status).toBe(404);
  });
});

describe("PATCH /media/:id", () => {
  it("updates the title of an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent
      .patch(`/media/${item.id}`)
      .send({ title: "Dune Messiah" });

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({ title: "Dune Messiah", type: "book" });
  });

  it("rejects an empty update", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({});

    expect(res.status).toBe(400);
  });
});

describe("DELETE /media/:id", () => {
  it("deletes an item", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(204);
    expect(await prisma.mediaItem.count()).toBe(0);
  });
});

describe("GET /media", () => {
  it("returns 401 without a session", async () => {
    const res = await request(app).get("/media");

    expect(res.status).toBe(401);
  });

  it("lists the newest items first by default", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Third" }, { title: "Second" }, { title: "First" }],
    });
  });

  it("filters items by status", async () => {
    await agent
      .post("/media")
      .send({ title: "Dune", type: "book", status: "completed" });
    await agent
      .post("/media")
      .send({ title: "Hades", type: "game", status: "planned" });

    const res = await agent.get("/media?status=completed");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("returns the requested page with the totals", async () => {
    await agent.post("/media").send({ title: "First", type: "book" });
    await agent.post("/media").send({ title: "Second", type: "book" });
    await agent.post("/media").send({ title: "Third", type: "book" });

    const res = await agent.get("/media?page=2&perPage=2");

    expect(res.body).toMatchObject({
      items: [{ title: "First" }],
      page: 2,
      perPage: 2,
      totalItems: 3,
      totalPages: 2,
    });
  });

  it("rejects an invalid page number", async () => {
    const res = await agent.get("/media?page=0");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.page");
  });
});

describe("GET /media sorted by rating", () => {
  // Added in this order, so the newest item is "Unrated new".
  beforeEach(async () => {
    const items = [
      { title: "Unrated old", type: "book", status: "completed" },
      { title: "Four old", type: "book", status: "completed", rating: 4 },
      { title: "Two", type: "book", status: "completed", rating: 2 },
      { title: "Five", type: "book", status: "completed", rating: 5 },
      { title: "Four new", type: "book", status: "completed", rating: 4 },
      { title: "Unrated new", type: "book", status: "planned" },
    ];
    for (const item of items) {
      await agent.post("/media").send(item).expect(201);
    }
  });

  it.each([
    [
      "sort=rating&order=desc",
      ["Five", "Four new", "Four old", "Two", "Unrated new", "Unrated old"],
    ],
    [
      "sort=rating&order=asc",
      ["Two", "Four new", "Four old", "Five", "Unrated new", "Unrated old"],
    ],
    [
      "sort=rating",
      ["Five", "Four new", "Four old", "Two", "Unrated new", "Unrated old"],
    ],
    [
      "sort=rating&status=completed",
      ["Five", "Four new", "Four old", "Two", "Unrated old"],
    ],
    ["sort=rating&status=planned", ["Unrated new"]],
  ])("orders the items for ?%s", async (query, titles) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: titles.map((title) => ({ title })),
      totalItems: titles.length,
    });
  });

  it("sorts the whole list before splitting it into pages", async () => {
    const res = await agent.get(
      "/media?sort=rating&order=asc&page=2&perPage=2",
    );

    expect(res.body).toMatchObject({
      items: [{ title: "Four old" }, { title: "Five" }],
      page: 2,
      perPage: 2,
      totalItems: 6,
      totalPages: 3,
    });
  });

  it.each([
    ["sort=title", "sort"],
    ["sort=rating&order=up", "order"],
  ])("rejects an unknown value in ?%s", async (query, field) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty(`errors.${field}`);
  });

  it.each(["asc", "desc", "up"])(
    "rejects order=%s without sort and explains why",
    async (order) => {
      const res = await agent.get(`/media?order=${order}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty(
        "errors.order",
        expect.arrayContaining(["Allowed only together with sort=rating"]),
      );
    },
  );
});

describe("GET /media filtered by type", () => {
  // Added in this order, so the newest item is "Book planned".
  beforeEach(async () => {
    const items = [
      { title: "Book five", type: "book", status: "completed", rating: 5 },
      { title: "Movie", type: "movie", status: "completed", rating: 4 },
      { title: "Book two", type: "book", status: "completed", rating: 2 },
      { title: "Series", type: "series", status: "in_progress" },
      { title: "Game", type: "game", status: "planned" },
      { title: "Book planned", type: "book", status: "planned" },
    ];
    for (const item of items) {
      await agent.post("/media").send(item).expect(201);
    }
  });

  it.each([
    ["type=book", ["Book planned", "Book two", "Book five"]],
    ["type=movie", ["Movie"]],
    ["type=series", ["Series"]],
    ["type=game", ["Game"]],
    ["type=book&status=completed", ["Book two", "Book five"]],
    ["type=book&sort=rating", ["Book five", "Book two", "Book planned"]],
    [
      "type=book&status=completed&sort=rating&order=asc",
      ["Book two", "Book five"],
    ],
    ["type=game&status=completed", []],
  ])("returns only the matching items for ?%s", async (query, titles) => {
    const res = await agent.get(`/media?${query}`);

    expect(res.status).toBe(200);
    expect(res.body).toMatchObject({
      items: titles.map((title) => ({ title })),
      totalItems: titles.length,
      totalPages: titles.length === 0 ? 0 : 1,
    });
  });

  it.each(["", "typ=book"])(
    "returns items of all types for ?%s",
    async (query) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(200);
      expect(res.body).toHaveProperty("totalItems", 6);
    },
  );

  it.each([
    [2, ["Book five"]],
    [5, []],
  ])(
    "counts only the matching items in the totals on page %i",
    async (page, titles) => {
      const res = await agent.get(`/media?type=book&page=${page}&perPage=2`);

      expect(res.status).toBe(200);
      expect(res.body).toMatchObject({
        items: titles.map((title) => ({ title })),
        page,
        perPage: 2,
        totalItems: 3,
        totalPages: 2,
      });
    },
  );

  it.each(["type=podcast", "type=", "type=Book"])(
    "rejects ?%s and names the allowed types",
    async (query) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.type", [
        'Invalid option: expected one of "book"|"movie"|"series"|"game"',
      ]);
    },
  );

  it.each(["type=book&type=book", "type=book&type=movie"])(
    "rejects several types in ?%s and explains why",
    async (query) => {
      const res = await agent.get(`/media?${query}`);

      expect(res.status).toBe(400);
      expect(res.body).toHaveProperty("errors.type", [
        "Only one type is allowed",
      ]);
    },
  );

  it("reports every invalid parameter", async () => {
    const res = await agent.get("/media?type=podcast&page=0&order=asc");

    expect(res.status).toBe(400);
    expect(res.body).toHaveProperty("errors.type");
    expect(res.body).toHaveProperty("errors.page");
    expect(res.body).toHaveProperty("errors.order");
  });
});

describe("another user's items", () => {
  beforeEach(async () => {
    const otherAgent = request.agent(app);
    await otherAgent
      .post("/auth/register")
      .send({ email: "other@example.com", password: "password123" });
    await otherAgent.post("/media").send({ title: "Hades", type: "game" });
  });

  it("returns 404 when reading another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.get(`/media/${item.id}`);

    expect(res.status).toBe(404);
  });

  it("returns 404 and changes nothing when updating another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.patch(`/media/${item.id}`).send({ title: "Mine" });

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.findFirstOrThrow()).toEqual(item);
  });

  it("returns 404 and keeps the item when deleting another user's item", async () => {
    const item = await prisma.mediaItem.findFirstOrThrow();

    const res = await agent.delete(`/media/${item.id}`);

    expect(res.status).toBe(404);
    expect(await prisma.mediaItem.count()).toBe(1);
  });

  it("lists only the user's own items", async () => {
    await agent.post("/media").send({ title: "Dune", type: "book" });

    const res = await agent.get("/media");

    expect(res.body).toMatchObject({
      items: [{ title: "Dune" }],
      totalItems: 1,
    });
  });

  it("lists only the user's own items of the requested type", async () => {
    await agent.post("/media").send({ title: "Celeste", type: "game" });

    const res = await agent.get("/media?type=game");

    expect(res.body).toMatchObject({
      items: [{ title: "Celeste" }],
      totalItems: 1,
    });
  });
});
