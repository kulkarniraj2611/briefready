from __future__ import annotations

from schemas import Claim
from trust_gate import apply_trust_gate, detect_pii, find_vague_terms


def test_invented_quote_is_blocked_and_downgraded() -> None:
    source = "We need a simple 3-page website for our bakery with a contact form."
    claim = Claim(
        id="c1",
        topic="Deliverables",
        statement="Client wants an online payment checkout.",
        label="Confirmed",
        quote="with full Stripe online payment checkout",
    )
    claims, summary = apply_trust_gate(source, [claim])
    assert claims[0].trust_status == "Blocked"
    assert claims[0].checks["quote_match"] is False
    assert claims[0].label == "Unclear"
    assert summary.unverified_confirmed_count == 0
    assert summary.blocked_count == 1


def test_changed_number_is_blocked_and_downgraded() -> None:
    source = "Build a 5-page website for our bakery with a budget of ₹20,000 by 15 Jan 2027."
    claim_num = Claim(
        id="c1",
        topic="Deliverables",
        statement="Build an 8-page website for the bakery.",
        label="Confirmed",
        quote="Build a 5-page website for our bakery",
    )
    claim_budget = Claim(
        id="c2",
        topic="Budget",
        statement="Budget is ₹50,000.",
        label="Confirmed",
        quote="budget of ₹20,000",
    )
    claim_date = Claim(
        id="c3",
        topic="Timeline",
        statement="Launch by 25 Jan 2027.",
        label="Confirmed",
        quote="by 15 Jan 2027",
    )
    claims, summary = apply_trust_gate(source, [claim_num, claim_budget, claim_date])
    for c in claims:
        assert c.trust_status == "Blocked"
        assert c.checks["quote_match"] is True
        assert c.checks["number_date_consistency"] is False
        assert c.label == "Unclear"
    assert summary.unverified_confirmed_count == 0
    assert summary.blocked_count == 3


def test_negation_conflict_is_blocked_and_matching_negation_passes() -> None:
    source = "No online ordering or payment gateway for now. We do want a photo gallery."
    flipped = Claim(
        id="c1",
        topic="Out of Scope",
        statement="Include online ordering and payment gateway.",
        label="Confirmed",
        quote="No online ordering or payment gateway for now.",
    )
    preserved = Claim(
        id="c2",
        topic="Out of Scope",
        statement="No online ordering or payment gateway.",
        label="Confirmed",
        quote="No online ordering or payment gateway for now.",
    )
    claims, summary = apply_trust_gate(source, [flipped, preserved])
    assert claims[0].trust_status == "Blocked"
    assert claims[0].checks["negation_conflict"] is False
    assert claims[0].label == "Unclear"

    assert claims[1].trust_status == "Verified"
    assert claims[1].checks["negation_conflict"] is True
    assert claims[1].label == "Confirmed"
    assert summary.unverified_confirmed_count == 0


def test_empty_input_blocks_claims() -> None:
    claim = Claim(
        id="c1",
        topic="Deliverables",
        statement="Build a bakery website.",
        label="Confirmed",
        quote="bakery website",
    )
    claims, summary = apply_trust_gate("   ", [claim])
    assert claims[0].trust_status == "Blocked"
    assert claims[0].label == "Unclear"
    assert summary.unverified_confirmed_count == 0


def test_valid_quote_is_verified_with_exact_span() -> None:
    source = "Hey, we need a modern, simple 4-page bakery site with WhatsApp button ASAP."
    claim = Claim(
        id="c1",
        topic="Deliverables",
        statement="Client needs a 4-page bakery site with WhatsApp button.",
        label="Confirmed",
        quote="4-page bakery site with WhatsApp button",
    )
    claims, summary = apply_trust_gate(source, [claim])
    c = claims[0]
    assert c.trust_status == "Verified"
    assert c.label == "Confirmed"
    assert all(c.checks.values())
    assert c.span is not None
    assert source[c.span.start:c.span.end] == "4-page bakery site with WhatsApp button"
    assert summary.verified_count == 1
    assert summary.unverified_confirmed_count == 0

    vague = [v.term.lower() for v in find_vague_terms(source)]
    assert "modern" in vague
    assert "simple" in vague
    assert "asap" in vague


def test_missing_claim_and_pii_helper() -> None:
    source = "Call me at +91 98765 43210 or email owner@bakery.example for our menu site."
    missing = Claim(
        id="c1",
        topic="Budget",
        statement="Budget is not specified.",
        label="Missing",
        quote=None,
    )
    claims, summary = apply_trust_gate(source, [missing])
    assert claims[0].trust_status == "Needs review"
    assert summary.unverified_confirmed_count == 0

    pii = detect_pii(source)
    assert pii.has_pii is True
    assert "email address" in pii.types
    assert "phone number" in pii.types
