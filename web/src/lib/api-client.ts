import type { GameState, LeaderboardEntry } from "./types";

const API_URL = import.meta.env.PUBLIC_API_URL || "http://localhost:3000";

export async function fetchGameState(): Promise<GameState> {
  const response = await fetch(`${API_URL}/api/v1/state`);
  if (!response.ok) throw new Error("Failed to fetch game state");
  return response.json();
}

export interface ClickResponse {
  status: "ok" | "won";
  counter?: number;
  winner?: {
    browserId: string;
    displayName: string;
    timestamp: string;
  };
}

export async function submitClick(
  browserId: string,
  displayName: string
): Promise<ClickResponse> {
  const response = await fetch(`${API_URL}/api/v1/clicks`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ browserId, displayName }),
  });
  if (!response.ok) throw new Error("Failed to submit click");
  return response.json();
}

export async function fetchLeaderboard(): Promise<LeaderboardEntry[]> {
  const response = await fetch(`${API_URL}/api/v1/leaderboard`);
  if (!response.ok) throw new Error("Failed to fetch leaderboard");
  return response.json();
}

export function getApiUrl(): string {
  return API_URL;
}
