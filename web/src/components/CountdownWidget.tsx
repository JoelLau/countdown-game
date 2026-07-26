import React, { useEffect, useReducer, useState } from "react";
import { getBrowserId, getDisplayName, setDisplayName } from "../lib/storage";
import { fetchGameState, submitClick, getApiUrl } from "../lib/api-client";
import { connectSSE } from "../lib/sse-client";
import type { GameState, GameEvent } from "../lib/types";
import { NameForm } from "./NameForm";
import { CounterDisplay } from "./CounterDisplay";
import { WinnerBanner } from "./WinnerBanner";
import { PlayerList } from "./PlayerList";
import { Leaderboard } from "./Leaderboard";
import { ClickToasts, type Toast } from "./ClickToasts";

type GameAction =
  | { type: "SET_STATE"; payload: GameState }
  | { type: "SET_COUNTER"; payload: number }
  | { type: "SET_WINNER"; payload: GameState["winner"] }
  | { type: "SET_PLAYERS"; payload: GameState["players"] }
  | { type: "SET_TOTAL_WINS"; payload: number }
  | { type: "RESET_GAME" };

const initialState: GameState = {
  counter: 10,
  newClicks: [],
  winner: undefined,
  totalWins: 0,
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
    case "SET_TOTAL_WINS":
      return { ...state, totalWins: action.payload };
    case "RESET_GAME":
      return { ...initialState, totalWins: state.totalWins };
    default:
      return state;
  }
}

export function CountdownWidget() {
  const [gameState, dispatch] = useReducer(gameReducer, initialState);
  const [displayName, setDisplayNameState] = useState<string | null>(null);
  const [isNameSet, setIsNameSet] = useState(false);
  const [clickInFlight, setClickInFlight] = useState(false);
  const [recentToasts, setRecentToasts] = useState<Toast[]>([]);
  const browserId = getBrowserId();
  const apiUrl = getApiUrl();

  useEffect(() => {
    const stored = getDisplayName();
    if (stored) {
      setDisplayNameState(stored);
      setIsNameSet(true);
      initializeGame(stored);
    }
  }, []);

  const initializeGame = async (name: string) => {
    try {
      const state = await fetchGameState();
      dispatch({ type: "SET_STATE", payload: state });
      connectSSE(apiUrl, handleSSEMessage);
    } catch (error) {
      console.error("Failed to load game state:", error);
    }
  };

  const handleSSEMessage = (data: GameState) => {
    dispatch({ type: "SET_STATE", payload: data });
    if (data.newClicks && data.newClicks.length > 0) {
      const toasts = data.newClicks.map((click) => ({
        id: `${click.browserId}-${click.timestamp}`,
        displayName: click.displayName,
      }));
      setRecentToasts(toasts);
    }
  };

  const handleNameSubmit = (name: string) => {
    setDisplayName(name);
    setDisplayNameState(name);
    setIsNameSet(true);
    initializeGame(name);
  };

  const handleClick = async () => {
    if (!isNameSet || clickInFlight || gameState.winner) return;

    try {
      setClickInFlight(true);
      const response = await submitClick(browserId, displayName!);

      if (response.status === "won" && response.winner) {
        dispatch({
          type: "SET_WINNER",
          payload: response.winner,
        });
        dispatch({
          type: "SET_COUNTER",
          payload: 0,
        });
        dispatch({
          type: "SET_TOTAL_WINS",
          payload: gameState.totalWins + 1,
        });
      }
    } catch (error) {
      console.error("Failed to submit click:", error);
    } finally {
      setClickInFlight(false);
    }
  };

  if (!isNameSet) {
    return <NameForm onNameSubmit={handleNameSubmit} />;
  }

  return (
    <div
      className="flex flex-col justify-center items-center gap-12 select-none w-full"
      onClick={handleClick}
      style={{ cursor: "pointer" }}
    >
      <ClickToasts clicks={recentToasts} />

      {gameState.winner ? (
        <WinnerBanner winner={gameState.winner} />
      ) : (
        <CounterDisplay counter={gameState.counter} totalWins={gameState.totalWins} />
      )}

      <PlayerList players={gameState.players} />
      <Leaderboard />
    </div>
  );
}
