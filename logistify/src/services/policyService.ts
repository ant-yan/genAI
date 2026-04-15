export interface PolicyResponse {
  answer: string;
  sources: string[];
}

export async function queryPolicyChat(query: string): Promise<PolicyResponse> {
  const base =
    process.env.NEXT_PUBLIC_POLICY_AI_URL ?? "http://localhost:5001";

  const res = await fetch(`${base}/api/policy-chat`, {
    method: "POST",
    headers: { "Content-Type": "application/json" },
    body: JSON.stringify({ query }),
    signal: AbortSignal.timeout(60_000),
  });

  if (!res.ok) {
    throw new Error(`Policy service error: ${res.status}`);
  }

  return res.json() as Promise<PolicyResponse>;
}
