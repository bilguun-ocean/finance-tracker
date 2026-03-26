type CategoryData = {
  name: string;
  emoji: string;
  amount: number;
  percentage: number;
};

const COLORS = ["#f87171", "#7c6ef0", "#fbbf24", "#4ade80", "#38bdf8", "#f472b6", "#a78bfa", "#fb923c"];

export function CategoryBreakdown({ data }: { data: CategoryData[] }) {
  if (data.length === 0) {
    return (
      <div className="card">
        <h3 className="text-sm font-semibold text-text-primary mb-4">By Category</h3>
        <p className="text-text-secondary text-sm text-center py-8">No expense data yet.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h3 className="text-sm font-semibold text-text-primary mb-4">By Category</h3>
      <div className="flex flex-col gap-3">
        {data.map((cat, i) => (
          <div key={cat.name}>
            <div className="flex justify-between mb-1">
              <span className="text-text-primary text-xs">{cat.emoji} {cat.name}</span>
              <span className="text-text-secondary text-xs">{cat.percentage}%</span>
            </div>
            <div className="h-1.5 bg-bg-primary rounded-full overflow-hidden">
              <div className="h-full rounded-full transition-all" style={{ width: `${cat.percentage}%`, backgroundColor: COLORS[i % COLORS.length] }} />
            </div>
          </div>
        ))}
      </div>
    </div>
  );
}
