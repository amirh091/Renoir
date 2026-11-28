import { Dashboard } from "@/components/dashboard";
import { ensureWorkspace, loadWorkspace, sessionId } from "@/lib/workspace";

export const dynamic = "force-dynamic";
export default async function HomePage() {
  const id = await sessionId();
  await ensureWorkspace(id);
  const data = await loadWorkspace(id);
  return <Dashboard initial={data} />;
}
