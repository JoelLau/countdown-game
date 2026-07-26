import type { GameState } from "./types";

export function connectSSE(
  apiUrl: string,
  onMessage: (data: GameState) => void,
  onStatusChange?: (connected: boolean) => void
): () => void {
  function connect() {
    const eventSource = new EventSource(`${apiUrl}/api/v1/updates`);

    eventSource.onmessage = (event) => {
      try {
        const data = JSON.parse(event.data) as GameState;
        onMessage(data);
      } catch (error) {
        console.error("Failed to parse SSE message:", error);
      }
    };

    eventSource.onerror = () => {
      console.error("SSE connection error");
      eventSource.close();
      onStatusChange?.(false);
      setTimeout(connect, 3000);
    };

    onStatusChange?.(true);

    return () => {
      eventSource.close();
      onStatusChange?.(false);
    };
  }

  return connect();
}
