"use client";

import { useEffect, useState, useCallback } from "react";
import { toast } from "sonner";
import Image from "next/image";
import {
  FaBuilding,
  FaCheck,
  FaXmark,
  FaArrowUpRightFromSquare,
  FaCircleCheck,
  FaTriangleExclamation,
  FaRotateLeft,
} from "react-icons/fa6";
import type { Company } from "@/lib/types";

type CompanyRow = Company & { owner_email: string | null };

type StatusFilter = "pending" | "verified" | "rejected" | "all";

const FREE_EMAIL_DOMAINS = new Set([
  "gmail.com", "yahoo.com", "outlook.com", "hotmail.com", "icloud.com",
  "aol.com", "protonmail.com", "yandex.com", "zoho.com", "live.com", "msn.com",
]);

function domainFromUrl(url: string | null): string | null {
  if (!url) return null;
  try {
    const withProtocol = /^https?:\/\//i.test(url) ? url : `https://${url}`;
    return new URL(withProtocol).hostname.replace(/^www\./i, "").toLowerCase();
  } catch {
    return null;
  }
}

function domainFromEmail(email: string | null): string | null {
  if (!email || !email.includes("@")) return null;
  return email.split("@")[1].toLowerCase();
}

function timeAgo(dateStr: string) {
  const diff = Date.now() - new Date(dateStr).getTime();
  const days = Math.floor(diff / 86400000);
  if (days === 0) return "Today";
  if (days === 1) return "Yesterday";
  if (days < 30) return `${days}d ago`;
  return new Date(dateStr).toLocaleDateString("en-GB", { day: "numeric", month: "short", year: "numeric" });
}

function EmailSignal({ company }: { company: CompanyRow }) {
  const siteDomain = domainFromUrl(company.website);
  const emailDomain = domainFromEmail(company.owner_email);

  if (siteDomain && emailDomain && siteDomain === emailDomain) {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-satoshi font-semibold px-2 py-0.5 rounded-full text-successGreen bg-successGreen/10">
        <FaCircleCheck className="w-2.5 h-2.5" /> Email matches website
      </span>
    );
  }
  if (emailDomain && FREE_EMAIL_DOMAINS.has(emailDomain)) {
    return (
      <span className="inline-flex items-center gap-1 text-[10px] font-satoshi font-semibold px-2 py-0.5 rounded-full text-amber-600 bg-amber-50">
        <FaTriangleExclamation className="w-2.5 h-2.5" /> Personal email
      </span>
    );
  }
  return null;
}

