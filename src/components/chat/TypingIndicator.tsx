'use client';

interface Props {
  typingUsernames: string[];
}

export function TypingIndicator({ typingUsernames }: Props) {
  if (typingUsernames.length === 0) return null;
  const label =
    typingUsernames.length === 1
      ? `${typingUsernames[0]} يكتب الآن...`
      : `${typingUsernames.slice(0, 2).join('، ')} يكتبون الآن...`;

  return (
    <div className="px-4 py-1.5 text-[11px] text-white/30 flex items-center gap-1.5">
      <span className="flex gap-0.5">
        <span className="size-1 rounded-full bg-gold animate-pulse" />
        <span className="size-1 rounded-full bg-gold animate-pulse" style={{ animationDelay: '0.2s' }} />
        <span className="size-1 rounded-full bg-gold animate-pulse" style={{ animationDelay: '0.4s' }} />
      </span>
      {label}
    </div>
  );
}
