import { NextRequest } from "next/server";
import { listQuotes } from "@/lib/db";

export async function GET(request: NextRequest) {
  const { searchParams } = request.nextUrl;
  const limit = Math.min(Number(searchParams.get("limit")) || 20, 100);
  const offset = Math.max(Number(searchParams.get("offset")) || 0, 0);

  const quotes = await listQuotes(limit, offset);
  return Response.json(quotes);
}
