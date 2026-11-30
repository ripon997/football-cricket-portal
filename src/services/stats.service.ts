import { connectToDatabase } from "@/lib/mongodb";
import { Match } from "@/models/Match";
import { getTodayDhaka } from "@/lib/date";
import { buildCoveringDateFilter } from "@/services/match.service";

export interface MatchStats {
  total: number;
  football: number;
  cricket: number;
  today: number; // matches scheduled for today, Asia/Dhaka
}

export async function getMatchStats(): Promise<MatchStats> {
  await connectToDatabase();

  const [total, football, cricket, today] = await Promise.all([
    Match.countDocuments({}).exec(),
    Match.countDocuments({ sport: "football" }).exec(),
    Match.countDocuments({ sport: "cricket" }).exec(),
    // "Today" includes multi-day Test matches whose span covers today.
    Match.countDocuments(buildCoveringDateFilter(getTodayDhaka())).exec(),
  ]);

  return { total, football, cricket, today };
}
