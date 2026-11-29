import { connectToDatabase } from "@/lib/mongodb";
import { Match } from "@/models/Match";
import { getTodayDhaka } from "@/lib/date";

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
    Match.countDocuments({ matchDate: getTodayDhaka() }).exec(),
  ]);

  return { total, football, cricket, today };
}
