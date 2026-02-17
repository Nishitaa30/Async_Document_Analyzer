const API_BASE = "/api/v1";

async function request<T>(
  endpoint: string,
  options: RequestInit = {}
): Promise<T> {
  const token =
    typeof window !== "undefined" ? localStorage.getItem("token") : null;

  const headers: Record<string, string> = {
    ...(options.headers as Record<string, string>),
  };

  if (token) {
    headers["Authorization"] = `Bearer ${token}`;
  }

  // Only set JSON content-type if no content-type already set and body is not FormData
  if (!(options.body instanceof FormData) && !headers["Content-Type"]) {
    headers["Content-Type"] = "application/json";
  }

  const res = await fetch(`${API_BASE}${endpoint}`, {
    ...options,
    headers,
  });

  if (res.status === 401) {
    // Don't redirect if we're on the login page
    if (typeof window !== "undefined" && !window.location.pathname.includes("/login")) {
      localStorage.removeItem("token");
      window.location.href = "/login";
    }
    throw new Error("Invalid email or password");
  }

  if (!res.ok) {
    const error = await res.json().catch(() => ({ detail: "Request failed" }));
    // Handle FastAPI validation errors (detail can be array of objects)
    if (Array.isArray(error.detail)) {
      const msg = error.detail.map((e: { msg?: string }) => e.msg || "Validation error").join(", ");
      throw new Error(msg);
    }
    throw new Error(error.detail || "Request failed");
  }

  return res.json();
}

export const api = {
  register: (email: string, password: string, name?: string) =>
    request("/auth/register", {
      method: "POST",
      body: JSON.stringify({ email, password, name }),
    }),

  login: (email: string, password: string) => {
    const formData = new URLSearchParams();
    formData.append("username", email);
    formData.append("password", password);
    return request<{ access_token: string }>("/auth/login", {
      method: "POST",
      body: formData.toString(),
      headers: { "Content-Type": "application/x-www-form-urlencoded" },
    });
  },

  logout: () => request("/auth/logout", { method: "POST" }),

  uploadDocument: (file: File) => {
    const formData = new FormData();
    formData.append("file", file);
    return request("/documents", { method: "POST", body: formData });
  },

  listDocuments: () =>
    request<
      Array<{
        id: string;
        original_filename: string;
        file_size_bytes: number;
        status: string;
        uploaded_at: string;
      }>
    >("/documents"),

  getDocument: (id: string) =>
    request<{
      id: string;
      original_filename: string;
      file_size_bytes: number;
      status: string;
      uploaded_at: string;
      analysis_result: {
        id: string;
        word_count: number | null;
        char_count: number | null;
        top_words: Record<string, number> | null;
        extracted_text: string | null;
        processed_at: string | null;
      } | null;
    }>(`/documents/${id}`),

  processDocument: (id: string) =>
    request<{ message: string }>(`/documents/${id}/process`, {
      method: "POST",
    }),
};
