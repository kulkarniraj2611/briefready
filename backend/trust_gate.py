from __future__ import annotations

import re
from typing import Dict, List, Optional, Set, Tuple

from schemas import Claim, PiiWarning, QuoteSpan, TrustSummary, VagueTerm

_VAGUE_TERM_REASONS: Dict[str, str] = {
    "modern": "Subjective visual style; ask for 2–3 reference sites or examples.",
    "simple": "Unclear scope or layout depth; confirm exact pages, features, and flows.",
    "asap": "No target date or milestone; ask for a concrete launch date.",
    "quickly": "Unbounded turnaround; agree on delivery dates and review windows.",
    "fast": "Could mean delivery speed or site performance; clarify which and any target.",
    "soon": "No calendar deadline; request an exact date.",
    "clean": "Subjective design goal; confirm brand guidelines or reference examples.",
    "nice": "Subjective expectation; define concrete acceptance criteria.",
    "sleek": "Subjective aesthetic term; ask for visual references.",
    "professional": "Subjective tone; confirm target audience and style examples.",
    "minimal": "Unclear content density; verify required sections and assets.",
    "fresh": "Subjective redesign target; define what must change vs. stay.",
    "affordable": "No numeric budget range; confirm max budget or range.",
    "cheap": "No numeric budget; clarify budget constraints and priority features.",
    "user-friendly": "Broad UX goal; confirm key user journeys and accessibility needs.",
    "intuitive": "Subjective UX bar; specify core user actions to optimize.",
    "flexible": "Unbounded scope; clarify what needs to be editable or configurable.",
    "scalable": "Ambiguous growth target; clarify expected traffic, items, or users.",
    "around": "Approximate value; confirm the exact number, date, or budget.",
    "roughly": "Approximate estimate; confirm the exact constraint.",
    "maybe": "Uncommitted requirement; mark optional or confirm before scoping.",
    "possibly": "Uncommitted requirement; clarify whether it is in scope.",
    "etc": "Open-ended list; enumerate every included deliverable.",
}

_NUMBER_WORDS: Dict[str, str] = {
    "zero": "0",
    "one": "1",
    "two": "2",
    "three": "3",
    "four": "4",
    "five": "5",
    "six": "6",
    "seven": "7",
    "eight": "8",
    "nine": "9",
    "ten": "10",
    "eleven": "11",
    "twelve": "12",
    "fifteen": "15",
    "twenty": "20",
    "thirty": "30",
    "forty": "40",
    "fifty": "50",
    "hundred": "100",
    "thousand": "1000",
}

_MONTH_MAP: Dict[str, str] = {
    "jan": "jan", "january": "jan",
    "feb": "feb", "february": "feb",
    "mar": "mar", "march": "mar",
    "apr": "apr", "april": "apr",
    "may": "may",
    "jun": "jun", "june": "jun",
    "jul": "jul", "july": "jul",
    "aug": "aug", "august": "aug",
    "sep": "sep", "sept": "sep", "september": "sep",
    "oct": "oct", "october": "oct",
    "nov": "nov", "november": "nov",
    "dec": "dec", "december": "dec",
}

_NEGATION_RE = re.compile(
    r"\b(?:no|not|never|without|none|nothing|neither|nor|cannot|can't|cant|"
    r"don't|dont|doesn't|doesnt|didn't|didnt|won't|wont|couldn't|couldnt|"
    r"shouldn't|shouldnt|wouldn't|wouldnt|isn't|isnt|aren't|arent|"
    r"wasn't|wasnt|weren't|werent|exclude|excludes|excluded|excluding|"
    r"omit|omits|omitted|skip|avoid|except|hold\s+off)\b",
    re.IGNORECASE,
)

_CURRENCY_GROUPS: Dict[str, str] = {
    "₹": "INR", "rs": "INR", "rs.": "INR", "inr": "INR", "rupee": "INR", "rupees": "INR",
    "$": "USD", "usd": "USD", "dollar": "USD", "dollars": "USD",
    "€": "EUR", "eur": "EUR", "euro": "EUR", "euros": "EUR",
    "£": "GBP", "gbp": "GBP", "pound": "GBP", "pounds": "GBP",
}

_TRANSLATE_MAP = str.maketrans({
    "\u2018": "'",
    "\u2019": "'",
    "\u201c": '"',
    "\u201d": '"',
    "\u2013": "-",
    "\u2014": "-",
    "\u00a0": " ",
})

