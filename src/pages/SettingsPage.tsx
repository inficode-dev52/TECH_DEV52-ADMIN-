import { useState } from "react";
import SingleForm from "../components/forms/SingleForm";
import { PageHeader } from "../components/ui/basics";
import { Link } from "react-router-dom";
export default function SettingsPage() {
  const [tab, setTab] = useState("general"); const tabs: [string, string][] = [["general", "General"], ["contact", "Contact"], ["legal", "Legal pages"], ["seo", "SEO"], ["status", "Visibility"]];
  return (<><PageHeader title="Website settings" sub="Global settings stored in /siteSettings." />
    <div className="flex gap-1 overflow-x-auto mb-5 border-b border-slate-200 dark:border-slate-800" role="tablist">{tabs.map(([k, l]) => <button key={k} role="tab" aria-selected={tab === k} onClick={() => setTab(k)} className={`px-4 py-2.5 text-sm whitespace-nowrap border-b-2 -mb-px ${tab === k ? "border-brand text-brand font-medium" : "border-transparent text-slate-500"}`}>{l}</button>)}</div>
    <div className="max-w-3xl">
      {tab === "general" && <SingleForm path="siteSettings" title="General" fields={[{ key: "siteName", label: "Website name" }, { key: "logo", label: "Logo", type: "image" }, { key: "favicon", label: "Favicon", type: "image" }, { key: "description", label: "Website description", type: "textarea" }, { key: "footerDescription", label: "Footer text", type: "textarea" }, { key: "copyright", label: "Copyright text" }]} />}
      {tab === "contact" && <><SingleForm path="siteSettings" title="Contact details" fields={[{ key: "contactEmail", label: "Contact email", type: "email" }, { key: "contactPhone", label: "Contact number", type: "tel" }, { key: "address", label: "Address", type: "textarea" }]} /><p className="text-sm text-slate-500 mt-3">Social links and default links are managed in <Link className="text-brand" to="/social">Social links</Link>.</p></>}
      {tab === "legal" && <SingleForm path="siteSettings" title="Legal and informational pages" note="Plain text. Have legal text reviewed by a professional." fields={[{ key: "privacyPolicy", label: "Privacy Policy", type: "textarea" }, { key: "termsAndConditions", label: "Terms & Conditions", type: "textarea" }, { key: "contactUs", label: "Contact Us page text", type: "textarea" }]} />}
      {tab === "seo" && <SingleForm path="siteSettings" title="SEO metadata" fields={[{ key: "seoTitle", label: "Default SEO title" }, { key: "seoDescription", label: "Default SEO description", type: "textarea" }, { key: "seoKeywords", label: "Keywords", hint: "Comma separated" }]} />}
      {tab === "status" && <SingleForm path="siteSettings" title="Maintenance and visibility" note="Flags are stored for the student site. It must read them to take effect (see README)." fields={[{ key: "maintenanceMode", label: "Maintenance mode", type: "checkbox" }, { key: "maintenanceMessage", label: "Maintenance message", type: "textarea" }, { key: "siteHidden", label: "Hide website from the public", type: "checkbox" }]} />}
    </div></>);
}
