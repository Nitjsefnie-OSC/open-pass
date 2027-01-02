import { isValidLogin } from "@/lib/config";
import { drawn } from "@/lib/documents";
import { image } from "@/lib/respond";
import { drawPiece, isPiece, pieceSvg } from "@/lib/travel/art";
import { loadTrip } from "@/lib/travel/load";

// /travel-back/<login>/ticket.svg, postcard.svg, globe.svg or id.svg. An earlier year comes in through [...what]
export async function GET(_req: Request, { params }: { params: Promise<{ login: string; piece: string; year?: number }> }) {
  const { login, piece: file, year } = await params;
  const piece = file.replace(/\.svg$/, "");
  return image(async () => {
    if (!isValidLogin(login) || !isPiece(piece)) return null;
    const { trip } = await loadTrip(login, year);
    return trip && drawn(`trip:${piece}`, trip, async () => pieceSvg(await drawPiece(trip, piece), `@${trip.login}, Travel Back ${trip.year}`));
  });
}
