// Every call to the Django backend goes through this one function, which handles the token and error messages.
export const API = import.meta.env.VITE_API_URL || "http://127.0.0.1:8000/api";

export async function api(path, { method = "GET", body, token } = {}) {
  const headers = { "Content-Type": "application/json" };
  if (token) headers.Authorization = `Token ${token}`;

  const res = await fetch(`${API}${path}`, {
    method,
    headers,
    body: body ? JSON.stringify(body) : undefined,
  });

  let data = null;
  try {
    data = await res.json();
  } catch {
    // empty response
  }

  if (!res.ok) {
    throw new Error(errorText(data) || "Something went wrong. Try again.");
  }
  return data;
}

// Turns Django's error formats into one readable sentence.
function errorText(data) {
  if (!data) return "";
  if (typeof data === "string") return data;
  if (data.detail) return data.detail;
  const first = Object.values(data)[0];
  return Array.isArray(first) ? first[0] : String(first);
}