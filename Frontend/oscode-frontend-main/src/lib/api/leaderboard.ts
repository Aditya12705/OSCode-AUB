import { isDevelopment } from "@/lib/content-gate";

export type LeaderboardEntry = {
  rank: number;
  name: string;
  score: number;
};

/** Development-only sample so the leaderboard layout can be reviewed. */
const DEV_MOCK_LEADERBOARD: LeaderboardEntry[] = [
  { rank: 1, name: "Dev sample", score: 480 },
  { rank: 2, name: "Dev sample", score: 390 },
  { rank: 3, name: "Dev sample", score: 320 },
  { rank: 4, name: "Dev sample", score: 280 },
  { rank: 5, name: "Dev sample", score: 210 },
];

export function getDevSampleScores(limit = 5): LeaderboardEntry[] {
  return isDevelopment ? DEV_MOCK_LEADERBOARD.slice(0, limit) : [];
}

/**
 * Public top scores. Backend endpoint is listed in BACKEND.md.
 * Production never shows fake scores: if the backend is unavailable it returns [].
 */
export async function getTopScores(limit = 5): Promise<LeaderboardEntry[]> {
  if (isDevelopment) return DEV_MOCK_LEADERBOARD.slice(0, limit);
  try {
    const response = await fetch(`/api/leaderboard?limit=${limit}`, {
      cache: "no-store",
    });
    if (!response.ok) return [];
    const data = (await response.json()) as { entries?: LeaderboardEntry[] };
    return Array.isArray(data.entries) ? data.entries.slice(0, limit) : [];
  } catch {
    return [];
  }
}
