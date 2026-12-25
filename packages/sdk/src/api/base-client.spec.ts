import { StandaloneApiClient } from "./standalone";

const signedIn = (token = "token-a") => ({ "X-ID-Token": token });

describe("BaseApiClient reads", () => {
  let answers: ((body: unknown, status?: number) => void)[];
  let fetchMock: jest.Mock;
  const realFetch = globalThis.fetch;
  const newClient = () => new StandaloneApiClient({ baseUrl: "https://id.example.com", apiKey: "key" });

  beforeEach(() => {
    answers = [];
    fetchMock = jest.fn(
      () =>
        new Promise((resolve) => {
          answers.push((body, status = 200) =>
            resolve({ ok: status < 400, status, headers: new Headers(), json: async () => JSON.parse(JSON.stringify(body)) }),
          );
        }),
    );
    globalThis.fetch = fetchMock as unknown as typeof fetch;
  });

  afterEach(() => {
    globalThis.fetch = realFetch;
  });

  it("sends identical reads of the signed-in user once while the first one runs", async () => {
    const client = newClient();
    const both = Promise.all([client.get("/profile", signedIn(), { lang: "de" }), client.get("/profile", signedIn(), { lang: "de" })]);
    expect(fetchMock).toHaveBeenCalledTimes(1);

    answers[0]({ fan: { name: "Ada" } });
    const [a, b] = await both;
    expect(b).toEqual(a);

    (a.data as { fan: { name: string } }).fan.name = "changed";
    expect(b.data).toEqual({ fan: { name: "Ada" } });
  });

  it("gives every caller the same error", async () => {
    const client = newClient();
    const both = Promise.all([client.get("/profile", signedIn()), client.get("/profile", signedIn())]);
    answers[0]({ error_identifier: "expired_id_token" }, 401);

    for (const response of await both) {
      expect(response).toMatchObject({ success: false, status: 401, data: { error_identifier: "expired_id_token" } });
    }
  });

  it("asks again once the first read is done, also after a lost connection", async () => {
    const client = newClient();
    const first = client.get("/profile", signedIn());
    answers[0]({});
    await first;

    fetchMock.mockImplementationOnce(() => Promise.reject(new TypeError("Failed to fetch")));
    expect(await client.get("/profile", signedIn())).toMatchObject({ success: false, connectionError: true });

    client.get("/profile", signedIn());
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });

  it("doesn't join a read that hangs for more than 5 seconds", async () => {
    const client = newClient();
    const now = jest.spyOn(Date, "now").mockReturnValue(0);
    const hanging = client.get("/profile", signedIn());
    now.mockReturnValue(5_000);
    const second = client.get("/profile", signedIn());
    expect(fetchMock).toHaveBeenCalledTimes(2);

    answers[0]({ from: "first" });
    await hanging;
    const joined = client.get("/profile", signedIn());
    expect(fetchMock).toHaveBeenCalledTimes(2);

    answers[1]({ from: "second" });
    expect(await second).toMatchObject({ data: { from: "second" } });
    expect(await joined).toMatchObject({ data: { from: "second" } });
    now.mockRestore();
  });

  it("keeps different parameters, tokens and headers apart", () => {
    const client = newClient();
    client.get("/tickets", signedIn(), { page: 1 });
    client.get("/tickets", signedIn(), { page: 2 });
    client.get("/tickets", signedIn("token-b"), { page: 1 });
    client.get("/tickets", { ...signedIn(), "Accept-Language": "fr" }, { page: 1 });
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("sends every read without an ID token, because some of them create something", () => {
    const client = newClient();
    client.get("/passkeys/new");
    client.get("/passkeys/new");
    expect(fetchMock).toHaveBeenCalledTimes(2);
  });

  it.each(["post", "patch", "delete"] as const)("never joins a read from before or during a %s", async (method) => {
    const client = newClient();
    client.get("/profile", signedIn());
    const write = method === "delete" ? client.delete("/profile", signedIn()) : client[method]("/profile", {}, signedIn());
    client.get("/profile", signedIn());
    expect(fetchMock).toHaveBeenCalledTimes(3);

    answers[1]({});
    await write;
    client.get("/profile", signedIn());
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("never joins a read from before or during a write of another client", async () => {
    const reader = newClient();
    const writer = newClient();
    reader.get("/profile", signedIn());
    const write = writer.patch("/profile", {}, signedIn());
    reader.get("/profile", signedIn());
    expect(fetchMock).toHaveBeenCalledTimes(3);

    answers[1]({});
    await write;
    reader.get("/profile", signedIn());
    expect(fetchMock).toHaveBeenCalledTimes(4);
  });

  it("notices a write of a client from another bundle, e.g. sdk-react next to the web components", () => {
    let otherBundle: typeof import("./standalone") | undefined;
    jest.isolateModules(() => {
      otherBundle = require("./standalone");
    });
    if (!otherBundle) throw new Error("the second copy did not load");
    expect(otherBundle.StandaloneApiClient).not.toBe(StandaloneApiClient);

    const reader = newClient();
    reader.get("/profile", signedIn());
    new otherBundle.StandaloneApiClient({ baseUrl: "https://id.example.com", apiKey: "key" }).patch("/profile", {}, signedIn());
    reader.get("/profile", signedIn());
    expect(fetchMock).toHaveBeenCalledTimes(3);
  });
});
