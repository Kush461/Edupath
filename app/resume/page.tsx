"use client";
import { useState } from "react";
import { FileSearch, FileSignature } from "lucide-react";
import ResumeAnalyzer from "@/components/ResumeAnalyzer";
import ResumeBuilder from "@/components/ResumeBuilder";
import { SpringTabs } from "@/components/SpringTabs";

export default function ResumePage() {
  const [tab, setTab] = useState<"Analyze" | "Build">("Analyze");

  return (
    <div className="space-y-6">
      <div className="print:hidden">
        <SpringTabs
          layoutId="resume-tab-pill"
          ariaLabel="Resume Studio sections"
          value={tab}
          onChange={setTab}
          options={[
            { id: "Analyze", label: "Analyze PDF", icon: <FileSearch size={15} /> },
            { id: "Build", label: "Build Resume", icon: <FileSignature size={15} /> },
          ]}
        />
      </div>

      {tab === "Analyze" ? <ResumeAnalyzer /> : <ResumeBuilder />}
    </div>
  );
}
