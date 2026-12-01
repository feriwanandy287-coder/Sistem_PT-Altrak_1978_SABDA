"use client";

import { useState, useRef, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import {
  Save,
  FileText,
  FileEdit,
  Printer,
  ArrowLeft,
  Plus,
  Trash2,
  ChevronRight,
  ChevronLeft,
  Building2,
  FileCode,
  Users2,
  Briefcase,
  RefreshCw,
  Edit3
} from "lucide-react";
import { useTheme } from "next-themes";
import { useUIStore } from "@/store/uiStore";
import Link from "next/link";
import Image from "next/image";
import { apiClient } from "@/lib/api-client";
import { useToast } from "@/context/ToastContext";
import CustomerProfileDetailEdit from "@/features/customer-profile/components/CustomerProfileDetailEdit";
import CustomerProfileDetailView from "@/features/customer-profile/components/CustomerProfileDetailView";
import { DecisionMaker, Equipment, Affiliation, CustomerProfileForm } from "@/features/customer-profile/types";

function CustomerProfileDetailsContent() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const { toast } = useToast();
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const mode = searchParams.get("mode") === "edit" ? "edit" : "view";


  const [mounted, setMounted] = useState(false);
  const [isLoading, setIsLoading] = useState(true);
  const [error, setError] = useState<string | null>(null);

  const handlePrint = () => {
    import("@/features/customer-profile/lib/print").then(({ printElement }) => {
      try {
        printElement("document-preview-content");
      } catch (e) {
        window.print();
      }
    }).catch(() => {
      window.print();
    });
  };

  const handleExportWord = () => {
    import("@/features/customer-profile/lib/print").then(({ exportToWord }) => {
      try {
        exportToWord("document-preview-content", 'Customer_Profile.doc', toast);
      } catch (e) {
        toast("Word export failed", "error");
      }
    }).catch(() => {
      toast("Word export failed", "error");
    });
  };
  {/* Left Panel: Form Input (Synchronized with Create) */ }
  <div className={leftPanelClass}>
    <CustomerProfileDetailEdit
      formData={formData}
      handleInputChange={handleInputChange}
      handleNatureChange={handleNatureChange}
      decisionMakers={decisionMakers}
      updateDecisionMaker={updateDecisionMaker}
      altrakEquipment={altrakEquipment}
      otherEquipment={otherEquipment}
      updateEquipment={updateEquipment}
      addEquipmentRow={addEquipmentRow}
      affiliations={affiliations}
      updateAffiliation={updateAffiliation}
      addAffiliationRow={addAffiliationRow}
      handleSubmit={handleSubmit}
      isSaving={isSaving}
      progress={progress}
      theme={theme}
      backLinkClass={backLinkClass}
      isSaved={isSaved}
      addDecisionMaker={() => setDecisionMakers([...decisionMakers, { name: "", position: "", hpEmail: "", level: "" }])}
    />
  </div>

  {/* Right Panel: A4 Live Preview (Synchronized with Create) */ }
  <CustomerProfileDetailView
    mode={mode}
    activePreviewPage={activePreviewPage}
    setActivePreviewPage={setActivePreviewPage}
    formData={formData}
    decisionMakers={decisionMakers}
    altrakEquipment={altrakEquipment}
    otherEquipment={otherEquipment}
    affiliations={affiliations}
    isSaved={isSaved}
    handleExportWord={handleExportWord}
    handlePrint={handlePrint}
    router={router}
  />
  {
    ['brand', 'model', 'machineSN', 'engineModel', 'engineSN', 'delDate'].map((field) => (
      <div key={field} className="space-y-1 group">
        <label htmlFor={`detail-altrak-${idx}-${field}`} className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1 group-focus-within:text-orange-500 transition-colors">
          {field.replace(/([A-Z])/g, ' $1').trim()}
        </label>
        <input
          id={`detail-altrak-${idx}-${field}`}
          name={`detail-altrak-${idx}-${field}`}
          placeholder={field === 'delDate' ? 'YYYY-MM-DD' : 'Enter value...'}
          value={(eq as any)[field]}
          onChange={(e) => updateEquipment('altrak', idx, field as any, e.target.value)}
          className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-orange-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-orange-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-300 focus:border-orange-500/30 shadow-inner'
            }`}
        />
      </div>
    ))
  }
                    </div >
                  ))
}
                </div >

  {/* Other Equipment */ }
  < div className = "flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-4 pt-6" >
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-slate-500/10 text-slate-500 flex items-center justify-center shadow-sm">
                      <FileCode size={20} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest opacity-80">List of Other Equipment</h3>
                  </div>
                  <button onClick={() => addEquipmentRow('other')} className={`p-2 rounded-xl transition-all shadow-sm ${theme === 'dark' ? 'bg-white/5 hover:bg-white/10 text-slate-400' : 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-600'
                    }`}>
                    <Plus size={18} />
                  </button>
                </div >
  <div className="space-y-4">
    {otherEquipment.map((eq, idx) => (
      <div key={idx} className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-5 rounded-2xl border shadow-sm ${theme === 'dark' ? 'bg-white/[0.02] border-white/5' : 'bg-white border-slate-200'
        }`}>
        {['brand', 'model', 'machineSN', 'engineModel', 'engineSN', 'delDate'].map((field) => (
          <div key={field} className="space-y-1 group">
            <label htmlFor={`detail-other-${idx}-${field}`} className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1 group-focus-within:text-slate-600 dark:group-focus-within:text-slate-300 transition-colors">
              {field.replace(/([A-Z])/g, ' $1').trim()}
            </label>
            <input
              id={`detail-other-${idx}-${field}`}
              name={`detail-other-${idx}-${field}`}
              placeholder={field === 'delDate' ? 'YYYY-MM-DD' : 'Enter value...'}
              value={(eq as any)[field]}
              onChange={(e) => updateEquipment('other', idx, field as any, e.target.value)}
              className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-slate-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-slate-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-300 focus:border-slate-500/30 shadow-inner'
                }`}
            ""
            export default function CustomerProfileDetailsContent() {
              const {resolvedTheme} = useTheme();
            const theme = resolvedTheme || "light";
            const {toast} = useToast();
              const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
            const router = useRouter();
            const searchParams = useSearchParams();
            const id = searchParams.get("id");
            const mode = searchParams.get("mode") === "edit" ? "edit" : "view";

            const [mounted, setMounted] = useState(false);
            const [isLoading, setIsLoading] = useState(false);
            const [error, setError] = useState<string | null>(null);

            const [formData, setFormData] = useState<CustomerProfileForm>({
              customerName: "",
              billingAddress: "",
              billingCity: "",
              telephone: "",
              fax: "",
              purchasingEmail: "",
              financeEmail: "",
              deliveryAddress: "",
              deliveryCity: "",
              npwp: "",
              wapu: "No",
              otherNatureOfBusiness: "",
              natureOfBusiness: [],
              parentCompany: "",
              });

              const [decisionMakers, setDecisionMakers] = useState<DecisionMaker[]>([]);
              const [altrakEquipment, setAltrakEquipment] = useState<Equipment[]>([]);
              const [otherEquipment, setOtherEquipment] = useState<Equipment[]>([]);
              const [affiliations, setAffiliations] = useState<Affiliation[]>([]);

              const [isSaving, setIsSaving] = useState(false);
              const [isSaved, setIsSaved] = useState(false);
              const [progress, setProgress] = useState(0);
              const [activePreviewPage, setActivePreviewPage] = useState(1);

              useEffect(() => {
                setMounted(true);
              }, []);

              useEffect(() => {
                async function load() {
                  if (!id) return;
                  setIsLoading(true);
                  try {
                    const res = await apiClient.get(`/customer-profile/${id}`);
                    if (res && res.data) {
                      setFormData(res.data);
                      setDecisionMakers(res.data.decisionMakers || []);
                      setAltrakEquipment(res.data.altrakEquipment || []);
                      setOtherEquipment(res.data.otherEquipment || []);
                      setAffiliations(res.data.affiliations || []);
                    }
                  } catch (e: any) {
                    setError(e?.message || "Gagal memuat data");
                  } finally {
                    setIsLoading(false);
                  }
                }
                load();
              }, [id]);

              useEffect(() => {
                const fields = [
              formData.customerName,
              formData.billingAddress,
              formData.billingCity,
              formData.telephone,
              ];
                const filled = fields.filter((f) => f && f.toString().trim() !== "").length;
              setProgress(Math.floor((filled / fields.length) * 100));
              }, [formData]);

              const handleInputChange = (e: any) => {
                const {name, value} = e.target;
                setFormData((prev: any) => ({...prev, [name]: value }));
              };

              const handleNatureChange = (opt: string) => {
                setFormData((prev: any) => {
                  const arr = new Set(prev.natureOfBusiness || []);
                  if (arr.has(opt)) arr.delete(opt);
                  else arr.add(opt);
                  return { ...prev, natureOfBusiness: Array.from(arr) };
                });
              };

              const updateDecisionMaker = (i: number, f: string, v: string) => {
                setDecisionMakers((prev) => prev.map((d, idx) => (idx === i ? { ...d, [f]: v } : d)));
              };

              const updateEquipment = (t: "altrak" | "other", i: number, f: string, v: string) => {
                const setter = t === "altrak" ? setAltrakEquipment : setOtherEquipment;
                setter((prev) => prev.map((it, idx) => (idx === i ? {...it, [f]: v } : it)));
              };

              const addEquipmentRow = (t: "altrak" | "other") => {
                const newRow: Equipment = {brand: "", model: "", machineSN: "", engineModel: "", engineSN: "", delDate: "" };
                if (t === "altrak") setAltrakEquipment((p) => [...p, newRow]);
                else setOtherEquipment((p) => [...p, newRow]);
              };

              const addAffiliationRow = () => setAffiliations((p) => [...p, {name: "", address: "" }]);
              const updateAffiliation = (i: number, f: string, v: string) => setAffiliations((prev) => prev.map((a, idx) => (idx === i ? {...a, [f]: v } : a)));

              const handleSubmit = async () => {
                setIsSaving(true);
              try {
                await apiClient.post(`/customer-profile/${id || "create"}`, { ...formData, decisionMakers, altrakEquipment, otherEquipment, affiliations });
              setIsSaved(true);
              toast("Profil tersimpan", "success");
                } catch (e: any) {
                toast(e?.message || "Gagal menyimpan", "error");
                } finally {
                setIsSaving(false);
                }
              };

              const handlePrint = () => {
                import("@/features/customer-profile/lib/print").then(({ printElement }) => printElement("document-preview-content")).catch(() => window.print());
              };

              const handleExportWord = () => {
                import("@/features/customer-profile/lib/print").then(({ exportToWord }) => exportToWord("document-preview-content", `Customer_Profile_${id || "new"}.doc`, toast)).catch(() => toast("Word export failed", "error"));
              };

              const backLinkClass = "flex items-center px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all";

              return (
              <div className="min-h-screen flex bg-slate-50 dark:bg-slate-900">
                <Sidebar collapsed={isSidebarCollapsed} />
                <div className="flex-1">
                  <Navbar />
                  <main className="p-6">
                    {error && <div className="mb-4 text-red-600 font-bold">{error}</div>}
                    <div className="flex gap-6">
                      <div className={`${mode === 'view' ? 'w-full' : 'w-full lg:w-5/12 xl:w-45%'}`}>
                        <CustomerProfileDetailEdit
                          formData={formData}
                          handleInputChange={handleInputChange}
                          handleNatureChange={handleNatureChange}
                          decisionMakers={decisionMakers}
                          updateDecisionMaker={updateDecisionMaker}
                          altrakEquipment={altrakEquipment}
                          otherEquipment={otherEquipment}
                          updateEquipment={updateEquipment}
                          addEquipmentRow={addEquipmentRow}
                          affiliations={affiliations}
                          updateAffiliation={updateAffiliation}
                          addAffiliationRow={addAffiliationRow}
                          handleSubmit={handleSubmit}
                          isSaving={isSaving}
                          progress={progress}
                          theme={theme}
                          backLinkClass={backLinkClass}
                          isSaved={isSaved}
                          addDecisionMaker={() => setDecisionMakers([...decisionMakers, { name: "", position: "", hpEmail: "", level: "" }])}
                        />
                      </div>

                      <CustomerProfileDetailView
                        mode={mode}
                        activePreviewPage={activePreviewPage}
                        setActivePreviewPage={setActivePreviewPage}
                        formData={formData}
                        decisionMakers={decisionMakers}
                        altrakEquipment={altrakEquipment}
                        otherEquipment={otherEquipment}
                        affiliations={affiliations}
                        isSaved={isSaved}
                        handleExportWord={handleExportWord}
                        handlePrint={handlePrint}
                        router={router}
                      />
                    </div>
                  </main>
                </div>
              </div>
              );
            }
            </tbody>
