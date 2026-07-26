export interface ClickEvent {
  browserId: string;
  displayName: string;
  timestamp: string;
}

export interface Player {
  browserId: string;
  displayName: string;
}

export interface GameState {
  counter: number;
  newClicks: ClickEvent[];
  winner?: ClickEvent;
  totalWins: number;
  players: Player[];
}

export interface LeaderboardEntry {
  browserId: string;
  displayName: string;
  winCount: number;
}

export type GameEvent =
  | { type: "CLICK"; counter: number; newClicks: ClickEvent[] }
  | { type: "GAME_OVER"; winner: ClickEvent; newClicks: ClickEvent[] }
  | { type: "GAME_STARTED"; counter: number };
