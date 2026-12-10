import type { ApiClientInterface } from "../../api/base-service";
import { SubscriptionsService } from "./subscriptions";
import { TicketsService } from "./tickets";

const clientReturning = (status: number, data: unknown) =>
  ({
    post: jest.fn().mockResolvedValue({ success: status < 400, status, data, headers: new Headers() }),
  }) as unknown as ApiClientInterface;

const deps = { getIdToken: async () => "id-token" };

describe("TicketsService.getExportLink", () => {
  it("returns export_failed when the wallet provider call fails", async () => {
    const service = new TicketsService(clientReturning(502, { error_identifier: "export_failed" }), deps);

    const [error] = await service.getExportLink({ id: "ticket-id", format: "google_wallet" });

    expect(error).toBe("export_failed");
  });

  it("returns server_error for a 502 without an error identifier", async () => {
    const service = new TicketsService(clientReturning(502, "<html>Bad Gateway</html>"), deps);

    const [error] = await service.getExportLink({ id: "ticket-id", format: "google_wallet" });

    expect(error).toBe("server_error");
  });

  it("keeps unauthorized for a format that is not exportable", async () => {
    const service = new TicketsService(clientReturning(403, { error_identifier: "not_exportable" }), deps);

    const [error] = await service.getExportLink({ id: "ticket-id", format: "google_wallet" });

    expect(error).toBe("unauthorized");
  });
});

describe("SubscriptionsService.getExportLink", () => {
  it("returns export_failed when the wallet provider call fails", async () => {
    const service = new SubscriptionsService(clientReturning(502, { error_identifier: "export_failed" }), deps);

    const [error] = await service.getExportLink({ id: "subscription-id", format: "google_wallet" });

    expect(error).toBe("export_failed");
  });
});
