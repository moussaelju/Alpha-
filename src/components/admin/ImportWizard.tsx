'use client';

import { useState } from 'react';
import { UploadCloud, CheckCircle2, XCircle, FileJson, FileSpreadsheet, Download } from 'lucide-react';
import { Card } from '@/components/ui/Card';
import { Button } from '@/components/ui/Button';
import { importRowSchema, type ImportRow } from '@/lib/validation/question';
import { useAdminQuestions } from '@/hooks/useAdminQuestions';
import type { ImportSummary } from '@/types/database';

// Flat-row shape accepted from CSV/Excel (spreadsheet tools can't do
// nested JSON). JSON files may use this same flat shape OR the fully
// nested ImportRow shape directly — both are normalized below.
interface FlatRow {
  section_slug: string;
  body: string;
  image_url?: string;
  explanation: string;
  difficulty?: string;
  tags?: string;
  choice_1: string;
  choice_2: string;
  choice_3: string;
  choice_4: string;
  correct_choice: string | number; // 1-4
}

function normalizeFlatRow(row: FlatRow): ImportRow | null {
  const correctIndex = Number(row.correct_choice) - 1;
  const choiceBodies = [row.choice_1, row.choice_2, row.choice_3, row.choice_4];
  if (choiceBodies.some((c) => !c)) return null;

  return {
    section_slug: row.section_slug,
    body: row.body,
    image_url: row.image_url || '',
    explanation: row.explanation,
    difficulty: (row.difficulty as any) || 'medium',
    tags: row.tags ? row.tags.split('|').map((t) => t.trim()).filter(Boolean) : [],
    choices: choiceBodies.map((body, i) => ({
      body,
      is_correct: i === correctIndex,
      order_index: i
    }))
  };
}

