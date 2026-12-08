const API_BASE_URL = "https://branchflow-api-amdf.onrender.com";
const DEFAULT_RECORDS_API_URL = `${API_BASE_URL}/api/records`;
const DEMO_USER_HEADERS = {
  "X-User": "alice",
};

function buildHeaders(extraHeaders = {}) {
  return {
    ...DEMO_USER_HEADERS,
    ...extraHeaders,
  };
}

function normalizeRecord(record) {
  const normalized = {
    id: record.id,
    title: String(record.title ?? "").trim(),
    description: String(record.description ?? "").trim(),
    category: String(record.category ?? "Uncategorized").trim(),
    status: String(record.status ?? "Active").trim(),
  };

  if (record.created_at !== undefined) {
    normalized.created_at = record.created_at;
  }

  return normalized;
}

async function extractErrorMessage(response, fallbackPrefix) {
  const statusDetail = [response.status, response.statusText]
    .filter(Boolean)
    .join(" ");

  try {
    if (typeof response.json === "function") {
      const errorBody = await response.json();
      if (typeof errorBody?.detail === "string" && errorBody.detail.trim()) {
        return errorBody.detail.trim();
      }
      if (Array.isArray(errorBody?.detail) && errorBody.detail.length > 0) {
        const firstMsg = errorBody.detail[0]?.msg;
        if (firstMsg) {
          return firstMsg;
        }
      }
    }
  } catch {
    // Fall back to HTTP status text when response body is not JSON
  }

  return `${fallbackPrefix}: ${statusDetail || "Unknown error"}`;
}

async function fetchRecords(apiUrl = DEFAULT_RECORDS_API_URL) {
  const response = await fetch(apiUrl, {
    headers: buildHeaders({
      Accept: "application/json",
    }),
  });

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

  return data.map(normalizeRecord);
}

async function searchRecords(query, apiUrl = DEFAULT_RECORDS_API_URL) {
  const response = await fetch(
    `${apiUrl}/search?query=${encodeURIComponent(query)}`,
    {
      headers: buildHeaders({
        Accept: "application/json",
      }),
    }
  );

  if (!response.ok) {
    const message = await extractErrorMessage(response, "Failed to search records");
    throw new Error(message);
  }

  const data = await response.json();

  if (!Array.isArray(data)) {
    throw new Error("Invalid search response: expected an array");
  }

  return data.map(normalizeRecord);
}

async function fetchRecordById(recordId, apiUrl = DEFAULT_RECORDS_API_URL) {
  const response = await fetch(`${apiUrl}/${encodeURIComponent(recordId)}`, {
    headers: buildHeaders({
      Accept: "application/json",
    }),
  });

  if (!response.ok) {
    const message = await extractErrorMessage(response, "Failed to fetch record");
    throw new Error(message);
  }

  const data = await response.json();
  return normalizeRecord(data);
}

async function createRecord(payload, apiUrl = DEFAULT_RECORDS_API_URL) {
  const response = await fetch(apiUrl, {
    method: "POST",
    headers: buildHeaders({
      "Content-Type": "application/json",
      Accept: "application/json",
    }),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const message = await extractErrorMessage(response, "Failed to create record");
    throw new Error(message);
  }

  const data = await response.json();
  return normalizeRecord(data);
}

async function updateRecord(recordId, payload, apiUrl = DEFAULT_RECORDS_API_URL) {
  const response = await fetch(`${apiUrl}/${encodeURIComponent(recordId)}`, {
    method: "PUT",
    headers: buildHeaders({
      "Content-Type": "application/json",
      Accept: "application/json",
    }),
    body: JSON.stringify(payload),
  });

  if (!response.ok) {
    const message = await extractErrorMessage(response, "Failed to update record");
    throw new Error(message);
  }

  const data = await response.json();
  return normalizeRecord(data);
}

async function deleteRecord(recordId, apiUrl = DEFAULT_RECORDS_API_URL) {
  const response = await fetch(`${apiUrl}/${encodeURIComponent(recordId)}`, {
    method: "DELETE",
    headers: buildHeaders({
      Accept: "application/json",
    }),
  });

  if (!response.ok) {
    const message = await extractErrorMessage(response, "Failed to delete record");
    throw new Error(message);
  }

  return response.json();
}

if (typeof module !== "undefined" && module.exports) {
  module.exports = {
    API_BASE_URL,
    DEFAULT_RECORDS_API_URL,
    DEMO_USER_HEADERS,
    fetchRecords,
    searchRecords,
    fetchRecordById,
    createRecord,
    updateRecord,
    deleteRecord,
  };
}
