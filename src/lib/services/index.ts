/**
 * Service layer entry point. Module 1 (UI) imports { services } from here.
 * Implementation: core.ts (domain) + src/lib/mcp/tools.ts (agent surface).
 */
import type { Services } from "@/lib/contracts/services";
import * as core from "./core";
import { runTool, toolDefinitions } from "@/lib/mcp/tools";

export const services: Services = {
  getOrganization: core.getOrganization,
  updateOrganization: core.updateOrganization,
  listCustomers: core.listCustomers,
  getCustomer: core.getCustomer,
  createCustomer: core.createCustomer,
  listInvoices: core.listInvoices,
  getInvoice: core.getInvoice,
  getInvoiceByToken: core.getInvoiceByToken,
  createInvoice: core.createInvoice,
  updateDraftInvoice: core.updateDraftInvoice,
  duplicateInvoice: core.duplicateInvoice,
  createCreditNote: core.createCreditNote,
  sendInvoice: core.sendInvoice,
  voidInvoice: core.voidInvoice,
  markPaid: core.markPaid,
  recordPayment: core.recordPayment,
  listPayments: core.listPayments,
  listApprovals: core.listApprovals,
  decideApproval: core.decideApproval,
  listAudit: core.listAudit,
  verifyAuditChain: core.verifyAuditChain,
  listApiKeys: core.listApiKeys,
  createApiKey: core.createApiKey,
  revokeApiKey: core.revokeApiKey,
  setApiKeyPaused: core.setApiKeyPaused,
  setKillSwitch: core.setKillSwitch,
  listPolicies: core.listPolicies,
  upsertPolicy: core.upsertPolicy,
  dashboardSummary: core.dashboardSummary,
  forecast: core.forecast,
  collections: core.collections,
  parseNlSearch: core.parseNlSearch,
  pasteIntake: (ctx, text) => { void ctx; return core.pasteIntakeMock(text); },
  agentUsage: core.agentUsage,
  webhookDeliveries: core.webhookDeliveries,
  exportOrgData: core.exportOrgData,
  runMcpTool: (ctx, name, args) => runTool(ctx, name, args),
  toolDefinitions,
};

export { __resetStoreForTests } from "./store";
export { ServiceError } from "./core";