export function ImportWizard() {
  const { bulkImport } = useAdminQuestions({});
  const [rows, setRows] = useState<ImportRow[]>([]);
  const [parseErrors, setParseErrors] = useState<string[]>([]);
  const [fileName, setFileName] = useState<string | null>(null);
  const [importing, setImporting] = useState(false);
  const [result, setResult] = useState<ImportSummary | null>(null);

  function validateRows(candidates: unknown[]): { valid: ImportRow[]; errors: string[] } {
    const valid: ImportRow[] = [];
    const errors: string[] = [];
    candidates.forEach((c, i) => {
      const parsed = importRowSchema.safeParse(c);
      if (parsed.success) valid.push(parsed.data);
      else errors.push(`صف ${i + 1}: ${parsed.error.errors[0]?.message || 'بيانات غير صالحة'}`);
    });
    return { valid, errors };
  }

  async function handleFile(file: File) {
    setFileName(file.name);
    setResult(null);
    const ext = file.name.split('.').pop()?.toLowerCase();

    if (ext === 'json') {
      const text = await file.text();
      try {
        const json = JSON.parse(text);
        const arr = Array.isArray(json) ? json : json.questions || [];
        const normalized = arr.map((item: any) =>
          item.choices ? item : normalizeFlatRow(item)
        );
        const { valid, errors } = validateRows(normalized.filter(Boolean));
        setRows(valid);
        setParseErrors(errors);
      } catch {
        setParseErrors(['ملف JSON غير صالح']);
        setRows([]);
      }
      return;
    }

    if (ext === 'csv') {
      const { default: Papa } = await import('papaparse');
      Papa.parse<FlatRow>(file, {
        header: true,
        skipEmptyLines: true,
        complete: (res) => {
          const normalized = res.data.map((r) => normalizeFlatRow(r)).filter(Boolean) as ImportRow[];
          const { valid, errors } = validateRows(normalized);
          setRows(valid);
          setParseErrors(errors);
        }
      });
      return;
    }

    if (ext === 'xlsx' || ext === 'xls') {
      const XLSX = await import('xlsx');
      const buffer = await file.arrayBuffer();
      const workbook = XLSX.read(buffer, { type: 'array' });
      const sheet = workbook.Sheets[workbook.SheetNames[0]];
      const json = XLSX.utils.sheet_to_json<FlatRow>(sheet);
      const normalized = json.map((r) => normalizeFlatRow(r)).filter(Boolean) as ImportRow[];
      const { valid, errors } = validateRows(normalized);
      setRows(valid);
      setParseErrors(errors);
      return;
    }

    setParseErrors(['صيغة غير مدعومة. استخدم JSON أو CSV أو XLSX']);
  }

  async function handleImport() {
    setImporting(true);
    try {
      const summary = await bulkImport(rows);
      setResult(summary);
      setRows([]);
    } finally {
      setImporting(false);
    }
  }

  function downloadTemplate() {
    const template =
      'section_slug,body,image_url,explanation,difficulty,tags,choice_1,choice_2,choice_3,choice_4,correct_choice\n' +
      'ratios,ما ناتج 6 ÷ 2 (1 + 2)?,,يُحل الأقواس أولاً ثم القسمة والضرب من اليسار لليمين فينتج 9,easy,أساسيات|عمليات حسابية,1,9,6,3,2';
    const blob = new Blob([template], { type: 'text/csv' });
    const url = URL.createObjectURL(blob);
    const a = document.createElement('a');
    a.href = url;
    a.download = 'alpha-qudrat-import-template.csv';
    a.click();
    URL.revokeObjectURL(url);
  }

  return (
    <div className="max-w-3xl">
      <h1 className="text-2xl font-bold mb-2">استيراد جماعي للأسئلة</h1>
      <p className="text-white/50 mb-6">
        يدعم JSON و CSV و Excel (.xlsx). كل سؤال يحتاج 4 خيارات وإجابة صحيحة واحدة، و
        <code className="mx-1 text-gold text-xs">section_slug</code>
        يجب أن يطابق قسماً موجوداً بالفعل.
      </p>

      <Card className="mb-6">
        <div className="flex items-center justify-between mb-4">
          <h3 className="font-semibold">1. اختر ملفاً</h3>
          <button onClick={downloadTemplate} className="text-xs text-gold/80 hover:text-gold flex items-center gap-1">
            <Download className="size-3.5" />
            تحميل قالب CSV
          </button>
        </div>
        <label className="flex flex-col items-center justify-center gap-2 h-32 rounded-xl border border-dashed border-white/20 text-white/50 text-sm cursor-pointer hover:border-gold/40">
          <UploadCloud className="size-6" />
          {fileName || 'اسحب ملفاً هنا أو اضغط للاختيار'}
          <input
            type="file"
            accept=".json,.csv,.xlsx,.xls"
            className="hidden"
            onChange={(e) => {
              const file = e.target.files?.[0];
              if (file) handleFile(file);
            }}
          />
        </label>
      </Card>

      {parseErrors.length > 0 && (
        <Card className="mb-6 border-red-500/30">
          <h3 className="font-semibold text-red-400 mb-2 flex items-center gap-2">
            <XCircle className="size-4" />
            أخطاء في الملف ({parseErrors.length})
          </h3>
          <ul className="text-sm text-white/50 space-y-1 max-h-40 overflow-y-auto">
            {parseErrors.map((e, i) => (
              <li key={i}>{e}</li>
            ))}
          </ul>
        </Card>
      )}

      {rows.length > 0 && !result && (
        <Card className="mb-6">
          <h3 className="font-semibold mb-3">2. معاينة ({rows.length} سؤال صالح للاستيراد)</h3>
          <ul className="text-sm text-white/50 space-y-2 max-h-64 overflow-y-auto mb-4">
            {rows.slice(0, 10).map((r, i) => (
              <li key={i} className="border-b border-white/[0.06] pb-2">
                <span className="text-gold/70">{r.section_slug}</span> — {r.body.slice(0, 80)}
              </li>
            ))}
            {rows.length > 10 && <li>+ {rows.length - 10} أخرى...</li>}
          </ul>
          <Button onClick={handleImport} loading={importing}>
            استيراد {rows.length} سؤال
          </Button>
        </Card>
      )}

      {result && (
        <Card>
          <h3 className="font-semibold mb-3 flex items-center gap-2">
            <CheckCircle2 className="size-4 text-emerald-400" />
            نتيجة الاستيراد
          </h3>
          <p className="text-white/70 mb-3">
            تم استيراد {result.inserted} من {result.total} سؤال بنجاح.
          </p>
          {result.errors.length > 0 && (
            <ul className="text-sm text-red-400/80 space-y-1 max-h-40 overflow-y-auto">
              {result.errors.map((e, i) => (
                <li key={i}>
                  صف {e.row}: {e.error}
                </li>
              ))}
            </ul>
          )}
        </Card>
      )}

      <div className="flex items-center gap-4 mt-6 text-white/30 text-xs">
        <span className="flex items-center gap-1">
          <FileJson className="size-3.5" /> JSON
        </span>
        <span className="flex items-center gap-1">
          <FileSpreadsheet className="size-3.5" /> CSV / XLSX
        </span>
      </div>
    </div>
  );
}
