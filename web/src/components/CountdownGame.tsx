import React, { useEffect, useReducer, useState } from "react";
import { getBrowserId, getDisplayName, setDisplayName } from "../lib/storage";
import { fetchGameState, submitClick, getApiUrl } from "../lib/api-client";
import { connectSSE } from "../lib/sse-client";
import type { GameState } from "../lib/types";
import type { GameEvent } from "../lib/types";
import { NameForm } from "./NameForm";
import { WinnerBanner } from "./WinnerBanner";
import { PlayerList } from "./PlayerList";
import { ClickToasts, type Toast } from "./ClickToasts";

type GameAction =
  | { type: "SET_STATE"; payload: GameState }
  | { type: "SET_COUNTER"; payload: number }
  | { type: "SET_WINNER"; payload: GameState["winner"] }
  | { type: "SET_PLAYERS"; payload: GameState["players"] }
  | { type: "RESET_GAME" };

const initialState: GameState = {
  counter: 10,
  newClicks: [],
  winner: undefined,
  players: [],
};

function gameReducer(state: GameState, action: GameAction): GameState {
  switch (action.type) {
    case "SET_STATE":
      return action.payload;
    case "SET_COUNTER":
      return { ...state, counter: action.payload };
    case "SET_WINNER":
      return { ...state, winner: action.payload };
    case "SET_PLAYERS":
      return { ...state, players: action.payload };
    case "RESET_GAME":
      return initialState;
    default:
      return state;
  }
}

export function CountdownGame() {
  const [gameState, dispatch] = useReducer(gameReducer, initialState);
  const [displayName, setDisplayNameState] = useState<string | null>(null);
  const [isNameSet, setIsNameSet] = useState(false);
  const [clickInFlight, setClickInFlight] = useState(false);
  const [recentToasts, setRecentToasts] = useState<Toast[]>([]);
  const [browserId, setBrowserId] = useState<string>("");
  const apiUrl = getApiUrl();

  useEffect(() => {
    setBrowserId(getBrowserId());
    const stored = getDisplayName();
    if (stored) {
      setDisplayNameState(stored);
      setIsNameSet(true);
    }

    fetchGameState()
      .then((state) => dispatch({ type: "SET_STATE", payload: state }))
      .catch((error) => console.error("Failed to load game state:", error));

    const disconnect = connectSSE(apiUrl, handleSSEMessage);
    return () => disconnect();
  }, []);

  const handleSSEMessage = (data: GameEvent) => {
    switch (data.type) {
      case "CLICK":
        dispatch({ type: "SET_COUNTER", payload: data.counter });
        if (data.newClicks.length > 0) {
          const toasts = data.newClicks.map((click) => ({
            id: `${click.browserId}-${click.timestamp}`,
            displayName: click.displayName,
          }));
          setRecentToasts(toasts);
        }
        break;

      case "GAME_OVER":
        dispatch({ type: "SET_WINNER", payload: data.winner });
        dispatch({ type: "SET_COUNTER", payload: data.counter });
        dispatch({ type: "SET_PLAYERS", payload: data.players });
        if (data.newClicks.length > 0) {
          const toasts = data.newClicks.map((click) => ({
            id: `${click.browserId}-${click.timestamp}`,
            displayName: click.displayName,
          }));
          setRecentToasts(toasts);
        }
        break;

      case "GAME_STARTED":
        dispatch({ type: "RESET_GAME" });
        dispatch({ type: "SET_COUNTER", payload: data.counter });
        setRecentToasts([]);
        break;
    }
  };

  const handleNameSubmit = (name: string) => {
    setDisplayName(name);
    setDisplayNameState(name);
    setIsNameSet(true);
  };

  const handleClick = async () => {
    if (!isNameSet || clickInFlight) return;

    try {
      setClickInFlight(true);
      const response = await submitClick(browserId, displayName!);

      if (response.status === "won" && response.winner) {
        dispatch({
          type: "SET_WINNER",
          payload: response.winner,
        });
      }
    } catch (error) {
      console.error("Failed to submit click:", error);
    } finally {
      setClickInFlight(false);
    }
  };

  const page: "name" | "playing" | "winner" = !isNameSet
    ? "name"
    : gameState.winner
    ? "winner"
    : "playing";

  return (
    <>
      <ClickToasts clicks={recentToasts} />

      {page === "name" && <NameForm onNameSubmit={handleNameSubmit} />}

      {page === "playing" && (
        <div
          className="flex flex-col justify-center items-center gap-12 select-none w-full"
          onClick={handleClick}
          style={{ cursor: "pointer" }}
        >
          <p className="text-blue-900 text-3xl sm:text-5xl md:text-7xl lg:text-9xl font-bold tracking-wide">
            {gameState.counter}
          </p>
        </div>
      )}

      {page === "winner" && (
        <div
          className="flex flex-col justify-center items-center gap-12 select-none w-full"
          onClick={handleClick}
          style={{ cursor: "pointer" }}
        >
          <WinnerBanner winner={gameState.winner!} />
          {gameState.counter > 0 && (
            <p className="text-gray-600 text-lg sm:text-xl">
              {gameState.counter} clicks until new game begins
            </p>
          )}
          <PlayerList players={gameState.players} />
        </div>
      )}
    </>
  );
}
