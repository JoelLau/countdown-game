import React, { useState } from "react";

interface Props {
  onNameSubmit: (name: string) => void;
}

export function NameForm({ onNameSubmit }: Props) {
  const [name, setName] = useState("");

  const handleKeyDown = (e: React.KeyboardEvent<HTMLInputElement>) => {
    if (e.key === "Enter") {
      const trimmed = name.trim();
      if (trimmed) {
        onNameSubmit(trimmed);
      }
    }
  };

  return (
    <div id="name-form" className="flex justify-center items-center">
      <input
        id="name-input"
        type="text"
        placeholder="Display Name"
        value={name}
        onChange={(e) => setName(e.target.value)}
        onKeyDown={handleKeyDown}
        className="text-center text-blue-900 text-3xl sm:text-5xl md:text-7xl lg:text-9xl font-bold tracking-wide border-0 border-b-2 border-blue-900 focus:outline-none focus:ring-0 bg-transparent"
        autoComplete="off"
        autoFocus
      />
    </div>
  );
}