_STOPWORDS: Set[str] = {
    "the", "and", "for", "with", "that", "this", "from", "are", "was", "were",
    "will", "would", "could", "should", "have", "has", "had", "not", "but",
    "can", "you", "your", "our", "they", "them", "their", "about", "into",
    "need", "want", "needs", "wants", "client", "project", "item", "it's",
}

_EMAIL_RE = re.compile(r"\b[A-Za-z0-9._%+-]+@[A-Za-z0-9.-]+\.[A-Za-z]{2,}\b")
_PHONE_RE = re.compile(r"(?<!\w)(?:\+?\d[\d\s\-()]{8,14}\d)(?!\w)")
_LONG_ID_RE = re.compile(r"\b\d{4}[\s-]?\d{4}[\s-]?\d{4}(?:[\s-]?\d{4})?\b")
_PAN_RE = re.compile(r"\b[A-Z]{5}\d{4}[A-Z]\b")


def normalize_text(text: str) -> str:
    """Normalize punctuation, curly quotes, dashes, whitespace, and casing."""
    if not text:
        return ""
    cleaned = text.translate(_TRANSLATE_MAP).strip()
    # Strip matching wrapping quotes if present
    while len(cleaned) >= 2 and cleaned[0] == cleaned[-1] and cleaned[0] in ('"', "'"):
        cleaned = cleaned[1:-1].strip()
    cleaned = re.sub(r"\s+", " ", cleaned)
    return cleaned.lower()


def _char_to_pattern(ch: str) -> str:
    if ch in ("'", "\u2018", "\u2019"):
        return r"['\u2018\u2019]"
    if ch in ('"', "\u201c", "\u201d"):
        return r'["\u201c\u201d]'
    if ch in ("-", "\u2013", "\u2014"):
        return r"[-\u2013\u2014]"
    return re.escape(ch)


def find_quote_span(source_text: str, quote: str) -> Optional[QuoteSpan]:
    """Check normalized quote match and return exact span in source_text."""
    if not source_text or not source_text.strip() or not quote or not quote.strip():
        return None

    norm_source = normalize_text(source_text)
    norm_quote = normalize_text(quote)
    if not norm_quote or norm_quote not in norm_source:
        return None

    # Build a tolerant regex from normalized quote characters to locate original offsets
    stripped = quote.translate(_TRANSLATE_MAP).strip()
    while len(stripped) >= 2 and stripped[0] == stripped[-1] and stripped[0] in ('"', "'"):
        stripped = stripped[1:-1].strip()

    tokens = stripped.split()
    if not tokens:
        return None

    pattern = r"\s+".join("".join(_char_to_pattern(c) for c in tok) for tok in tokens)
    match = re.search(pattern, source_text, flags=re.IGNORECASE)
    if match:
        return QuoteSpan(
            start=match.start(),
            end=match.end(),
            text=source_text[match.start():match.end()],
        )

    # Fallback: direct case-insensitive find
    idx = source_text.lower().find(norm_quote)
    if idx != -1:
        return QuoteSpan(start=idx, end=idx + len(norm_quote), text=source_text[idx:idx + len(norm_quote)])

    return QuoteSpan(start=0, end=0, text=quote.strip())


