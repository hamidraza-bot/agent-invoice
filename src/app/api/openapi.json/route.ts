import { NextResponse } from "next/server";
import { TOOL_DEFS } from "@/lib/mcp/tools";
export const runtime = "nodejs"; export const dynamic = "force-dynamic";

export async function GET(req: Request) {
  const origin = new URL(req.url).origin;
  const invoice = {
    type: "object",
    properties: {
      id: { type: "string" }, number: { type: "string", example: "INV-2026-0041" },
      status: { type: "string", enum: ["draft", "sent", "paid", "overdue", "void"] },
      currency: { type: "string", enum: ["PKR", "USD", "EUR", "GBP", "AED"] },
      totalMinor: { type: "integer", description: "Integer minor units (paisa/cents)" },
      amountPaidMinor: { type: "integer" }, dueDate: { type: "string", format: "date" },
    },
  };
  const err = { description: "Error", content: { "application/json": { schema: { type: "object", properties: { ok: { type: "boolean" }, message: { type: "string" } } } } } };
  return NextResponse.json({
    openapi: "3.1.0",
    info: {
      title: "AgentInvoice API", version: "1.0.0",
      description: "Headless invoicing for humans and AI agents. Money is integer minor units. Agents should prefer the MCP endpoint at /api/mcp; REST is the fallback. Sending/voiding via agents requires human approval; there is no delete endpoint.",
    },
    servers: [{ url: origin }],
    security: [{ bearerAuth: [] }],
    components: {
      securitySchemes: { bearerAuth: { type: "http", scheme: "bearer", description: "API key (ai_live_…) or OAuth 2.1 access token" } },
      schemas: { Invoice: invoice },
    },
    paths: {
      "/api/v1/invoices": {
        get: { summary: "List invoices (paginated)", parameters: [
          { name: "status", in: "query", schema: { type: "string", enum: ["draft", "sent", "paid", "overdue", "void", "all"] } },
          { name: "customer_id", in: "query", schema: { type: "string" } },
          { name: "search", in: "query", schema: { type: "string" } },
          { name: "overdue", in: "query", schema: { type: "boolean" } },
          { name: "page", in: "query", schema: { type: "integer", default: 1 } },
          { name: "page_size", in: "query", schema: { type: "integer", default: 25, maximum: 100 } },
        ], responses: { "200": { description: "Invoices", content: { "application/json": { schema: { type: "object", properties: { ok: { type: "boolean" }, data: { type: "array", items: invoice }, total: { type: "integer" } } } } } }, "401": err } },
        post: { summary: "Create draft invoice", requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["customerId", "dueDate", "items"], properties: {
          customerId: { type: "string" }, currency: { type: "string" }, dueDate: { type: "string", format: "date" },
          items: { type: "array", items: { type: "object", required: ["description", "quantity", "unitPriceMinor"], properties: { description: { type: "string" }, quantity: { type: "number" }, unitPriceMinor: { type: "integer" } } } },
          discountMinor: { type: "integer" }, notes: { type: "string" },
        } } } } }, responses: { "201": { description: "Created draft" }, "400": err, "401": err } },
      },
      "/api/v1/customers": {
        get: { summary: "List customers", parameters: [{ name: "search", in: "query", schema: { type: "string" } }], responses: { "200": { description: "Customers" }, "401": err } },
        post: { summary: "Create customer", requestBody: { required: true, content: { "application/json": { schema: { type: "object", required: ["name", "email"], properties: { name: { type: "string" }, email: { type: "string", format: "email" }, company: { type: "string" }, country: { type: "string" } } } } } }, responses: { "201": { description: "Created" }, "400": err } },
      },
      "/api/v1/summary": { get: { summary: "Dashboard summary", responses: { "200": { description: "Summary" }, "401": err } } },
      "/api/mcp": { post: { summary: "MCP Streamable HTTP endpoint (JSON-RPC). Tools: " + TOOL_DEFS.map((t) => t.name).join(", "), responses: { "200": { description: "MCP response" }, "401": err } } },
      "/api/health": { get: { summary: "Health + integration modes", security: [], responses: { "200": { description: "OK" } } } },
      "/api/export": { get: { summary: "Export org data (format=json|csv)", parameters: [{ name: "format", in: "query", schema: { type: "string", enum: ["json", "csv"] } }], responses: { "200": { description: "Export file" } } } },
    },
  });
}
