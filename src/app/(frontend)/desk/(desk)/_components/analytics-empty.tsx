import Link from "next/link";
import { Empty } from "./ui";

export function NotConfigured() {
  return (
    <Empty>
      No database is attached yet. Set <code className="text-ink">DATABASE_URL</code> and run{" "}
      <code className="text-ink">db/schema.sql</code>; this page fills from the daily snapshots.
    </Empty>
  );
}

export function NeedsSnapshots({ ready }: { ready: boolean }) {
  if (!ready) {
    return (
      <Empty>
        The <code className="text-ink">social_insights</code> table is not there yet. Run its
        block in <code className="text-ink">db/schema.sql</code>, then press Collect now on the{" "}
        <Link href="/desk/insights" className="text-violet underline">
          Insights
        </Link>{" "}
        page.
      </Empty>
    );
  }
  return (
    <Empty>
      No snapshots have been collected yet. These numbers come from each network&apos;s own
      insights API, so the page stays empty until a channel is connected and the collector has
      run. Open{" "}
      <Link href="/desk/insights" className="text-violet underline">
        Insights
      </Link>{" "}
      to collect now, or{" "}
      <Link href="/desk/channels" className="text-violet underline">
        Channels
      </Link>{" "}
      to connect one.
    </Empty>
  );
}
