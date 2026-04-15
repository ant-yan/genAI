export interface HSAlternative {
  hs_code: string;
  probability: number;
  percent: string;
}

export interface HSPrediction {
  prediction: string;
  confidence: number;
  confidence_percent: string;
  low_confidence: boolean;
  alternatives: HSAlternative[];
}

const HS_BASE = process.env.NEXT_PUBLIC_HS_MATCHER_URL ?? "http://localhost:5002";

export async function fetchHSPrediction(description: string): Promise<HSPrediction> {
  const res = await fetch(`${HS_BASE}/api/hs-predict`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ description }),
    signal: AbortSignal.timeout(10_000),
  });
  if (!res.ok) throw new Error(`HS service error: ${res.status}`);
  return res.json() as Promise<HSPrediction>;
}

export async function checkHSServiceHealth(): Promise<boolean> {
  try {
    const res = await fetch(`${HS_BASE}/health`, {
      signal: AbortSignal.timeout(3_000),
    });
    return res.ok;
  } catch {
    return false;
  }
}
