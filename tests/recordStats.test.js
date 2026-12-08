import { describe, it, expect } from "vitest";
import { calculateRecordStats } from "../app.js";

describe("calculateRecordStats", () => {
  it("calculates statistics for records with multiple statuses", () => {
    const sampleRecords = [
      { id: 1, title: "Audit", status: "Active" },
      { id: 2, title: "Firewall Review", status: "In Review" },
      { id: 3, title: "SOC 2", status: "Completed" },
      { id: 4, title: "Runbook Update", status: "Active" },
      { id: 5, title: "Backup Check", status: "Completed" },
      { id: 6, title: "Vendor Risk", status: "In Review" },
    ];

    expect(calculateRecordStats(sampleRecords)).toEqual({
      total: 6,
      active: 2,
      inReview: 2,
      completed: 2,
    });
  });

  it("returns all zeros for an empty input array", () => {
    expect(calculateRecordStats([])).toEqual({
      total: 0,
      active: 0,
      inReview: 0,
      completed: 0,
    });
  });

  it("returns all zeros for invalid null input", () => {
    expect(calculateRecordStats(null)).toEqual({
      total: 0,
      active: 0,
      inReview: 0,
      completed: 0,
    });
  });

  it("calculates statistics for a single record", () => {
    const singleRecord = [{ id: 1, title: "Single Task", status: "In Review" }];

    expect(calculateRecordStats(singleRecord)).toEqual({
      total: 1,
      active: 0,
      inReview: 1,
      completed: 0,
    });
  });
});
