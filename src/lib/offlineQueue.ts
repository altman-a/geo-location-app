// Client-only. Field crews scan in dead zones a lot, so a failed submit
// shouldn't mean a lost scan: queue it locally and flush automatically once
// the browser is back online (or the next time any scan page loads).
const QUEUE_KEY = "arrco_pending_scans";

export type QueuedScan = {
  id: string;
  assetId: string;
  payload: Record<string, unknown>;
  queuedAt: string;
};

function readQueue(): QueuedScan[] {
  try {
    const raw = localStorage.getItem(QUEUE_KEY);
    return raw ? (JSON.parse(raw) as QueuedScan[]) : [];
  } catch {
    return [];
  }
}

function writeQueue(queue: QueuedScan[]): void {
  try {
    localStorage.setItem(QUEUE_KEY, JSON.stringify(queue));
  } catch {
    // localStorage unavailable/full - the scan is lost, but there's nothing
    // more we can do client-side about it.
  }
}

export function enqueueScan(assetId: string, payload: Record<string, unknown>): void {
  const queue = readQueue();
  queue.push({ id: crypto.randomUUID(), assetId, payload, queuedAt: new Date().toISOString() });
  writeQueue(queue);
}

export function pendingCount(): number {
  return readQueue().length;
}

// Attempts to submit every queued scan. Items that fail because of a network
// error stay queued for the next attempt; items the server rejects outright
// (4xx) are dropped rather than retried forever.
export async function flushQueuedScans(): Promise<{ sent: number; remaining: number }> {
  const queue = readQueue();
  if (queue.length === 0) return { sent: 0, remaining: 0 };

  const stillQueued: QueuedScan[] = [];
  let sent = 0;

  for (const item of queue) {
    try {
      const res = await fetch(`/api/assets/${item.assetId}/scan`, {
        method: "POST",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify(item.payload),
      });
      if (res.ok) {
        sent += 1;
      } else if (res.status >= 500) {
        stillQueued.push(item);
      }
      // 4xx: drop it, retrying won't help (e.g. the asset was deleted).
    } catch {
      stillQueued.push(item); // no network - try again later
    }
  }

  writeQueue(stillQueued);
  return { sent, remaining: stillQueued.length };
}
