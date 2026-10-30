let csrf = "";

function csrfToken() {
  if (typeof document !== "undefined") {
    const token = document.cookie
      .split(";")
      .map((value) => value.trim())
      .find((value) => value.startsWith("rokirovka_csrf="));
    if (token) return token.slice("rokirovka_csrf=".length);
  }
  return csrf;
}

function errorText(value: unknown): string {
  if (typeof value === "string") return value;
  if (Array.isArray(value)) return value.map(errorText).join(" ");
  if (value && typeof value === "object")
    return Object.values(value).map(errorText).join(" ");
  return "So‘rovni bajarib bo‘lmadi.";
}

export async function api<T>(
  path: string,
  options: RequestInit = {},
): Promise<T> {
  let response: Response;
  try {
    response = await fetch(`/api${path}`, {
      ...options,
      credentials: "same-origin",
      headers: {
        "Content-Type": "application/json",
        "X-CSRFToken": csrfToken(),
        ...options.headers,
      },
    });
  } catch (error) {
    if (error instanceof Error && error.name === "AbortError") throw error;
    throw new Error(
      "Serverga ulanib bo‘lmadi. Ulanishni tekshirib, qayta urinib ko‘ring.",
    );
  }
  const data = await response.json().catch(() => ({
    detail:
      response.status === 403
        ? "Sessiyani tekshirib bo‘lmadi. Sahifani yangilab, qayta urinib ko‘ring."
        : "Server bilan aloqa uzildi. Qayta urinib ko‘ring.",
  }));
  if (!response.ok)
    throw new Error(
      response.status === 404
        ? "Ma’lumot topilmadi. Havolani tekshiring yoki boshqa sahifaga o‘ting."
        : response.status === 429
          ? "So‘rovlar juda ko‘paydi. Birozdan keyin qayta urinib ko‘ring."
          : errorText(data),
    );
  if (data && typeof data.csrf === "string") csrf = data.csrf;
  return data as T;
}

export const post = <T>(path: string, data: unknown = {}) =>
  api<T>(path, { method: "POST", body: JSON.stringify(data) });
