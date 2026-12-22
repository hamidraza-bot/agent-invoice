# Design system (summary)

Full implementation lives in Module 1 (`src/components`, `src/app`). Tokens:
CSS variables, light/dark themes, indigo/violet accent, 8px grid, 12–16px
radii, thin borders, soft shadows, sparing glass. Geist/Inter typography,
tabular numbers for money. Motion: page transitions, animated counters,
staggered lists — all respecting `prefers-reduced-motion`. WCAG AA contrast,
visible focus rings, aria labels, keyboard-first approvals inbox,
Cmd/Ctrl+K command palette, mobile bottom nav. Agent surfaces carry
"Via Claude"/agent badges and an activity pulse so human vs agent actions
are always distinguishable. EN/Urdu i18n with RTL + Urdu font.
