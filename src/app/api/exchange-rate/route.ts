import { getExchangeRate } from "@/lib/currency";
import { NextResponse } from "next/server";

export async function GET() {
  const rate = await getExchangeRate();
  return NextResponse.json({ rate, currency: "MNT/USD" });
}
