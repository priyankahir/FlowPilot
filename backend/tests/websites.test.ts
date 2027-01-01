import { randomUUID } from "node:crypto";
import request from "supertest";
import { describe, expect, it, vi } from "vitest";
import { AuditError } from "../src/modules/audits/engine/audit-error.js";
import { fetchResource } from "../src/modules/audits/engine/fetch-resource.js";
import type { PublicWebsite } from "../src/modules/websites/website.service.js";
import {
  app,
  ORIGIN,
  post,
  setPlan,
  signUpWithPlan,
  useDatabase,
} from "./helpers/api.js";

// No test depends on a website of somebody else.
vi.mock("../src/modules/audits/engine/fetch-resource.js", () => ({
  fetchResource: vi.fn(() => Promise.resolve({ status: 200 })),
}));

useDatabase();

type Client = Awaited<ReturnType<typeof signUpWithPlan>>["client"];

const DAILY = 1440;
const PATH = "/api/v1/websites";

const add = (client: Client, details: object = {}) =>
  post(
    "/websites",
    {
      url: `${randomUUID()}.example.com`,
      auditIntervalMinutes: DAILY,
      ...details,
    },
    client,
  );

const update = (client: Client, id: string, changes: object) =>
  client.patch(`${PATH}/${id}`).set("Origin", ORIGIN).send(changes);

const remove = (client: Client, id: string) =>
  client.delete(`${PATH}/${id}`).set("Origin", ORIGIN);

const websiteOf = (response: { body: unknown }) =>
  (response.body as { data: PublicWebsite }).data;

/** Adds websites one by one, so that the first name is the oldest. */
async function addNamed(client: Client, names: string[], minutes = DAILY) {
  const ids: Record<string, string> = {};
  for (const name of names) {
    const response = await add(client, { name, auditIntervalMinutes: minutes });
    expect(response.status).toBe(201);
    ids[name] = websiteOf(response).id;
  }
  return ids;
}

const list = async (client: Client) => {
  const response = await client.get(`${PATH}?pageSize=100`);
  expect(response.status).toBe(200);
  return (response.body as { data: { results: PublicWebsite[] } }).data.results;
};

const activeNames = async (client: Client) =>
  (await list(client))
    .filter(({ status }) => status === "active")
    .map(({ name }) => name)
    .sort();

describe("the check before a website is saved", () => {
  const answerWith = (status: number) =>
    vi
      .mocked(fetchResource)
      .mockResolvedValueOnce({ status } as Awaited<
        ReturnType<typeof fetchResource>
      >);

  it("refuses an address that cannot be opened, with the reason on the field", async () => {
    const { client } = await signUpWithPlan();
    const message = "The address nowhere.example.com does not exist.";
    vi.mocked(fetchResource).mockRejectedValueOnce(
      new AuditError(message, false),
    );

    const response = await add(client);

    expect(response.status).toBe(422);
    expect(response.body).toMatchObject({
      code: "WEBSITE_UNREACHABLE",
      error: { url: [message] },
    });
    expect(await list(client)).toHaveLength(0);
  });

  it("refuses a page that is not there, but not a website that answers with an error", async () => {
    const { client } = await signUpWithPlan("pro");
    const statuses = [];
    for (const status of [404, 410, 403, 503]) {
      answerWith(status);
      statuses.push((await add(client)).status);
    }
    expect(statuses).toEqual([422, 422, 201, 201]);
  });

  it("is not made when the plan has no room", async () => {
    const { client } = await signUpWithPlan();
    await add(client);
    vi.mocked(fetchResource).mockClear();

    expect((await add(client)).status).toBe(403);
    expect(fetchResource).not.toHaveBeenCalled();
  });
});

describe("adding a website", () => {
  it("tidies the address and uses it as the name", async () => {
    const { client } = await signUpWithPlan();
    const response = await add(client, {
      url: " HTTPS://Shop.Example.com/?ref=1 ",
    });
    expect(response.status).toBe(201);
    expect(websiteOf(response)).toMatchObject({
      name: "shop.example.com",
      url: "https://shop.example.com",
      status: "active",
      isPausedByPlan: false,
      auditIntervalMinutes: DAILY,
    });
  });

  it("explains an address or interval that cannot be used", async () => {
    const { client } = await signUpWithPlan();
    const response = await add(client, {
      url: "http://127.0.0.1",
      auditIntervalMinutes: 5,
    });
    expect(response.status).toBe(422);
    const { error } = response.body as { error: Record<string, string[]> };
    expect(Object.keys(error).sort()).toEqual(["auditIntervalMinutes", "url"]);
  });

  it("refuses the same website twice, but not for someone else", async () => {
    const { client } = await signUpWithPlan("pro");
    const other = await signUpWithPlan();
    expect((await add(client, { url: "example.com" })).status).toBe(201);

    const again = await add(client, { url: "http://www.example.com/" });

    expect(again.status).toBe(409);
    expect(again.body).toMatchObject({ code: "WEBSITE_EXISTS" });
    expect((await add(other.client, { url: "example.com" })).status).toBe(201);
  });

  it("stops at the limit of the plan, even when requests race", async () => {
    const { client } = await signUpWithPlan();

    const responses = await Promise.all([1, 2, 3, 4].map(() => add(client)));

    expect(responses.map(({ status }) => status).sort()).toEqual([
      201, 403, 403, 403,
    ]);
    expect(await list(client)).toHaveLength(1);
  });

  it("counts paused websites too", async () => {
    const { client } = await signUpWithPlan();
    const { first = "" } = await addNamed(client, ["first"]);
    await update(client, first, { status: "paused" });

    const response = await add(client);

    expect(response.status).toBe(403);
    expect(response.body).toMatchObject({
      code: "PLAN_LIMIT_REACHED",
      message:
        "The Free plan allows 1 website. Upgrade or delete a website first.",
    });
  });

  it.each([
    [undefined, 60, 403],
    ["pro", 60, 201],
    ["pro", 15, 403],
    ["business", 15, 201],
  ] as const)(
    "on the plan %s with an audit every %d minutes gives %d",
    async (plan, auditIntervalMinutes, status) => {
      const { client } = await signUpWithPlan(plan);
      const response = await add(client, { auditIntervalMinutes });
      expect(response.status).toBe(status);
    },
  );
});

