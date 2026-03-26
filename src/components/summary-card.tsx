type Props = {
  label: string;
  value: string;
  subtext?: string;
  valueColor?: string;
  subtextColor?: string;
};

export function SummaryCard({ label, value, subtext, valueColor, subtextColor }: Props) {
  return (
    <div className="card">
      <p className="label mb-1">{label}</p>
      <p className={`text-2xl font-bold ${valueColor ?? "text-text-primary"}`}>{value}</p>
      {subtext && (
        <p className={`text-xs mt-1 ${subtextColor ?? "text-text-secondary"}`}>{subtext}</p>
      )}
    </div>
  );
}
