import express, { type Express, type Request, type Response } from "express";
import morgan from "morgan";
import cors from "cors";
import { EventEmitter } from "events";
import fs from "fs";
import path from "path";

const app: Express = express();
const port = 3000;

const INITIAL_COUNTER = 10;
const LEADERBOARD_FILE = path.join(process.cwd(), "leaderboard.json");

let counter = INITIAL_COUNTER;
let clicks: ClickEvent[] = [];
let pendingClicks: ClickEvent[] = [];
let winner: ClickEvent | null = null;
let totalWins = 0;
let leaderboardData: Map<string, LeaderboardEntry> = new Map();

interface ClickEvent {
  browserId: string;
  displayName: string;
  timestamp: string;
}

interface LeaderboardEntry {
  browserId: string;
  displayName: string;
  winCount: number;
}

interface Player {
  browserId: string;
  displayName: string;
}

type GameEvent =
  | { type: "CLICK"; counter: number; newClicks: ClickEvent[] }
  | { type: "GAME_OVER"; winner: ClickEvent; newClicks: ClickEvent[] }
  | { type: "GAME_STARTED"; counter: number };

const bus = new EventEmitter();

function loadLeaderboard() {
  try {
    if (fs.existsSync(LEADERBOARD_FILE)) {
      const data = JSON.parse(fs.readFileSync(LEADERBOARD_FILE, "utf-8"));
      leaderboardData = new Map(data);
    }
  } catch (error) {
    console.error("Failed to load leaderboard:", error);
    leaderboardData = new Map();
  }
}

function saveLeaderboard() {
  try {
    const data = Array.from(leaderboardData.entries());
    fs.writeFileSync(LEADERBOARD_FILE, JSON.stringify(data, null, 2));
  } catch (error) {
    console.error("Failed to save leaderboard:", error);
  }
}

function getPlayers(): Player[] {
  const seen = new Set<string>();
  const players: Player[] = [];
  for (const click of clicks) {
    if (!seen.has(click.browserId)) {
      seen.add(click.browserId);
      players.push({
        browserId: click.browserId,
        displayName: click.displayName,
      });
    }
  }
  return players;
}

loadLeaderboard();

function emitGameEvent(event: GameEvent) {
  bus.emit("game:event", event);
}

function onGameEvent(listener: (event: GameEvent) => void): () => void {
  bus.on("game:event", listener);
  return () => bus.off("game:event", listener);
}

function resetGame() {
  counter = INITIAL_COUNTER;
  clicks = [];
  pendingClicks = [];
  winner = null;
  emitGameEvent({ type: "GAME_STARTED", counter });
  console.log("Game reset at", new Date().toISOString());
  totalWins = 0;
}

function scheduleNextReset() {
  const now = new Date();
  const tomorrow = new Date(
    now.getFullYear(),
    now.getMonth(),
    now.getDate() + 1,
    0,
    0,
    0,
    0,
  );
  const msUntilMidnight = tomorrow.getTime() - now.getTime();
  console.log(
    `Next reset scheduled in ${Math.round(msUntilMidnight / 1000)}s at ${tomorrow.toISOString()}`,
  );
  setTimeout(() => {
    resetGame();
    scheduleNextReset();
  }, msUntilMidnight);
}

scheduleNextReset();

app.use(cors());
app.use(morgan("combined"));
app.use(express.json());

app.get("/livez", (req: Request, res: Response) => {
  res.send({ status: "healthy" });
});

app.get("/readyz", (req: Request, res: Response) => {
  res.send({ status: "healthy" });
});

app.get("/api/v1/state", (req: Request, res: Response) => {
  res.send({
    counter,
    newClicks: clicks,
    winner,
    totalWins,
    players: getPlayers(),
  });
});

app.post("/api/v1/clicks", (req: Request, res: Response) => {
  const browserId = req.body["browserId"];
  if (!browserId) {
    res.status(400);
    res.send({ data: "", error: `invalid browser id: ''` });
    return;
  }

  const displayName = req.body["displayName"];
  if (!displayName) {
    res.status(400);
    res.send({ data: "", error: `invalid display name: ''` });
    return;
  }

  const timestamp = new Date().toISOString();
  const clickEvent = { browserId, displayName, timestamp };

  if (counter > 0) {
    counter--;
    clicks.push(clickEvent);
    pendingClicks.push(clickEvent);

    if (counter === 0) {
      winner = clickEvent;
      totalWins++;

      // Update leaderboard
      const entry = leaderboardData.get(browserId) || {
        browserId,
        displayName,
        winCount: 0,
      };
      entry.displayName = displayName;
      entry.winCount++;
      leaderboardData.set(browserId, entry);
      saveLeaderboard();

      emitGameEvent({ type: "GAME_OVER", winner, newClicks: pendingClicks });
      pendingClicks = [];
      res.send({ status: "won", winner });
      return;
    }

    emitGameEvent({ type: "CLICK", counter, newClicks: pendingClicks });
    pendingClicks = [];
    res.send({ status: "ok", counter });
  } else {
    clicks.push(clickEvent);
    pendingClicks.push(clickEvent);
    emitGameEvent({ type: "CLICK", counter, newClicks: pendingClicks });
    pendingClicks = [];
    res.send({ status: "ok", counter, winner });
  }
});

app.get("/api/v1/leaderboard", (req: Request, res: Response) => {
  const sorted = Array.from(leaderboardData.values()).sort(
    (a, b) => b.winCount - a.winCount,
  );
  res.send(sorted);
});

app.get("/api/v1/updates", (req: Request, res: Response) => {
  res.setHeader("Cache-Control", "no-cache");
  res.setHeader("Content-Type", "text/event-stream");
  res.setHeader("Access-Control-Allow-Origin", "*");
  res.setHeader("Connection", "keep-alive");
  res.flushHeaders();

  res.write(
    `data: ${JSON.stringify({ counter, newClicks: clicks, totalWins, players: getPlayers(), winner })}\n\n`,
  );

  const listener = (event: GameEvent) => {
    switch (event.type) {
      case "CLICK":
        res.write(
          `data: ${JSON.stringify({ counter: event.counter, newClicks: event.newClicks, totalWins, players: getPlayers(), winner })}\n\n`,
        );
        break;
      case "GAME_STARTED":
        res.write(
          `data: ${JSON.stringify({ counter: event.counter, newClicks: [], totalWins: 0, players: [], winner: null })}\n\n`,
        );
        break;
      case "GAME_OVER":
        res.write(
          `data: ${JSON.stringify({ counter: 0, newClicks: event.newClicks, totalWins, players: getPlayers(), winner: event.winner })}\n\n`,
        );
        break;
    }
  };

  const unsubscribe = onGameEvent(listener);

  res.on("close", () => {
    console.log("client dropped the connection");
    unsubscribe();
    res.end();
  });
});

app.listen(port, () => {
  console.log(`'countdown' listening on port ${port}`);
});

export { resetGame };
export default app;
