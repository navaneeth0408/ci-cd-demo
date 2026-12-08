import { describe, it, expect, vi, afterEach } from "vitest";
import { fetchRecords } from "../recordService.js";
import { calculateRecordStats } from "../app.js";

describe("fetchRecords integration", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("fetches, processes, and returns records from a mocked external API", async () => {
    const apiUrl = "https://mock.branchflow.local/api/records";
    const mockedApiResponse = [
      {
        id: 101,
        title: "  Cloud IAM Policy Review  ",
        description: "  Audit least-privilege roles across staging accounts. ",
        category: "Access Control",
        status: "Active",
      },
      {
        id: 102,
        title: "TLS Certificate Rotation",
        description: "Renew edge certificates ahead of expiration.",
        category: "Infrastructure",
        status: "Completed",
      },
    ];

    const fetchMock = vi.fn().mockResolvedValue({
      ok: true,
      status: 200,
      statusText: "OK",
      json: vi.fn().mockResolvedValue(mockedApiResponse),
    });

    vi.stubGlobal("fetch", fetchMock);

    const records = await fetchRecords(apiUrl);

    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(apiUrl);
    expect(records).toEqual([
      {
        id: 101,
        title: "Cloud IAM Policy Review",
        description: "Audit least-privilege roles across staging accounts.",
        category: "Access Control",
        status: "Active",
      },
      {
        id: 102,
        title: "TLS Certificate Rotation",
        description: "Renew edge certificates ahead of expiration.",
        category: "Infrastructure",
        status: "Completed",
      },
    ]);
    expect(calculateRecordStats(records)).toEqual({
      total: 2,
      active: 1,
      inReview: 0,
      completed: 1,
    });
  });

  it("throws an error when the mocked external API returns an unsuccessful response", async () => {
    const apiUrl = "https://mock.branchflow.local/api/records";
    const fetchMock = vi.fn().mockResolvedValue({
      ok: false,
      status: 503,
      statusText: "Service Unavailable",
      json: vi.fn(),
    });

    vi.stubGlobal("fetch", fetchMock);

    await expect(fetchRecords(apiUrl)).rejects.toThrow(
      "Failed to fetch records: 503 Service Unavailable"
    );
    expect(fetchMock).toHaveBeenCalledTimes(1);
    expect(fetchMock).toHaveBeenCalledWith(apiUrl);
  });
});
