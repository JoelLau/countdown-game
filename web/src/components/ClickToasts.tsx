import React, { useEffect, useState } from "react";

export interface Toast {
  id: string;
  displayName: string;
}

interface Props {
  clicks: Toast[];
}

export function ClickToasts({ clicks }: Props) {
  const [toasts, setToasts] = useState<Toast[]>([]);

  useEffect(() => {
    setToasts(clicks);
    if (clicks.length > 0) {
      const timer = setTimeout(() => {
        setToasts([]);
      }, 1000);
      return () => clearTimeout(timer);
    }
  }, [clicks]);

  return (
    <div
      id="click-toasts"
      className="pointer-events-none fixed inset-0 flex justify-center items-center overflow-hidden"
    >
      {toasts.map((toast, index) => (
        <span
          key={`${toast.id}-${index}`}
          className="absolute text-sm font-semibold tracking-wide text-gray-400 whitespace-nowrap animate-fly-up-fade"
          style={{
            animation: "fly-up-fade 1s ease-out forwards",
          }}
        >
          {toast.displayName}
        </span>
      ))}
    </div>
  );
}
