import { expect, it } from "vitest";
import request from "supertest";
import {
  app,
  ORIGIN,
  PASSWORD,
  post,
  signUp,
  useDatabase,
} from "./helpers/api.js";

useDatabase();

const NEW_PASSWORD = "Another-horse-2";

const patchMe = (
  body: object,
  client: Pick<ReturnType<typeof request>, "patch">,
) => client.patch("/api/v1/users/me").set("Origin", ORIGIN).send(body);

it("changes the name and nothing else", async () => {
  const { client, email } = await signUp();

  const response = await patchMe(
    { name: "  New Name ", role: "admin", email: "other@example.test" },
    client,
  );

  expect(response.status).toBe(200);
  const me = await client.get("/api/v1/users/me");
  expect(me.body).toMatchObject({
    data: { name: "New Name", role: "user", email },
  });
});

it("rejects an empty name", async () => {
  const { client } = await signUp();
  const response = await patchMe({ name: " " }, client);
  expect(response.status).toBe(422);
  expect(response.body).toHaveProperty("error.name");
});

it("requires sign-in for every account change", async () => {
  const responses = await Promise.all([
    patchMe({ name: "Nobody" }, request(app)),
    post("/auth/change-password", {
      currentPassword: PASSWORD,
      newPassword: NEW_PASSWORD,
    }),
  ]);
  expect(responses.map(({ status }) => status)).toEqual([401, 401]);
});

it("changes the password, keeps this device signed in and signs out the others", async () => {
  const { client, email } = await signUp();
  const otherDevice = request.agent(app);
  await post("/auth/login", { email, password: PASSWORD }, otherDevice);

  const response = await post(
    "/auth/change-password",
    { currentPassword: PASSWORD, newPassword: NEW_PASSWORD },
    client,
  );

  expect(response.status).toBe(200);
  const [here, there, oldPassword, newPassword] = await Promise.all([
    post("/auth/refresh", {}, client),
    post("/auth/refresh", {}, otherDevice),
    post("/auth/login", { email, password: PASSWORD }),
    post("/auth/login", { email, password: NEW_PASSWORD }),
  ]);
  expect([here, there, oldPassword, newPassword].map((r) => r.status)).toEqual([
    200, 401, 401, 200,
  ]);
});

it("does not change the password without the current one", async () => {
  const { client, email } = await signUp();
  const response = await post(
    "/auth/change-password",
    { currentPassword: "Wrong-password-1", newPassword: NEW_PASSWORD },
    client,
  );
  expect(response.status).toBe(400);
  expect(response.body).toHaveProperty("error.currentPassword");
  const login = await post("/auth/login", { email, password: PASSWORD });
  expect(login.status).toBe(200);
});
