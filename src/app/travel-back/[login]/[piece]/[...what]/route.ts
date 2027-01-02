import { image } from "@/lib/respond";
import { readYear } from "@/lib/travel/trip";
import { GET as card } from "../../card/[look]/[file]/route";
import { GET as piece } from "../route";

// The same pictures from an earlier year:
//   /travel-back/<login>/2025/ticket.svg      /travel-back/<login>/2025/card/<style>-<colour>/story.png
export async function GET(req: Request, { params }: { params: Promise<{ login: string; piece: string; what: string[] }> }) {
  const { login, piece: y, what } = await params, year = readYear(y);
  if (year && what.length === 1) return piece(req, { params: Promise.resolve({ login, piece: what[0], year }) });
  if (year && what.length === 3 && what[0] === "card") return card(req, { params: Promise.resolve({ login, look: what[1], file: what[2], year }) });
  return image(async () => null);
}
