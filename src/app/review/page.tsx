import { ReviewSetup } from '@/components/review/ReviewSetup';
import { Navbar } from '@/components/layout/Navbar';

export default function ReviewPage() {
  return (
    <>
      <Navbar />
      <main className="min-h-screen px-4 py-10">
        <ReviewSetup />
      </main>
    </>
  );
}
