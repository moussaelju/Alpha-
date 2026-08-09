import Link from 'next/link';
import { Upload } from 'lucide-react';
import { QuestionsManager } from '@/components/admin/QuestionsManager';

export default function AdminQuestionsPage() {
  return (
    <div>
      <div className="flex justify-end gap-3 mb-4">
        <Link
          href="/admin/questions/import"
          className="text-sm text-gold/80 hover:text-gold flex items-center gap-1.5"
        >
          <Upload className="size-4" />
          استيراد جماعي
        </Link>
      </div>
      <QuestionsManager />
    </div>
  );
}
