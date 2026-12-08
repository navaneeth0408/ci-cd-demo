import { describe, it, expect, vi, afterEach } from "vitest";
import {
  fetchRecords,
  searchRecords,
  fetchRecordById,
  createRecord,
  updateRecord,
  deleteRecord,
} from "../recordService.js";
import { calculateRecordStats } from "../app.js";

describe("recordService integration", () => {
  afterEach(() => {
    vi.unstubAllGlobals();
    vi.restoreAllMocks();
  });

  it("fetches, processes, and returns records with X-User header from a mocked API", async () => {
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
    expect(fetchMock).toHaveBeenCalledWith(apiUrl, {
      headers: {
        "X-User": "alice",
        Accept: "application/json",
      },
    });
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
    expect(fetchMock).toHaveBeenCalledWith(apiUrl, {
      headers: {
        "X-User": "alice",
        Accept: "application/json",
      },
    });
  });

  it("sends X-User header for search, get-by-id, create, update, and delete requests", async () => {
    const apiUrl = "http://127.0.0.1:8000/api/records";
    const sampleRecord = {
      id: 7,
      title: "Firewall Audit",
      description: "Check egress rules",
      category: "Infrastructure",
      status: "Active",
      created_at: "2026-12-08T12:00:00Z",
    };

    const fetchMock = vi
      .fn()
      // 1. searchRecords
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: vi.fn().mockResolvedValue([sampleRecord]),
      })
      // 2. fetchRecordById
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: vi.fn().mockResolvedValue(sampleRecord),
      })
      // 3. createRecord
      .mockResolvedValueOnce({
        ok: true,
        status: 201,
        json: vi.fn().mockResolvedValue(sampleRecord),
      })
      // 4. updateRecord
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: vi.fn().mockResolvedValue({ ...sampleRecord, status: "Completed" }),
      })
      // 5. deleteRecord
      .mockResolvedValueOnce({
        ok: true,
        status: 200,
        json: vi.fn().mockResolvedValue({ message: "Record deleted successfully", id: 7 }),
      });

    vi.stubGlobal("fetch", fetchMock);

    const searchResult = await searchRecords("Firewall", apiUrl);
    expect(searchResult).toEqual([sampleRecord]);
    expect(fetchMock).toHaveBeenNthCalledWith(1, `${apiUrl}/search?query=Firewall`, {
      headers: {
        "X-User": "alice",
        Accept: "application/json",
      },
    });

    const singleRecord = await fetchRecordById(7, apiUrl);
    expect(singleRecord).toEqual(sampleRecord);
    expect(fetchMock).toHaveBeenNthCalledWith(2, `${apiUrl}/7`, {
      headers: {
        "X-User": "alice",
        Accept: "application/json",
      },
    });

    const payload = {
      title: "Firewall Audit",
      description: "Check egress rules",
      category: "Infrastructure",
      status: "Active",
    };
    const created = await createRecord(payload, apiUrl);
    expect(created).toEqual(sampleRecord);
    expect(fetchMock).toHaveBeenNthCalledWith(3, apiUrl, {
      method: "POST",
      headers: {
        "X-User": "alice",
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(payload),
    });

    const updatedPayload = { ...payload, status: "Completed" };
    const updated = await updateRecord(7, updatedPayload, apiUrl);
    expect(updated.status).toBe("Completed");
    expect(fetchMock).toHaveBeenNthCalledWith(4, `${apiUrl}/7`, {
      method: "PUT",
      headers: {
        "X-User": "alice",
        "Content-Type": "application/json",
        Accept: "application/json",
      },
      body: JSON.stringify(updatedPayload),
    });

    const deleted = await deleteRecord(7, apiUrl);
    expect(deleted).toEqual({ message: "Record deleted successfully", id: 7 });
    expect(fetchMock).toHaveBeenNthCalledWith(5, `${apiUrl}/7`, {
      method: "DELETE",
      headers: {
        "X-User": "alice",
        Accept: "application/json",
      },
    });
  });
});
