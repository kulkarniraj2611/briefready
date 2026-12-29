from __future__ import annotations

from typing import Dict, List, Literal, Optional
from pydantic import BaseModel, Field

TrustStatus = Literal["Verified", "Needs review", "Blocked"]
ClaimLabel = Literal["Confirmed", "Unclear", "Missing"]
Priority = Literal["High", "Medium", "Low"]
ChecklistStatus = Literal["Confirmed", "To be confirmed"]


class AnalyzeRequest(BaseModel):
    raw_text: str = Field(..., max_length=20000)


class QuoteSpan(BaseModel):
    start: int
    end: int
    text: str


class VagueTerm(BaseModel):
    term: str
    start: int
    end: int
    reason: str


class Claim(BaseModel):
    id: str
    topic: str
    statement: str
    label: ClaimLabel
    quote: Optional[str] = None
    span: Optional[QuoteSpan] = None
    trust_status: TrustStatus = "Needs review"
    trust_reasons: List[str] = Field(default_factory=list)
    checks: Dict[str, bool] = Field(default_factory=dict)


class BriefSection(BaseModel):
    project_summary: str
    goals: List[str] = Field(default_factory=list)
    deliverables: List[str] = Field(default_factory=list)
    timeline: str = "To be confirmed"
    budget: str = "To be confirmed"
    constraints: List[str] = Field(default_factory=list)
    audience_and_style: str = "To be confirmed"
    out_of_scope: str = "To be confirmed"


class ChecklistItem(BaseModel):
    id: str
    item: str
    status: ChecklistStatus
    claim_id: Optional[str] = None
    note: str = ""


class ClientQuestion(BaseModel):
    id: str
    priority: Priority
    topic: str
    question: str
    why_it_matters: str


class MessageDrafts(BaseModel):
    whatsapp: str
    email_subject: str
    email_body: str


class TrustSummary(BaseModel):
    verified_count: int
    needs_review_count: int
    blocked_count: int
    unverified_confirmed_count: int


class PiiWarning(BaseModel):
    has_pii: bool
    types: List[str] = Field(default_factory=list)
    message: str = ""


class AnalyzeResponse(BaseModel):
    source_text: str
    mode: Literal["llm", "fallback"]
    model: Optional[str] = None
    claims: List[Claim]
    vague_terms: List[VagueTerm]
    brief: BriefSection
    checklist: List[ChecklistItem]
    questions: List[ClientQuestion]
    messages: MessageDrafts
    trust_summary: TrustSummary
    pii_warning: PiiWarning
    privacy_notice: str
    ai_disclosure: str
