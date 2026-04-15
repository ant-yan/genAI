import { Download, FileText, Link2 } from "lucide-react";
import type { QuoteData } from "@/lib/types";

function exportCSV(d: QuoteData) {
  const rows = [
    ["Logistify Quote Export"],
    [],
    ["Shipment Profile"],
    ["Origin", d.origin],
    ["Destination", d.destination],
    ["Cargo Type", d.cargo_type],
    ["Item Name", d.item_name],
    ["Quantity", String(d.quantity)],
    ["Weight (kg)", String(d.weight_kg)],
    ["Volume (CBM)", String(d.volume_cbm)],
    ["Hazardous", d.hazard_flag ? "Yes" : "No"],
    ...(d.hazard_flag ? [["Hazard Reason", d.hazard_reason]] : []),
    [],
    ["Air Freight"],
    ["Total Price", `$${d.air_price.toLocaleString()}`],
    ["Transit Days", `${d.air_days_min} – ${d.air_days_max}`],
  ];

  if (d.van_feasible) {
    rows.push(
      [],
      ["Ground Freight"],
      ["Total Price", `$${d.van_price.toLocaleString()}`],
      ["Transit Days", `${d.van_days_min} – ${d.van_days_max}`],
    );
  } else {
    rows.push([], ["Ground Freight", "Not feasible (transoceanic route)"]);
  }

  if (d.sea_feasible) {
    rows.push(
      [],
      ["Sea Freight"],
      ["Total Price", `$${(d.sea_price ?? 0).toLocaleString()}`],
      ["Transit Days", `${d.sea_days_min ?? 0} – ${d.sea_days_max ?? 0}`],
    );
  } else {
    rows.push([], ["Sea Freight", "Not feasible (landlocked route)"]);
  }

  const modeLabels: Record<string, string> = { air: "Air Freight", van: "Ground Freight", sea: "Sea Freight" };
  rows.push(
    [],
    ["AI Recommendation"],
    ["Recommended Mode", modeLabels[d.recommendation.mode] ?? "Air Freight"],
    ...(d.recommendation.savings > 0
      ? [["Savings", `$${d.recommendation.savings.toLocaleString()} (${d.recommendation.savings_pct}%)`]]
      : []),
    ["Reason", d.recommendation.reason],
    ...(d.market_source_url ? [[], ["Market Source", d.market_source_url]] : []),
    [],
    ["Matched Brokers"],
    ["Name", "Email", "Phone"],
    ...d.brokers.map((b) => [b.name, b.email, b.phone]),
  );

  const csv = rows
    .map((row) => row.map((cell) => `"${String(cell).replace(/"/g, '""')}"`).join(","))
    .join("\n");

  const blob = new Blob([csv], { type: "text/csv;charset=utf-8;" });
  const url = URL.createObjectURL(blob);
  const link = document.createElement("a");
  link.href = url;
  const date = new Date().toISOString().slice(0, 10);
  link.download = `Logistify_Quote_${date}.csv`;
  link.click();
  URL.revokeObjectURL(url);
}

export default function ExportActions({
  d,
  id,
  onToast,
}: {
  d: QuoteData;
  id?: string;
  onToast: (msg: string) => void;
}) {
  return (
    <>
      {id && (
        <button
          type="button"
          onClick={() => {
            const url = `${window.location.origin}/dashboard/${id}`;
            navigator.clipboard.writeText(url).then(() => onToast("Link copied to clipboard"));
          }}
          aria-label="Copy quote link"
          className="no-print glass-card flex items-center gap-2 px-2.5 py-2 text-[13px] font-medium text-[--color-gray-500] transition-all duration-200 hover:scale-[1.03] hover:text-[#F97316] sm:px-3.5"
          style={{ borderRadius: "0.75rem" }}
        >
          <Link2 className="h-3.5 w-3.5" strokeWidth={1.2} />
          <span className="hidden sm:inline">Copy Link</span>
        </button>
      )}
      <button
        type="button"
        onClick={() => { exportCSV(d); onToast("CSV exported successfully"); }}
        aria-label="Export quote as CSV"
        className="no-print glass-card flex items-center gap-2 px-2.5 py-2 text-[13px] font-medium text-[--color-gray-500] transition-all duration-200 hover:scale-[1.03] hover:text-[#F97316] sm:px-3.5"
        style={{ borderRadius: "0.75rem" }}
      >
        <Download className="h-3.5 w-3.5" strokeWidth={1.2} />
        <span className="hidden sm:inline">Export CSV</span>
      </button>
      <button
        type="button"
        onClick={() => { window.print(); onToast("PDF export started"); }}
        aria-label="Export quote as PDF"
        className="no-print glass-card flex items-center gap-2 px-2.5 py-2 text-[13px] font-medium text-[--color-gray-500] transition-all duration-200 hover:scale-[1.03] hover:text-[#F97316] sm:px-3.5"
        style={{ borderRadius: "0.75rem" }}
      >
        <FileText className="h-3.5 w-3.5" strokeWidth={1.2} />
        <span className="hidden sm:inline">Export PDF</span>
      </button>
    </>
  );
}
