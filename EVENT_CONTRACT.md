# Frontend ↔ Backend Event Contract

This document describes the communication protocol between the countdown game frontend and backend.

## Overview

The countdown game is a multiplayer real-time competition where clients race to click and reach zero. The backend maintains game state and broadcasts events to all connected clients via Server-Sent Events (SSE). Clients communicate back via REST endpoints.

## Event Types

All events follow a discriminated union pattern with a `type` field:

```typescript
type GameEvent =
  | { type: "CLICK"; counter: number; newClicks: ClickEvent[] }
  | { type: "GAME_OVER"; winner: ClickEvent; newClicks: ClickEvent[] }
  | { type: "GAME_STARTED"; counter: number };
```

### GameState

The frontend's local representation of game state:

```typescript
interface GameState {
  counter: number;
  newClicks: ClickEvent[];
  winner?: ClickEvent;
}

interface ClickEvent {
  browserId: string;
  displayName: string;
  timestamp: string; // ISO 8601 format
}
```

## Server-Sent Events (SSE)

### Endpoint: `GET /api/v1/updates`

**Purpose:** Establishes a persistent connection for real-time game events.

**Transport:** Standard SSE format — each event is a JSON object prefixed with `data: ` and terminated with `\n\n`.

**Headers Set by Server:**
- `Cache-Control: no-cache`
- `Content-Type: text/event-stream`
- `Connection: keep-alive`

**Lifecycle:**
1. Connection established
2. Server sends initial state: `{ counter, newClicks: [] }`
3. Server streams events as they occur
4. Connection closes (client or server-initiated)
5. **Frontend automatically reconnects after 3 second delay**

### Event: CLICK

**Emitted when:** A player clicks and counter > 0.

**Payload:**
```json
{
  "type": "CLICK",
  "counter": 9,
  "newClicks": [
    {
      "browserId": "550e8400-e29b-41d4-a716-446655440000",
      "displayName": "Alice",
      "timestamp": "2026-07-26T14:30:45.123Z"
    }
  ]
}
```

**Frontend Actions:**
- Update counter display to new value
- Spawn click toasts for each name in `newClicks`
- Re-render game UI

### Event: GAME_OVER

**Emitted when:** Counter reaches 0 (a player just won).

**Payload:**
```json
{
  "type": "GAME_OVER",
  "winner": {
    "browserId": "550e8400-e29b-41d4-a716-446655440001",
    "displayName": "Bob",
    "timestamp": "2026-07-26T14:30:50.456Z"
  },
  "newClicks": [
    {
      "browserId": "550e8400-e29b-41d4-a716-446655440001",
      "displayName": "Bob",
      "timestamp": "2026-07-26T14:30:50.456Z"
    }
  ]
}
```

**Frontend Actions:**
- Set `winner` in game state
- Set counter to 0
- Display winner message (e.g., "🎉 Bob wins! 🎉")
- Lock the game (ignore further clicks)
- Show click toasts for `newClicks`

### Event: GAME_STARTED

**Emitted when:** Game resets at midnight UTC (scheduled daily).

**Payload:**
```json
{
  "type": "GAME_STARTED",
  "counter": 10
}
```

**Frontend Actions:**
- Reset counter display
- Clear winner
- Clear all stored clicks
- Re-enable clicking

## REST Endpoints

### POST `/api/v1/clicks`

**Purpose:** Submit a click/attempt to the server.

**Request Headers:**
```
Content-Type: application/json
```

**Request Body:**
```json
{
  "browserId": "550e8400-e29b-41d4-a716-446655440000",
  "displayName": "Alice"
}
```

**Response on Click (counter > 0):**
```json
{
  "status": "ok",
  "counter": 9
}
```

**Response on Win (counter reaches 0):**
```json
{
  "status": "won",
  "winner": {
    "browserId": "550e8400-e29b-41d4-a716-446655440000",
    "displayName": "Alice",
    "timestamp": "2026-07-26T14:30:45.123Z"
  }
}
```

**Response on Click After Game Over (counter already 0):**
```json
{
  "status": "ok",
  "counter": 0,
  "winner": { ... }
}
```

**Error Responses:**

Missing `browserId`:
```json
{
  "data": "",
  "error": "invalid browser id: ''"
}
```
Status: 400

Missing `displayName`:
```json
{
  "data": "",
  "error": "invalid display name: ''"
}
```
Status: 400

### GET `/api/v1/state`

**Purpose:** Fetch the current game state (called on page load).

**Response:**
```json
{
  "counter": 9,
  "newClicks": [],
  "winner": null
}
```

Or if game is won:
```json
{
  "counter": 0,
  "newClicks": [],
  "winner": {
    "browserId": "550e8400-e29b-41d4-a716-446655440000",
    "displayName": "Alice",
    "timestamp": "2026-07-26T14:30:45.123Z"
  }
}
```

## Frontend Behavior

### Initialization

1. Generate or retrieve `browserId` from localStorage
2. Retrieve `displayName` from localStorage, or show name form if not set
3. Call `GET /api/v1/state` to load current game state
4. Establish SSE connection to `GET /api/v1/updates`
5. Set up click listener on document

### Click Flow

1. User clicks anywhere on the page
2. Frontend sends `POST /api/v1/clicks` with `browserId` and `displayName`
3. Frontend waits for response to distinguish between normal click and win
4. Backend broadcasts click event via SSE to all clients
5. Frontend receives event via SSE and updates UI

### SSE Connection Handling

- **On message:** Parse incoming data as `GameState`, update local state, re-render UI
- **On error:** Log error, close connection, schedule reconnect after 3 seconds
- **On connection close:** Trigger reconnect after 3 seconds

### UI Rendering

**While game is active:**
```
    [Counter as large number]
```

**When game is won:**
```
    🎉 [Winner Name] wins! 🎉
```

**Click Toasts:**
- Brief animations showing player names who just clicked
- Appear near center of screen
- Fade out after ~1 second
- Display name from `ClickEvent.displayName`

## Data Persistence

### Browser Storage (localStorage)

| Key | Value | Purpose |
|-----|-------|---------|
| `browserId` | UUID string | Uniquely identify browser across sessions |
| `displayName` | User's chosen name | Avoid re-entering name on return visits |

## Timing & Synchronization

### Counter Updates

- **Decrement timing:** Counter decrements on server immediately when `/api/v1/clicks` is received
- **SSE broadcast:** Event is broadcast to all connected clients
- **Client render:** Frontend updates display on SSE message receipt

### Game Reset

- **Schedule:** Every day at midnight UTC
- **Trigger:** `scheduleNextReset()` calculates time until next midnight and schedules reset
- **After reset:** Server emits `GAME_STARTED` event via SSE
- **Cascade:** Next reset is scheduled immediately after reset completes

## Error Handling

### Network Errors

- **SSE connection fails:** Automatic reconnect after 3 seconds
- **Click submission fails:** Error logged to console; UI is not updated (no optimistic update)
- **Initial state fetch fails:** Logged to console; game can still start if SSE connection succeeds

### Validation

**Server-side validation:**
- `browserId` must be present and non-empty
- `displayName` must be present and non-empty

**Frontend validation:**
- None currently — frontend always sends valid data if name is set

## Version

This contract is part of the countdown game MVP and is subject to change. Current API version: `v1`

All endpoints follow the pattern `/api/v1/{resource}`.
