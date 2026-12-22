import { DEMO_AGENT_NAME, DEMO_ORG_ID, SCOPES, type ActorContext } from "@/lib/contracts";
import { HUMAN_CTX } from "@/lib/contracts/services";
import { __resetStoreForTests } from "@/lib/services";
import { __resetRateLimits } from "@/lib/server/rate-limit";

export const human: ActorContext = HUMAN_CTX;
export const agent: ActorContext = {
  organizationId: DEMO_ORG_ID, actorType: "agent", actorName: DEMO_AGENT_NAME,
  scopes: [...SCOPES], apiKeyId: "key_demo",
};
export const otherHuman: ActorContext = {
  organizationId: "org_other", actorType: "human", actorName: "Other Owner", scopes: [...SCOPES],
};
export function reset() { __resetStoreForTests(); __resetRateLimits(); }
export const dueIn = (days: number) => new Date(Date.now() + days * 86_400_000).toISOString().slice(0, 10);
