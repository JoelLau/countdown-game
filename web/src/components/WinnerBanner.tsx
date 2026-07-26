import React from "react";
import type { ClickEvent } from "../lib/types";

interface Props {
  winner: ClickEvent;
}

export function WinnerBanner({ winner }: Props) {
  return (
    <div className="text-center">
      <p className="text-blue-900 text-3xl sm:text-5xl md:text-7xl lg:text-9xl font-bold tracking-wide">
        🎉 {winner.displayName} wins! 🎉
      </p>
    </div>
  );
}
