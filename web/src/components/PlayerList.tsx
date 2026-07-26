import React from "react";
import type { Player } from "../lib/types";

interface Props {
  players: Player[];
}

export function PlayerList({ players }: Props) {
  return (
    <div className="mt-8 w-full max-w-md">
      <h2 className="text-lg font-semibold text-blue-900 mb-4 text-center">
        Players
      </h2>
      <div className="bg-gray-50 rounded-lg p-4 max-h-48 overflow-y-auto">
        {players.length === 0 ? (
          <p className="text-gray-500 text-center text-sm">No players yet</p>
        ) : (
          <ul className="space-y-2">
            {players.map((player) => (
              <li
                key={player.browserId}
                className="text-sm text-gray-700 px-3 py-1 bg-white rounded border border-gray-200"
              >
                {player.displayName}
              </li>
            ))}
          </ul>
        )}
      </div>
    </div>
  );
}
