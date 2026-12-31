import { isValidLogin } from "@/lib/config";
import { renderDiplomatic } from "@/lib/documents";
import { image } from "@/lib/respond";

// /visa/{login}/diplomatic.svg, for people who maintain projects of their own
export async function GET(_req: Request, { params }: { params: Promise<{ login: string; owner: string }> }) {
  const { login, owner: file } = await params;
  return image(async () => (file === "diplomatic.svg" && isValidLogin(login) ? renderDiplomatic(login) : null));
}
