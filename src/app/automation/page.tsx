import type { Metadata } from "next";
import { AutomationList } from "@/components/automation/AutomationList";

export const metadata: Metadata = { title: "Automation" };

export default function AutomationPage() {
  return <AutomationList />;
}
