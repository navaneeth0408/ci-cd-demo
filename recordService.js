const DEFAULT_RECORDS_API_URL = "https://api.example.com/records";

async function fetchRecords(apiUrl = DEFAULT_RECORDS_API_URL) {
  const response = await fetch(apiUrl);

  if (!response.ok) {
    const statusDetail = [response.status, response.statusText]
      .filter(Boolean)
      .join(" ");
    throw new Error(`Failed to fetch records: ${statusDetail || "Unknown error"}`);
  }

  const data = await response.json();

  if (!Array.isArray(data)) {
    throw new Error("Invalid records response: expected an array");
  }

  return data.map((record) => ({
    id: record.id,
    title: String(record.title ?? "").trim(),
    description: String(record.description ?? "").trim(),
    category: String(record.category ?? "Uncategorized").trim(),
    status: String(record.status ?? "Active").trim(),
  }));
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = { fetchRecords, DEFAULT_RECORDS_API_URL };
}
