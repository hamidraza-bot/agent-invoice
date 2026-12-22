export type Lang = "en" | "ur";
export const dict = {
  en: {
    overview: "Overview", invoices: "Invoices", customers: "Customers", approvals: "Approvals",
    audit: "Audit log", connect: "Connect AI", playground: "Playground", intake: "Intake",
    collections: "Collections", settings: "Settings", newInvoice: "New invoice",
    search: "Search or jump to…", demoMode: "Demo mode — seeded sample data, resets periodically. Nothing here is a real charge.",
    agentActivity: "Agent activity", needsAttention: "Needs attention", revenueMonth: "Revenue this month",
    outstanding: "Outstanding", overdue: "Overdue", avgDays: "Avg days to pay", aiFeed: "AI activity",
    forecast: "Cash-flow forecast", killSwitchOn: "Agents suspended (kill switch on)",
    dashboard: "Dashboard", pricing: "Pricing", signIn: "Sign in", tryDemo: "Try the live demo",
    getStarted: "Get started", status: "Status", paid: "Paid", draft: "Draft", sent: "Sent", void: "Void",
    approve: "Approve", reject: "Reject", language: "اردو",
  },
  ur: {
    overview: "جائزہ", invoices: "انوائسز", customers: "گاہک", approvals: "منظوریاں",
    audit: "آڈٹ لاگ", connect: "AI جوڑیں", playground: "پلے گراؤنڈ", intake: "درآمد",
    collections: "وصولی", settings: "ترتیبات", newInvoice: "نئی انوائس",
    search: "تلاش کریں…", demoMode: "ڈیمو موڈ — نمونہ ڈیٹا، وقتاً فوقتاً ری سیٹ ہوتا ہے۔ یہاں کوئی اصل چارج نہیں۔",
    agentActivity: "ایجنٹ سرگرمی", needsAttention: "توجہ درکار", revenueMonth: "اس مہینے کی آمدن",
    outstanding: "واجب الادا", overdue: "تاخیر شدہ", avgDays: "ادائیگی کے اوسط دن", aiFeed: "AI سرگرمی",
    forecast: "نقد بہاؤ کی پیش گوئی", killSwitchOn: "ایجنٹس معطل (کل سوئچ آن)",
    dashboard: "ڈیش بورڈ", pricing: "قیمتیں", signIn: "سائن ان", tryDemo: "لائیو ڈیمو آزمائیں",
    getStarted: "شروع کریں", status: "حالت", paid: "ادا شدہ", draft: "مسودہ", sent: "بھیجی گئی", void: "منسوخ",
    approve: "منظور", reject: "مسترد", language: "English",
  },
} as const;
export type DictKey = keyof typeof dict.en;
export function t(lang: Lang, key: DictKey): string { return dict[lang][key] ?? dict.en[key]; }
