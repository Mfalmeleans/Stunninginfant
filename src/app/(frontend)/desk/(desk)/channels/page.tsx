import Channels from "../../channels";

export default function ChannelsPage({
  searchParams,
}: {
  searchParams: Promise<{ connected?: string; error?: string }>;
}) {
  return (
    <>
      <div>
        <p className="eyebrow">Channels</p>
        <h1 className="mt-2 font-display text-[clamp(1.6rem,3vw,2.2rem)] tracking-[-0.02em]">
          Connect the accounts you publish to.
        </h1>
        <p className="mt-1 max-w-2xl text-[14px] text-ink-dim">
          Threads has its own authorisation and keeps a 60 day token the worker refreshes. LinkedIn and X each
          need their own developer app before they can be authorised.
        </p>
      </div>
      <Channels searchParams={searchParams} />
      <p className="mt-8 max-w-2xl text-[13px] leading-relaxed text-ink-dim">
        Tokens are encrypted at rest when SOCIAL_TOKEN_KEY is set. Disconnecting a channel is done by removing
        its row from social_channels in the database.
      </p>
    </>
  );
}
