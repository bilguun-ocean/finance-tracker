type Insight = {
  text: string;
  type: "info" | "warning" | "positive" | "negative";
};

const ICONS = { info: "💡", warning: "⚠️", positive: "✅", negative: "📈" };
const COLORS = {
  info: "border-info/30 bg-info/5",
  warning: "border-warning/30 bg-warning/5",
  positive: "border-positive/30 bg-positive/5",
  negative: "border-negative/30 bg-negative/5",
};

export function InsightsPanel({ insights }: { insights: Insight[] }) {
  if (insights.length === 0) {
    return (
      <div className="card">
        <h3 className="text-sm font-semibold text-text-primary mb-3">Data Insights</h3>
        <p className="text-text-secondary text-sm text-center py-4">Add more transactions to unlock insights about your spending habits.</p>
      </div>
    );
  }

  return (
    <div className="card">
      <h3 className="text-sm font-semibold text-text-primary mb-3">Data Insights</h3>
      <div className="flex flex-col gap-2">
        {insights.map((insight, i) => (
          <div key={i} className={`border rounded-lg px-3 py-2.5 text-sm text-text-primary ${COLORS[insight.type]}`}>
            <span className="mr-2">{ICONS[insight.type]}</span>{insight.text}
          </div>
        ))}
      </div>
    </div>
  );
}
