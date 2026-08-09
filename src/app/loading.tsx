import { Loader2 } from 'lucide-react';

// Root-level loading UI — shown automatically by Next.js during
// server navigation/data fetching for any page that doesn't define
// its own loading.tsx.
export default function RootLoading() {
  return (
    <div className="min-h-screen flex items-center justify-center">
      <Loader2 className="size-6 animate-spin text-gold" />
    </div>
  );
}