def _extract_numeric_tokens(text: str) -> Set[str]:
    """Extract normalized numbers (including k/lakh suffixes), dates, and month tokens."""
    norm = text.translate(_TRANSLATE_MAP).lower()
    tokens: Set[str] = set()

    # ISO / slash / dash dates (keep full token normalized)
    for m in re.finditer(r"\b(\d{1,4})[/\-](\d{1,2})(?:[/\-](\d{2,4}))?\b", norm):
        parts = [str(int(p)) if p.isdigit() else p for p in m.groups() if p]
        tokens.add("date:" + "-".join(parts))

    # Numbers with optional commas, decimals, and k/m/lakh suffix
    for m in re.finditer(r"(?<![a-z0-9])(\d{1,3}(?:,\d{2,3})*|\d+)(?:\.(\d+))?\s*(k|lakh|lakhs|cr|crore|m)?\b", norm):
        raw_int = m.group(1).replace(",", "")
        dec = m.group(2)
        suffix = m.group(3)
        if dec is not None:
            num_val = f"{int(raw_int)}.{dec.rstrip('0') or '0'}"
            if num_val.endswith(".0"):
                num_val = num_val[:-2]
        else:
            num_val = str(int(raw_int))

        if suffix == "k":
            scaled = float(num_val) * 1000
            tokens.add(f"num:{int(scaled)}" if scaled.is_integer() else f"num:{scaled:g}")
        elif suffix in ("lakh", "lakhs"):
            scaled = float(num_val) * 100000
            tokens.add(f"num:{int(scaled)}" if scaled.is_integer() else f"num:{scaled:g}")
        elif suffix in ("cr", "crore"):
            scaled = float(num_val) * 10000000
            tokens.add(f"num:{int(scaled)}" if scaled.is_integer() else f"num:{scaled:g}")
        elif suffix == "m":
            scaled = float(num_val) * 1000000
            tokens.add(f"num:{int(scaled)}" if scaled.is_integer() else f"num:{scaled:g}")
        else:
            tokens.add(f"num:{num_val}")

    # Word numbers (one..twelve, etc.)
    for m in re.finditer(r"\b(" + "|".join(_NUMBER_WORDS.keys()) + r")\b", norm):
        tokens.add(f"num:{_NUMBER_WORDS[m.group(1)]}")

    # Month names
    for m in re.finditer(r"\b(" + "|".join(_MONTH_MAP.keys()) + r")\b", norm):
        tokens.add(f"month:{_MONTH_MAP[m.group(1)]}")

    return tokens


def _extract_currencies(text: str) -> Set[str]:
    norm = text.translate(_TRANSLATE_MAP).lower()
    found: Set[str] = set()
    for sym, code in _CURRENCY_GROUPS.items():
        if sym in ("₹", "$", "€", "£"):
            if sym in norm:
                found.add(code)
        else:
            if re.search(r"\b" + re.escape(sym).replace(r"\.", r"\.?") + r"(?=\s|\d|$|\b)", norm):
                found.add(code)
    return found


def check_number_date_consistency(statement: str, quote: str) -> Tuple[bool, Optional[str]]:
    """Verify every number, date, month, and currency in statement matches quote."""
    stmt_tokens = _extract_numeric_tokens(statement)
    quote_tokens = _extract_numeric_tokens(quote)

    missing_nums = sorted(t for t in stmt_tokens if t not in quote_tokens)
    if missing_nums:
        readable = ", ".join(t.split(":", 1)[1] for t in missing_nums)
        return False, f"Number/date mismatch: '{readable}' in claim does not match quote."

    stmt_curr = _extract_currencies(statement)
    quote_curr = _extract_currencies(quote)
    if stmt_curr and quote_curr and not stmt_curr.issubset(quote_curr):
        return False, f"Currency mismatch: claim uses {sorted(stmt_curr)} vs quote {sorted(quote_curr)}."
    if stmt_curr and not quote_curr:
        return False, f"Currency '{sorted(stmt_curr)[0]}' in claim is not present in quote."

    return True, None


def _has_negation(text: str) -> bool:
    return bool(_NEGATION_RE.search(text.translate(_TRANSLATE_MAP)))


def _content_words(text: str) -> Set[str]:
    words = re.findall(r"[a-z]{3,}", text.translate(_TRANSLATE_MAP).lower())
    return {w for w in words if w not in _STOPWORDS}


def check_negation_conflict(statement: str, quote: str) -> Tuple[bool, Optional[str]]:
    """Detect polarity flip between statement and its supporting quote."""
    stmt_neg = _has_negation(statement)
    quote_neg = _has_negation(quote)
    if stmt_neg == quote_neg:
        return True, None

    # Ensure both refer to overlapping content before flagging a conflict
    overlap = _content_words(statement) & _content_words(quote)
    if overlap:
        if quote_neg and not stmt_neg:
            return False, "Negation conflict: quote contains a negation that the claim omits or flips."
        return False, "Negation conflict: claim introduces a negation not present in the quote."

    return True, None


