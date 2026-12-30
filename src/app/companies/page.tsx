import type { Metadata } from "next";
import { redirect } from "next/navigation";
import { getAuthenticatedUser } from "@/lib/supabase/server";
import { loadCompaniesData } from "@/features/companies/queries";
import { loadCareersMonitors } from "@/features/monitors/queries";
import { CompaniesWorkspace } from "@/features/companies/components/companies-workspace";

export const dynamic = "force-dynamic";

export const metadata: Metadata = {
  title: "Companies",
  description:
    "Target employers, eligibility cutoffs, test patterns, hiring windows, and careers page monitor.",
};

export default async function CompaniesPage() {
  const user = await getAuthenticatedUser();
  if (!user) {
    redirect("/login");
  }

  const [companies, monitors] = await Promise.all([
    loadCompaniesData(user.id),
    loadCareersMonitors(user.id),
  ]);

  return <CompaniesWorkspace initialCompanies={companies} initialMonitors={monitors} />;
}
