export type TrustStatus = "Verified" | "Needs review" | "Blocked";
export type ClaimLabel = "Confirmed" | "Unclear" | "Missing";
export type Priority = "High" | "Medium" | "Low";
export type ChecklistStatus = "Confirmed" | "To be confirmed";

export interface QuoteSpan {
  start: number;
  end: number;
  text: string;
}

export interface VagueTerm {
  term: string;
  start: number;
  end: number;
  reason: string;
}

export interface Claim {
  id: string;
  topic: string;
  statement: string;
  label: ClaimLabel;
  quote: string | null;
  span: QuoteSpan | null;
  trust_status: TrustStatus;
  trust_reasons: string[];
  checks: Record<string, boolean>;
}

export interface BriefSection {
  project_summary: string;
  goals: string[];
  deliverables: string[];
  timeline: string;
  budget: string;
  constraints: string[];
  audience_and_style: string;
  out_of_scope: string;
}

export interface ChecklistItem {
  id: string;
  item: string;
  status: ChecklistStatus;
  claim_id: string | null;
  note: string;
}

export interface ClientQuestion {
  id: string;
  priority: Priority;
  topic: string;
  question: string;
  why_it_matters: string;
}

export interface MessageDrafts {
  whatsapp: string;
  email_subject: string;
  email_body: string;
}

export interface TrustSummary {
  verified_count: number;
  needs_review_count: number;
  blocked_count: number;
  unverified_confirmed_count: number;
}

export interface PiiWarning {
  has_pii: boolean;
  types: string[];
  message: string;
}

export interface AnalyzeResponse {
  source_text: string;
  mode: "llm" | "fallback";
  model: string | null;
  claims: Claim[];
  vague_terms: VagueTerm[];
  brief: BriefSection;
  checklist: ChecklistItem[];
  questions: ClientQuestion[];
  messages: MessageDrafts;
  trust_summary: TrustSummary;
  pii_warning: PiiWarning;
  privacy_notice: string;
  ai_disclosure: string;
}

export interface PresetSample {
  id: string;
  label: string;
  text: string;
}
