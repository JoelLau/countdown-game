export function getBrowserId(): string {
  if (typeof window === "undefined") return "";
  let id = localStorage.getItem("browserId");
  if (!id) {
    id = crypto.randomUUID?.() || "browser-" + Math.random().toString(36).slice(2);
    localStorage.setItem("browserId", id);
  }
  return id;
}

export function getDisplayName(): string | null {
  if (typeof window === "undefined") return null;
  return localStorage.getItem("displayName");
}

export function setDisplayName(name: string): void {
  if (typeof window === "undefined") return;
  localStorage.setItem("displayName", name);
}
