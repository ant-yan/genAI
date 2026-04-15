export function looksLikeShipmentQuery(text: string): boolean {
  const trimmed = text.trim();
  if (trimmed.length < 5) return false;
  const words = trimmed.split(/\s+/);
  if (words.length < 2) return false;
  const letterCount = (trimmed.match(/[a-zA-Z\s]/g) || []).length;
  if (letterCount / trimmed.length < 0.5) return false;
  const hasRealWord = words.some((w) => /^[a-zA-Z]{3,}$/.test(w));
  if (!hasRealWord) return false;
  return true;
}

export function isValidBase64Image(data: string): boolean {
  if (!data.startsWith("data:image/")) return false;
  if (!/^data:image\/(jpeg|png|webp);base64,/.test(data)) return false;
  if (data.length > 1_400_000) return false;
  return true;
}

export function isValidUUID(id: string): boolean {
  return /^[0-9a-f]{8}-[0-9a-f]{4}-4[0-9a-f]{3}-[89ab][0-9a-f]{3}-[0-9a-f]{12}$/i.test(id);
}
