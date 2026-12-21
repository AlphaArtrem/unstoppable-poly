import type { Metadata } from "next";
import { notFound } from "next/navigation";
import { ProfilePage } from "@/components/people/ProfileView";

export const metadata: Metadata = { title: "Profile · Polymarket Terminal" };

export default async function Page({ params }: { params: Promise<{ wallet: string }> }) {
  const { wallet } = await params;
  if (!/^0x[0-9a-f]{40}$/i.test(wallet)) notFound();
  return <ProfilePage wallet={wallet} />;
}
