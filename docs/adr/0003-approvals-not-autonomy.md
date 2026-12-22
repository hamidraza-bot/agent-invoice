# ADR 0003 — Approvals, not autonomy, for risky actions
Status: accepted. Date: 2026-12-22.
Decision: send/void/large-payment/reminder-send create approval requests
(3-day expiry, approve-with-edits, rejection reason). No delete tool exists.
Consequences: prompt injection or a confused agent can at worst create a
draft or an approval a human rejects. Audit chain records every step.
