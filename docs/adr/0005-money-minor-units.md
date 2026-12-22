# ADR 0005 — Money as integer minor units
Status: accepted. Date: 2026-12-22.
Decision: all amounts are integer paisa/cents; tax in basis points; totals
computed server-side only. PKR/USD/EUR/GBP/AED. Threshold policies compare in
PKR-equivalent at documented demo rates.
Consequences: no float drift; agents cannot invent totals.
