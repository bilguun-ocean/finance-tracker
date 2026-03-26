"use client";

import { useState, useRef } from "react";
import Papa from "papaparse";
import { importTransactions, type ImportRow } from "@/lib/actions/import";
import { formatCurrency } from "@/lib/format";

type ColumnMapping = { amount: string; description: string; date: string; type: string };
type Props = { categories: { id: number; name: string; emoji: string }[] };

export function CsvImporter({ categories }: Props) {
  const [step, setStep] = useState<"upload" | "map" | "preview" | "done">("upload");
  const [headers, setHeaders] = useState<string[]>([]);
  const [rawData, setRawData] = useState<Record<string, string>[]>([]);
  const [mapping, setMapping] = useState<ColumnMapping>({ amount: "", description: "", date: "", type: "" });
  const [defaultType, setDefaultType] = useState<"income" | "expense">("expense");
  const [defaultCategory, setDefaultCategory] = useState("");
  const [preview, setPreview] = useState<ImportRow[]>([]);
  const [result, setResult] = useState<{ imported: number; skipped: number } | null>(null);
  const [importing, setImporting] = useState(false);
  const fileRef = useRef<HTMLInputElement>(null);

  function handleFileUpload(e: React.ChangeEvent<HTMLInputElement>) {
    const file = e.target.files?.[0];
    if (!file) return;
    Papa.parse(file, {
      header: true, skipEmptyLines: true,
      complete(results) {
        const data = results.data as Record<string, string>[];
        if (data.length > 0) { setHeaders(Object.keys(data[0])); setRawData(data); setStep("map"); }
      },
    });
  }

  function normalizeDate(dateStr: string): string {
    const date = new Date(dateStr);
    if (isNaN(date.getTime())) return new Date().toISOString().split("T")[0];
    return date.toISOString().split("T")[0];
  }

  function buildPreview() {
    const rows: ImportRow[] = rawData.map((row) => {
      let amount = parseFloat(row[mapping.amount]?.replace(/[^0-9.-]/g, "") || "0");
      let type = defaultType;
      if (mapping.type && row[mapping.type]) {
        const val = row[mapping.type].toLowerCase();
        if (val.includes("income") || val.includes("credit") || val.includes("in")) type = "income";
        else type = "expense";
      } else if (amount < 0) { type = "expense"; amount = Math.abs(amount); }
      return {
        amount: Math.abs(amount), description: row[mapping.description] || "No description",
        date: normalizeDate(row[mapping.date] || ""), type,
        categoryId: defaultCategory ? parseInt(defaultCategory) : null, originalCurrency: "MNT", exchangeRate: 1,
      };
    });
    setPreview(rows.filter((r) => r.amount > 0));
    setStep("preview");
  }

  async function handleImport() {
    setImporting(true);
    const res = await importTransactions(preview);
    setResult(res);
    setImporting(false);
    setStep("done");
  }

  function reset() {
    setStep("upload"); setHeaders([]); setRawData([]); setMapping({ amount: "", description: "", date: "", type: "" });
    setPreview([]); setResult(null);
    if (fileRef.current) fileRef.current.value = "";
  }

  return (
    <div>
      {step === "upload" && (
        <div className="card text-center py-12">
          <p className="text-text-secondary mb-4">Upload a CSV file from your bank statement</p>
          <input ref={fileRef} type="file" accept=".csv" onChange={handleFileUpload} className="input max-w-xs mx-auto" />
        </div>
      )}

      {step === "map" && (
        <div className="card">
          <h3 className="text-lg font-semibold text-text-primary mb-4">Map Columns ({rawData.length} rows found)</h3>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <p className="label mb-1">Amount Column *</p>
              <select value={mapping.amount} onChange={(e) => setMapping({ ...mapping, amount: e.target.value })} className="input">
                <option value="">Select...</option>
                {headers.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
            <div>
              <p className="label mb-1">Description Column *</p>
              <select value={mapping.description} onChange={(e) => setMapping({ ...mapping, description: e.target.value })} className="input">
                <option value="">Select...</option>
                {headers.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
            <div>
              <p className="label mb-1">Date Column *</p>
              <select value={mapping.date} onChange={(e) => setMapping({ ...mapping, date: e.target.value })} className="input">
                <option value="">Select...</option>
                {headers.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
            <div>
              <p className="label mb-1">Type Column (optional)</p>
              <select value={mapping.type} onChange={(e) => setMapping({ ...mapping, type: e.target.value })} className="input">
                <option value="">Auto-detect from amount sign</option>
                {headers.map((h) => <option key={h} value={h}>{h}</option>)}
              </select>
            </div>
          </div>
          <div className="grid grid-cols-2 gap-4 mb-4">
            <div>
              <p className="label mb-1">Default Type</p>
              <select value={defaultType} onChange={(e) => setDefaultType(e.target.value as "income" | "expense")} className="input">
                <option value="expense">Expense</option>
                <option value="income">Income</option>
              </select>
            </div>
            <div>
              <p className="label mb-1">Default Category</p>
              <select value={defaultCategory} onChange={(e) => setDefaultCategory(e.target.value)} className="input">
                <option value="">None</option>
                {categories.map((c) => <option key={c.id} value={c.id}>{c.emoji} {c.name}</option>)}
              </select>
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={reset} className="btn-secondary">Back</button>
            <button onClick={buildPreview} disabled={!mapping.amount || !mapping.description || !mapping.date} className="btn-primary">Preview Import</button>
          </div>
        </div>
      )}

      {step === "preview" && (
        <div>
          <div className="card mb-4">
            <h3 className="text-lg font-semibold text-text-primary mb-2">Preview ({preview.length} transactions)</h3>
            <p className="text-text-secondary text-sm mb-4">Duplicates will be automatically skipped.</p>
            <div className="max-h-96 overflow-y-auto">
              <table className="w-full text-sm">
                <thead><tr className="border-b border-border text-left">
                  <th className="p-2 label">Date</th><th className="p-2 label">Description</th><th className="p-2 label">Type</th><th className="p-2 label text-right">Amount</th>
                </tr></thead>
                <tbody>
                  {preview.slice(0, 50).map((row, i) => (
                    <tr key={i} className="border-b border-border/30">
                      <td className="p-2 text-text-secondary">{row.date}</td>
                      <td className="p-2 text-text-primary">{row.description}</td>
                      <td className="p-2"><span className={row.type === "income" ? "text-positive" : "text-negative"}>{row.type}</span></td>
                      <td className={`p-2 text-right font-medium ${row.type === "income" ? "text-positive" : "text-negative"}`}>{formatCurrency(row.amount, row.originalCurrency)}</td>
                    </tr>
                  ))}
                </tbody>
              </table>
              {preview.length > 50 && <p className="text-text-secondary text-xs p-2">...and {preview.length - 50} more</p>}
            </div>
          </div>
          <div className="flex gap-2">
            <button onClick={() => setStep("map")} className="btn-secondary">Back</button>
            <button onClick={handleImport} disabled={importing} className="btn-primary">{importing ? "Importing..." : `Import ${preview.length} Transactions`}</button>
          </div>
        </div>
      )}

      {step === "done" && result && (
        <div className="card text-center py-12">
          <p className="text-2xl mb-2">✅</p>
          <p className="text-text-primary font-semibold text-lg">Import Complete</p>
          <p className="text-text-secondary mt-2">{result.imported} imported, {result.skipped} duplicates skipped</p>
          <button onClick={reset} className="btn-primary mt-4">Import Another</button>
        </div>
      )}
    </div>
  );
}