describe("changing a website", () => {
  it("saves the name, interval and status, but never the address", async () => {
    const { client } = await signUpWithPlan("pro");
    const added = websiteOf(await add(client));

    const response = await update(client, added.id, {
      name: "Shop",
      auditIntervalMinutes: 60,
      status: "paused",
      url: "https://other.example",
      userId: "someone-else",
    });

    expect(response.status).toBe(200);
    expect(websiteOf(await client.get(`${PATH}/${added.id}`))).toEqual({
      ...added,
      nextAuditAt: null,
      name: "Shop",
      auditIntervalMinutes: 60,
      status: "paused",
    });
  });

  it("refuses an interval that the plan does not include", async () => {
    const { client } = await signUpWithPlan();
    const { id } = websiteOf(await add(client));
    const response = await update(client, id, { auditIntervalMinutes: 15 });
    expect(response.status).toBe(403);
  });

  it("deletes it and frees its place", async () => {
    const { client } = await signUpWithPlan();
    const { id } = websiteOf(await add(client));

    expect((await remove(client, id)).status).toBe(200);

    expect((await client.get(`${PATH}/${id}`)).status).toBe(404);
    expect((await add(client)).status).toBe(201);
  });
});

describe("ownership", () => {
  it("hides websites of other users completely", async () => {
    const owner = await signUpWithPlan();
    const stranger = await signUpWithPlan();
    const added = websiteOf(await add(owner.client));

    const responses = await Promise.all([
      stranger.client.get(`${PATH}/${added.id}`),
      update(stranger.client, added.id, { name: "Mine" }),
      remove(stranger.client, added.id),
      stranger.client.get(`${PATH}/not-an-id`),
    ]);

    expect(responses.map(({ status }) => status)).toEqual([404, 404, 404, 404]);
    expect(await list(stranger.client)).toEqual([]);
    expect(await list(owner.client)).toEqual([added]);
  });

  it("requires sign-in", async () => {
    const responses = await Promise.all([
      request(app).get(PATH),
      request(app).get(`${PATH}/not-an-id`),
      post("/websites", {}),
    ]);
    expect(responses.map(({ status }) => status)).toEqual([401, 401, 401]);
  });
});

describe("a change of plan", () => {
  it("pauses the newest websites over the limit and slows down the rest", async () => {
    const { client, userId } = await signUpWithPlan("business");
    await addNamed(client, ["a", "b", "c"], 15);

    await setPlan(userId, "business", -1);

    const websites = await list(client);
    expect(
      websites.map(({ name, status, isPausedByPlan }) => [
        name,
        status,
        isPausedByPlan,
      ]),
    ).toEqual([
      ["c", "paused", true],
      ["b", "paused", true],
      ["a", "active", false],
    ]);
    expect(
      websites.every(
        ({ auditIntervalMinutes }) => auditIntervalMinutes === DAILY,
      ),
    ).toBe(true);
  });

  it("lets the user choose another website to keep", async () => {
    const { client, userId } = await signUpWithPlan("pro");
    const { a = "", c = "" } = await addNamed(client, ["a", "b", "c"]);
    await setPlan(userId);
    expect(await activeNames(client)).toEqual(["a"]);

    const refused = await update(client, c, { status: "active" });
    expect(refused.body).toMatchObject({ code: "PLAN_LIMIT_REACHED" });

    await update(client, a, { status: "paused" });
    // The free place is not given to a website the user did not ask for.
    expect(await activeNames(client)).toEqual([]);
    expect((await update(client, c, { status: "active" })).status).toBe(200);
    expect(await activeNames(client)).toEqual(["c"]);
  });

  it("resumes what the plan paused after an upgrade, not what the user paused", async () => {
    const { client, userId } = await signUpWithPlan("pro");
    const { b = "" } = await addNamed(client, ["a", "b", "c", "d"]);
    await update(client, b, { status: "paused" });
    await setPlan(userId);
    expect(await activeNames(client)).toEqual(["a"]);

    await setPlan(userId, "pro");

    expect(await activeNames(client)).toEqual(["a", "c", "d"]);
  });

  it("resumes only one website when resumes race for the last place", async () => {
    const { client, userId } = await signUpWithPlan("pro");
    const ids = await addNamed(client, ["a", "b", "c"]);
    await setPlan(userId);
    await list(client);
    await update(client, ids.a ?? "", { status: "paused" });

    const responses = await Promise.all(
      Object.values(ids).map((id) => update(client, id, { status: "active" })),
    );

    expect(responses.map(({ status }) => status).sort()).toEqual([
      200, 403, 403,
    ]);
    expect(await activeNames(client)).toHaveLength(1);
  });

  it("gives one result when several pages load at once", async () => {
    const { client, userId } = await signUpWithPlan("pro");
    await addNamed(client, ["a", "b", "c"]);
    await setPlan(userId);

    const lists = await Promise.all([1, 2, 3].map(() => activeNames(client)));

    expect(lists).toEqual([["a"], ["a"], ["a"]]);
  });
});