function CompanyRowItem({
  company,
  onDecide,
}: {
  company: CompanyRow;
  onDecide: (id: string, status: "verified" | "rejected" | "pending") => void;
}) {
  const [busy, setBusy] = useState(false);

  const act = async (status: "verified" | "rejected" | "pending") => {
    setBusy(true);
    try {
      const res = await fetch(`/api/admin/companies/${company.id}`, {
        method: "PATCH",
        headers: { "Content-Type": "application/json" },
        body: JSON.stringify({ verification_status: status }),
      });
      const data = await res.json();
      if (!res.ok) throw new Error(data.error || "Failed to update company");
      onDecide(company.id, status);
      toast.success(
        status === "verified" ? "Company verified" : status === "rejected" ? "Company rejected" : "Reset to pending"
      );
    } catch (err) {
      toast.error(err instanceof Error ? err.message : "Something went wrong");
    } finally {
      setBusy(false);
    }
  };

  return (
    <div className="bg-white dark:bg-surface-raised rounded-xl border border-grey4/50 dark:border-line p-4">
      <div className="flex items-start gap-4">
        <div className="w-11 h-11 rounded-xl overflow-hidden bg-lightPurple dark:bg-[#241d38] flex items-center justify-center shrink-0">
          {company.logo_url ? (
            <Image src={company.logo_url} alt={company.name} width={44} height={44} className="object-cover w-full h-full" />
          ) : (
            <FaBuilding className="w-4 h-4 text-mainPurple dark:text-[#b9a4f7]" />
          )}
        </div>

        <div className="flex-1 min-w-0">
          <div className="flex items-center gap-2 flex-wrap">
            <p className="font-satoshi font-bold text-sm text-grey1 dark:text-content truncate">{company.name}</p>
            <EmailSignal company={company} />
          </div>
          <p className="font-openSans text-xs text-grey3 dark:text-content-subtle mt-0.5">
            {[company.industry, company.size && `${company.size} employees`, company.location].filter(Boolean).join(" · ") || "No details provided"}
          </p>
          <div className="flex items-center gap-3 mt-1.5 flex-wrap text-xs font-openSans text-grey3 dark:text-content-subtle">
            {company.owner_email && <span>{company.owner_email}</span>}
            {company.website && (
              <a
                href={/^https?:\/\//i.test(company.website) ? company.website : `https://${company.website}`}
                target="_blank"
                rel="noopener noreferrer"
                className="inline-flex items-center gap-1 text-mainPurple dark:text-[#b9a4f7] hover:underline"
              >
                {company.website} <FaArrowUpRightFromSquare className="w-2.5 h-2.5" />
              </a>
            )}
            {company.registration_number && <span>RC: {company.registration_number}</span>}
            <span>{timeAgo(company.created_at)}</span>
          </div>
        </div>

        <div className="flex items-center gap-2 shrink-0">
          {company.verification_status === "pending" && (
            <>
              <button
                onClick={() => act("verified")}
                disabled={busy}
                className="flex items-center gap-1.5 px-3 py-2 bg-successGreen text-white rounded-lg font-satoshi font-semibold text-xs hover:opacity-90 disabled:opacity-50 transition-opacity"
              >
                <FaCheck className="w-3 h-3" /> Verify
              </button>
              <button
                onClick={() => act("rejected")}
                disabled={busy}
                className="flex items-center gap-1.5 px-3 py-2 border border-grey4 dark:border-line text-grey2 dark:text-content-muted rounded-lg font-satoshi font-semibold text-xs hover:bg-grey5 dark:hover:bg-white/[0.06] disabled:opacity-50 transition-colors"
              >
                <FaXmark className="w-3 h-3" /> Reject
              </button>
            </>
          )}
          {company.verification_status !== "pending" && (
            <button
              onClick={() => act("pending")}
              disabled={busy}
              title="Reset to pending"
              className="flex items-center gap-1.5 px-3 py-2 border border-grey4 dark:border-line text-grey2 dark:text-content-muted rounded-lg font-satoshi font-semibold text-xs hover:bg-grey5 dark:hover:bg-white/[0.06] disabled:opacity-50 transition-colors"
            >
              <FaRotateLeft className="w-3 h-3" /> Reset
            </button>
          )}
        </div>
      </div>
    </div>
  );
}

export default function CompanyVerification() {
  const [companies, setCompanies] = useState<CompanyRow[]>([]);
  const [loading, setLoading] = useState(true);
  const [filter, setFilter] = useState<StatusFilter>("pending");

  const load = useCallback(async () => {
    setLoading(true);
    try {
      const res = await fetch("/api/admin/companies");
      const data = await res.json();
      setCompanies(data.companies ?? []);
    } catch {
      toast.error("Failed to load companies");
    } finally {
      setLoading(false);
    }
  }, []);

  useEffect(() => {
    load();
  }, [load]);

  const handleDecide = (id: string, status: "verified" | "rejected" | "pending") => {
    setCompanies((prev) =>
      prev.map((c) => (c.id === id ? { ...c, verification_status: status, is_verified: status === "verified" } : c))
    );
  };

  const counts = {
    pending: companies.filter((c) => c.verification_status === "pending").length,
    verified: companies.filter((c) => c.verification_status === "verified").length,
    rejected: companies.filter((c) => c.verification_status === "rejected").length,
    all: companies.length,
  };

  const filtered = filter === "all" ? companies : companies.filter((c) => c.verification_status === filter);

  const tabs: { key: StatusFilter; label: string }[] = [
    { key: "pending", label: `Pending (${counts.pending})` },
    { key: "verified", label: `Verified (${counts.verified})` },
    { key: "rejected", label: `Rejected (${counts.rejected})` },
    { key: "all", label: `All (${counts.all})` },
  ];

  return (
    <div>
      <div className="mb-6">
        <h1 className="font-satoshi font-black text-3xl text-grey1 dark:text-content">Company Verification</h1>
        <p className="font-openSans text-sm text-grey3 dark:text-content-subtle mt-1">
          Review companies that created their own hiring profile before they post jobs.
        </p>
      </div>

      <div className="flex gap-1 bg-white dark:bg-surface-raised border border-grey4/50 dark:border-line rounded-xl p-1.5 mb-5 overflow-x-auto w-fit">
        {tabs.map((tab) => (
          <button
            key={tab.key}
            onClick={() => setFilter(tab.key)}
            className={`px-3 py-1.5 rounded-lg font-satoshi font-semibold text-xs transition-all whitespace-nowrap ${
              filter === tab.key
                ? "bg-mainPurple text-white"
                : "text-grey3 dark:text-content-subtle hover:text-grey1 dark:hover:text-content hover:bg-grey5 dark:hover:bg-white/[0.06]"
            }`}
          >
            {tab.label}
          </button>
        ))}
      </div>

      {loading ? (
        <div className="flex items-center justify-center py-24">
          <div className="w-7 h-7 border-[3px] border-mainPurple border-t-transparent rounded-full animate-spin" />
        </div>
      ) : filtered.length === 0 ? (
        <div className="bg-white dark:bg-surface-raised rounded-2xl border border-grey4/50 dark:border-line py-20 flex flex-col items-center gap-4">
          <div className="w-14 h-14 rounded-2xl bg-lightPurple dark:bg-[#241d38] flex items-center justify-center">
            <FaBuilding className="w-6 h-6 text-mainPurple dark:text-[#b9a4f7]" />
          </div>
          <p className="font-satoshi font-bold text-lg text-grey1 dark:text-content">Nothing here</p>
          <p className="font-openSans text-sm text-grey3 dark:text-content-subtle text-center max-w-xs">
            {filter === "pending" ? "No companies waiting on review." : `No ${filter === "all" ? "" : filter} companies yet.`}
          </p>
        </div>
      ) : (
        <div className="space-y-3">
          {filtered.map((company) => (
            <CompanyRowItem key={company.id} company={company} onDecide={handleDecide} />
          ))}
        </div>
      )}
    </div>
  );
}
