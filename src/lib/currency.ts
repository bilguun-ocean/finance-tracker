let cachedRate: { rate: number; fetchedAt: number } | null = null;
const CACHE_DURATION = 60 * 60 * 1000; // 1 hour

export async function getExchangeRate(): Promise<number> {
  if (cachedRate && Date.now() - cachedRate.fetchedAt < CACHE_DURATION) {
    return cachedRate.rate;
  }

  try {
    const res = await fetch(
      "https://open.er-api.com/v6/latest/USD",
      { next: { revalidate: 3600 } }
    );
    const data = await res.json();
    const rate = data.rates?.MNT ?? 3450;
    cachedRate = { rate, fetchedAt: Date.now() };
    return rate;
  } catch {
    return cachedRate?.rate ?? 3450;
  }
}

export function convertToMNT(amount: number, currency: string, rate: number): number {
  if (currency === "MNT") return amount;
  return amount * rate;
}

export function convertFromMNT(amountMNT: number, rate: number): number {
  return amountMNT / rate;
}
