import { PageHead } from "@/components/ui";
import { PlaygroundClient } from "@/components/playground-client";
export const metadata = { title: "Agent playground" };
export default function PlaygroundPage() {
  return (<><PageHead title="Agent playground" sub="See exactly what your agent sees — tool name, arguments, result. Sandbox workspace." /><PlaygroundClient /></>);
}
