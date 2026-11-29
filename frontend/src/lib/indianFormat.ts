/**
 * Indian Judicial Formatting & Locale Utilities (en-IN / IST)
 */

export function formatIndianDate(value?: string | Date | null): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "2-digit",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatIndianDateLong(value?: string | Date | null): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  return new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    timeZone: "Asia/Kolkata",
  }).format(date);
}

export function formatIndianDateTimeIST(value?: string | Date | null): string {
  if (!value) return "—";
  const date = value instanceof Date ? value : new Date(value);
  if (Number.isNaN(date.getTime())) return String(value);

  const formatted = new Intl.DateTimeFormat("en-IN", {
    day: "2-digit",
    month: "short",
    year: "numeric",
    hour: "2-digit",
    minute: "2-digit",
    hour12: true,
    timeZone: "Asia/Kolkata",
  }).format(date);

  return `${formatted} IST`;
}

export function formatIndianNumber(value?: number | string | null): string {
  if (value === null || value === undefined || value === "") return "0";
  const num = typeof value === "string" ? Number(value) : value;
  if (Number.isNaN(num)) return String(value);
  return new Intl.NumberFormat("en-IN").format(num);
}

export function formatINR(amount?: number | string | null): string {
  if (amount === null || amount === undefined || amount === "") return "₹0";
  const num = typeof amount === "string" ? Number(amount) : amount;
  if (Number.isNaN(num)) return String(amount);
  return new Intl.NumberFormat("en-IN", {
    style: "currency",
    currency: "INR",
    maximumFractionDigits: 0,
  }).format(num);
}

export function formatCNR(id?: string | number | null, courtCode = "KA-BLR"): string {
  if (id === null || id === undefined || id === "") return `${courtCode}-000001-2026`;
  const raw = String(id).replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  if (raw.length >= 12) return raw;
  return `${courtCode}-${raw.padStart(6, "0")}-2026`;
}

export function mapCourtDomainLabel(caseType?: string | null): {
  domainId: string;
  domain: string;
  bench: string;
  statuteRef: string;
} {
  const normalized = String(caseType || "").trim().toUpperCase();
  if (normalized.includes("CRIMINAL") || normalized.includes("BAIL")) {
    return {
      domainId: "criminal",
      domain: "Criminal & Bail Matters",
      bench: "Sessions & Criminal Bench",
      statuteRef: "BNSS / BNS Sec. 480–483",
    };
  }
  if (normalized.includes("WRIT") || normalized.includes("CONSTITUTION")) {
    return {
      domainId: "writ",
      domain: "Constitutional & Writ",
      bench: "Division Writ Bench",
      statuteRef: "Art. 226 / Art. 32 Constitution of India",
    };
  }
  if (normalized.includes("FAMILY") || normalized.includes("MATRIMONIAL")) {
    return {
      domainId: "family",
      domain: "Family & Matrimonial",
      bench: "Principal Family Court",
      statuteRef: "Family Courts Act, 1984",
    };
  }
  if (normalized.includes("COMMERCIAL") || normalized.includes("ARBITRATION")) {
    return {
      domainId: "commercial",
      domain: "Commercial & Arbitration",
      bench: "Commercial Division Bench",
      statuteRef: "Commercial Courts Act, 2015",
    };
  }
  return {
    domainId: "civil",
    domain: "Civil & Original Suits",
    bench: "Civil & Appellate Bench",
    statuteRef: "CPC Order VII / Sec. 9",
  };
}
export function getReadableCaseName(
  item: any,
  fallback = "Untitled Judicial Matter"
): string {
  if (!item) return fallback;
  const rawTitle =
    item.case_title ||
    item.title ||
    item.petition_title ||
    item.subject ||
    "";
  const cleaned = String(rawTitle).trim();
  if (cleaned) return cleaned;

  const parties = [item.petitioner, item.respondent].filter(Boolean).join(" vs. ");
  if (parties) return parties;

  const cType = String(item.case_type || "Judicial").trim();
  return fallback || `${cType} Matter #${item.id ?? "001"}`;
}

export function getReadableDocketTag(item: any): string {
  if (!item) return "KA-BLR-000001-2026";
  const courtCode = String(item.court_code || "KA-BLR").trim().toUpperCase();
  const idPart = String(item.id ?? "1").replace(/[^A-Za-z0-9]/g, "").toUpperCase();
  const year = item.filing_date
    ? String(new Date(item.filing_date).getFullYear() || 2026)
    : "2026";
  if (Number.isNaN(Number(year))) return formatCNR(item.id, courtCode);
  return `${courtCode}-${idPart.padStart(6, "0")}-${year}`;
}
