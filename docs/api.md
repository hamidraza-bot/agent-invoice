# REST API

Base: your deployment origin. Auth: `Authorization: Bearer <api-key>` (or
OAuth access token). OpenAPI: `GET /api/openapi.json`. Machine summary:
`GET /llms.txt`. Agents should prefer MCP (`/api/mcp`); REST is the fallback.

| Route | Method | Scope | Notes |
|---|---|---|---|
| /api/v1/invoices | GET | invoices:read | `status, customer_id, search, overdue, page, page_size` |
| /api/v1/invoices | POST | invoices:write | Creates a draft |
| /api/v1/customers | GET | customers:read | `search` |
| /api/v1/customers | POST | customers:write | |
| /api/v1/summary | GET | — | Dashboard summary |
| /api/export?format=json\|csv | GET | — | Org export |
| /api/health | GET | public | Mode + integration status |
| /api/actions | POST | dashboard | Human UI dispatcher `{action, ...payload}` |
| /api/webhooks/stripe | POST | Stripe | Signed, idempotent |
| /api/cron/recurring | GET | CRON_SECRET | Recurring invoices + late fees |

Responses: `{ ok, data?, message? }`. Money is integer minor units.
