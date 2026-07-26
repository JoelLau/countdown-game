import React, { useEffect, useState } from "react";
import { fetchLeaderboard } from "../lib/api-client";
import type { LeaderboardEntry } from "../lib/types";

export function Leaderboard() {
  const [leaderboard, setLeaderboard] = useState<LeaderboardEntry[]>([]);
  const [loading, setLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  useEffect(() => {
    const loadLeaderboard = async () => {
      try {
        setLoading(true);
        const data = await fetchLeaderboard();
        setLeaderboard(data);
        setError(null);
      } catch (err) {
        console.error("Failed to load leaderboard:", err);
        setError("Failed to load leaderboard");
      } finally {
        setLoading(false);
      }
    };

    loadLeaderboard();
  }, []);

  if (loading) {
    return (
      <div className="mt-8 w-full max-w-md">
        <p className="text-center text-gray-500">Loading leaderboard...</p>
      </div>
    );
  }

  if (error) {
    return (
      <div className="mt-8 w-full max-w-md">
        <p className="text-center text-red-500 text-sm">{error}</p>
      </div>
    );
  }

  return (
    <div className="mt-8 w-full max-w-md">
      <h2 className="text-lg font-semibold text-blue-900 mb-4 text-center">
        Leaderboard
      </h2>
      <div className="bg-gray-50 rounded-lg p-4 max-h-48 overflow-y-auto">
        {leaderboard.length === 0 ? (
          <p className="text-gray-500 text-center text-sm">No wins yet</p>
        ) : (
          <ol className="space-y-2">
            {leaderboard.map((entry, index) => (
              <li
                key={entry.browserId}
                className="text-sm text-gray-700 px-3 py-2 bg-white rounded border border-gray-200 flex justify-between items-center"
              >
                <span className="font-semibold text-gray-500 mr-2">
                  #{index + 1}
                </span>
                <span className="flex-1">{entry.displayName}</span>
                <span className="font-bold text-blue-900 ml-2">
                  {entry.winCount}
                </span>
              </li>
            ))}
          </ol>
        )}
      </div>
    </div>
  );
}
