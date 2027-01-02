import Link from "next/link";
import { Suspense } from "react";
import { adminConfigured } from "@/lib/social/auth";
import LoginForm from "./form";

export const metadata = {
  title: "Social · Locked",
  robots: { index: false, follow: false },
};

async function Lock({ searchParams }: { searchParams: Promise<{ next?: string }> }) {
  const configured = adminConfigured();
  const { next } = await searchParams;


  return (
    <>
      <p className="eyebrow">Studio · Social</p>
      <h1 className="mt-5 text-[clamp(1.9rem,4vw,2.9rem)] leading-[1.05] tracking-[-0.02em]">
        {configured ? "This desk is locked." : "The social desk is not configured."}
      </h1>

      {configured ? (
        <>
          <p className="mt-4 max-w-md text-[14px] leading-relaxed text-ink-dim">
            Enter the admin password to connect accounts and queue posts. The
            session lasts twelve hours; changing the password ends it sooner.
          </p>
          <LoginForm next={next ?? ""} />
        </>
      ) : (
        <p className="mt-4 max-w-xl text-[14px] leading-relaxed text-ink-dim">
          Set <code className="text-ink">ADMIN_PASSWORD</code> in the environment and
          restart the server. Until then the dashboard and the connect routes stay
          shut, so nobody can open them by guessing the URL.
        </p>
      )}
    </>
  );
}

export default function LoginPage({
  searchParams,
}: {
  searchParams: Promise<{ next?: string }>;
}) {
  return (
    <main className="shell min-h-[100svh] py-16">
      <Suspense fallback={<p className="mt-10 text-[13px] text-ink-dim">Checking the lock…</p>}>
        <Lock searchParams={searchParams} />
      </Suspense>

      <p className="mt-10 text-[13px] text-ink-dim">
        <Link href="/" className="underline">
          Back to the site
        </Link>
      </p>
    </main>
  );
}
