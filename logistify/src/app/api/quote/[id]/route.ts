import { NextRequest } from "next/server";
import { getQuote, deleteQuote } from "@/lib/db";
import { isValidUUID } from "@/lib/validation";

export async function GET(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (!isValidUUID(id)) {
    return Response.json({ error: "Invalid quote ID format." }, { status: 400 });
  }

  const data = await getQuote(id);
  if (!data) {
    return Response.json({ error: "Quote not found" }, { status: 404 });
  }

  return Response.json(data);
}

export async function DELETE(
  _request: NextRequest,
  { params }: { params: Promise<{ id: string }> },
) {
  const { id } = await params;

  if (!isValidUUID(id)) {
    return Response.json({ error: "Invalid quote ID format." }, { status: 400 });
  }

  const deleted = await deleteQuote(id);
  if (!deleted) {
    return Response.json({ error: "Quote not found" }, { status: 404 });
  }

  return Response.json({ success: true });
}
