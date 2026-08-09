'use client';

import { useRef, useState } from 'react';
import { Upload, Trash2, Copy } from 'lucide-react';
import { useMediaLibrary } from '@/hooks/useMediaLibrary';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { Input } from '@/components/ui/Input';
import { Select } from '@/components/ui/Select';
import { Badge } from '@/components/ui/Badge';

export default function AdminMediaPage() {
  const { items, loading, uploading, upload, remove } = useMediaLibrary();
  const [label, setLabel] = useState('');
  const [type, setType] = useState<'image' | 'icon' | 'animation'>('image');
  const fileRef = useRef<HTMLInputElement>(null);

  async function handleUpload() {
    const file = fileRef.current?.files?.[0];
    if (!file || !label) return;
    await upload(file, type, label);
    setLabel('');
    if (fileRef.current) fileRef.current.value = '';
  }

  return (
    <div>
      <h1 className="text-2xl font-bold mb-6">مكتبة الوسائط</h1>
      <p className="text-white/40 text-sm mb-6">ارفع الصور والأيقونات مرة واحدة، وأعد استخدامها في أي مكان بالمنصة.</p>

      <Card className="mb-6">
        <div className="grid sm:grid-cols-3 gap-4 mb-4">
          <Input label="الاسم" value={label} onChange={(e) => setLabel(e.target.value)} />
          <Select label="النوع" value={type} onChange={(e) => setType(e.target.value as any)}>
            <option value="image">صورة</option>
            <option value="icon">أيقونة</option>
            <option value="animation">حركة</option>
          </Select>
          <div className="flex flex-col gap-1.5">
            <label className="text-sm text-white/70">الملف</label>
            <input ref={fileRef} type="file" accept="image/*" className="text-xs text-white/60" />
          </div>
        </div>
        <Button onClick={handleUpload} loading={uploading} disabled={!label}>
          <Upload className="size-4" /> رفع
        </Button>
      </Card>

      {loading ? (
        <p className="text-white/40">جارِ التحميل...</p>
      ) : items.length === 0 ? (
        <Card className="text-center py-16 text-white/50">لا توجد ملفات بعد.</Card>
      ) : (
        <div className="grid sm:grid-cols-3 lg:grid-cols-4 gap-4">
          {items.map((item) => (
            <Card key={item.id}>
              {/* eslint-disable-next-line @next/next/no-img-element */}
              <img src={item.url} alt={item.label} className="w-full h-24 object-contain rounded-lg mb-2 bg-white/[0.02]" />
              <div className="flex items-center justify-between gap-2">
                <div className="min-w-0">
                  <p className="text-xs text-white/70 truncate">{item.label}</p>
                  <Badge>{item.type}</Badge>
                </div>
                <div className="flex gap-1 shrink-0">
                  <button onClick={() => navigator.clipboard.writeText(item.url)} className="text-white/40 hover:text-gold p-1">
                    <Copy className="size-3.5" />
                  </button>
                  <button onClick={() => remove(item.id)} className="text-white/40 hover:text-red-400 p-1">
                    <Trash2 className="size-3.5" />
                  </button>
                </div>
              </div>
            </Card>
          ))}
        </div>
      )}
    </div>
  );
}