def evaluate_claim(source_text: str, claim: Claim) -> Claim:
    """Apply the pure-Python Three-Check Trust Gate to a single claim."""
    reasons: List[str] = []
    checks = {
        "quote_match": False,
        "number_date_consistency": False,
        "negation_conflict": False,
    }

    if not source_text or not source_text.strip():
        reasons.append("Source input is empty; claims cannot be verified.")
        if claim.label == "Confirmed":
            claim.label = "Unclear"
        claim.span = None
        claim.trust_status = "Blocked"
        claim.trust_reasons = reasons
        claim.checks = checks
        return claim

    quote_text = (claim.quote or "").strip()

    # Missing items legitimately have no source quote
    if not quote_text:
        if claim.label == "Missing":
            checks["quote_match"] = True
            checks["number_date_consistency"] = True
            checks["negation_conflict"] = True
            claim.span = None
            claim.trust_status = "Needs review"
            claim.trust_reasons = ["No quote expected; flagged Missing for client confirmation."]
            claim.checks = checks
            return claim

        reasons.append("Missing supporting quote; unquoted claims cannot remain Confirmed.")
        if claim.label == "Confirmed":
            claim.label = "Unclear"
        claim.span = None
        claim.trust_status = "Blocked"
        claim.trust_reasons = reasons
        claim.checks = checks
        return claim

    # Check 1: Normalized quote match
    span = find_quote_span(source_text, quote_text)
    if span is None:
        checks["quote_match"] = False
        reasons.append("Quote match failed: quoted text was not found in the original message.")
        claim.span = None
    else:
        checks["quote_match"] = True
        claim.span = span

    # Check 2: Number/date consistency (compare claim against the quote)
    num_ok, num_reason = check_number_date_consistency(claim.statement, quote_text)
    checks["number_date_consistency"] = num_ok
    if not num_ok and num_reason:
        reasons.append(num_reason)

    # Check 3: Negation conflict
    neg_ok, neg_reason = check_negation_conflict(claim.statement, quote_text)
    checks["negation_conflict"] = neg_ok
    if not neg_ok and neg_reason:
        reasons.append(neg_reason)

    claim.checks = checks
    if all(checks.values()):
        claim.trust_status = "Verified"
        claim.trust_reasons = ["Passed quote match, number/date consistency, and negation checks."]
    else:
        claim.trust_status = "Blocked"
        claim.trust_reasons = reasons
        if claim.label == "Confirmed":
            claim.label = "Unclear"

    return claim


def apply_trust_gate(source_text: str, claims: List[Claim]) -> Tuple[List[Claim], TrustSummary]:
    """Run Trust Gate over all claims and guarantee 0 unverified Confirmed claims."""
    evaluated = [evaluate_claim(source_text, claim.model_copy(deep=True)) for claim in claims]

    verified = sum(1 for c in evaluated if c.trust_status == "Verified")
    needs_review = sum(1 for c in evaluated if c.trust_status == "Needs review")
    blocked = sum(1 for c in evaluated if c.trust_status == "Blocked")
    unverified_confirmed = sum(
        1 for c in evaluated if c.label == "Confirmed" and c.trust_status != "Verified"
    )

    return evaluated, TrustSummary(
        verified_count=verified,
        needs_review_count=needs_review,
        blocked_count=blocked,
        unverified_confirmed_count=unverified_confirmed,
    )


def find_vague_terms(source_text: str) -> List[VagueTerm]:
    """Deterministically flag vague words with exact character spans."""
    if not source_text:
        return []
    terms = sorted(_VAGUE_TERM_REASONS.keys(), key=len, reverse=True)
    pattern = re.compile(r"\b(" + "|".join(re.escape(t) for t in terms) + r")\b", re.IGNORECASE)
    found: List[VagueTerm] = []
    for m in pattern.finditer(source_text):
        key = m.group(1).lower()
        found.append(
            VagueTerm(
                term=m.group(0),
                start=m.start(),
                end=m.end(),
                reason=_VAGUE_TERM_REASONS[key],
            )
        )
    return found


def detect_pii(source_text: str) -> PiiWarning:
    """Detect common PII patterns so users can redact before sharing."""
    if not source_text:
        return PiiWarning(has_pii=False, types=[], message="")

    types: List[str] = []
    if _EMAIL_RE.search(source_text):
        types.append("email address")
    if _LONG_ID_RE.search(source_text):
        types.append("ID/card-like number")
    if _PAN_RE.search(source_text):
        types.append("PAN-like identifier")
    # Check phone after avoiding double-counting long IDs already matched
    phone_matches = [m.group(0) for m in _PHONE_RE.finditer(source_text)]
    if any(len(re.sub(r"\D", "", p)) >= 10 and not _LONG_ID_RE.fullmatch(p.strip()) for p in phone_matches):
        types.append("phone number")

    if not types:
        return PiiWarning(has_pii=False, types=[], message="")

    return PiiWarning(
        has_pii=True,
        types=types,
        message=(
            f"Possible personal info detected ({', '.join(types)}). "
            "BriefReady does not store messages, but consider redacting sensitive details."
        ),
    )
