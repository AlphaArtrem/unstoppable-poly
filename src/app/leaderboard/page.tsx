import type { Metadata } from "next";
import { Leaderboard } from "@/components/people/Leaderboard";

export const metadata: Metadata = { title: "Leaderboard · Polymarket Terminal" };

export default function LeaderboardPage() {
  return <Leaderboard />;
}
