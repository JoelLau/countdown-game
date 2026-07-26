import React from "react";

interface Props {
  counter: number;
  totalWins: number;
}

export function CounterDisplay({ counter, totalWins }: Props) {
  const INITIAL_COUNTER = 10;
  const clicksUntilNewGame = counter;

  return (
    <div className="flex flex-col items-center gap-6">
      <p className="text-blue-900 text-3xl sm:text-5xl md:text-7xl lg:text-9xl font-bold tracking-wide">
        {counter}
      </p>
      <p className="text-gray-600 text-lg sm:text-xl">
        {totalWins} wins! ({clicksUntilNewGame} clicks until new game begins)
      </p>
    </div>
  );
}
