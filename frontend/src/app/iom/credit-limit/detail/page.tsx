// This file was converted to a client component for Next.js static export compatibility
"use client";

import { useState, useEffect, Suspense } from "react";
import { useRouter, useSearchParams } from "next/navigation";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { useTheme } from "next-themes";
import { useUIStore } from "@/store/uiStore";
import {
  Save,
  FileText,
  FileEdit,
  Printer,
  ArrowLeft,
  Plus,
  Trash2,
  ChevronRight,
  Briefcase,
  User,
  CreditCard,
  Target,
  RefreshCw,
  Clock,
  Download,
  CheckCircle2
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { apiClient } from "@/lib/api-client";
import { useToast } from "@/context/ToastContext";

interface UnitRow {
  model: string;
  qty: string;
  status: "running" | "standby";
}

function CreditLimitDetailContent() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const { toast } = useToast();
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const mode = searchParams.get("mode") === "edit" ? "edit" : "view";

  const [ref, setRef] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("draft");

  const [formData, setFormData] = useState({
    customerName: "",
    customerCode: "",
    subject: "Permohonan Credit Limit",
    requestedLimit: "",
    cc: "",
    groupPerusahaan: "",
    liniBisnis: "",
    signedBy: "DWI HANDOKO",
    signedTitle: "Branch Head",
  });

  const [altrakUnits, setAltrakUnits] = useState<UnitRow[]>([{ model: "", qty: "", status: "running" }]);
  const [otherUnits, setOtherUnits] = useState<UnitRow[]>([{ model: "", qty: "", status: "running" }]);

  const [potensiBisnis, setPotensiBisnis] = useState({
    spareparts: 0,
    filter: 0,
    valvoline: 0,
    lainLain: 0,
  });

  const [agingAR, setAgingAR] = useState({
    belumJT: 0,
    kurang1Bulan: 0,
    satuDuaBulan: 0,
    duaTigaBulan: 0,
    lebih3Bulan: 0,
  });

  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [mounted, setMounted] = useState(false);
  const [errors, setErrors] = useState<{ [key: string]: string }>({});

  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setIsSaved(false);
  }, [formData, altrakUnits, otherUnits, potensiBisnis, agingAR]);

  useEffect(() => {
    if (!id) return;

    const fetchDetail = async () => {
      setIsLoading(true);
      try {
        const res = await apiClient(`/api/iom/credit-limit/${id}`);
        if (res.ok) {
          const json = await res.json();
          const data = json.data;
          if (data) {
            setRef(data.ref || "");
            setDate(data.date || "");
            setStatus(data.status || "draft");
            setFormData({
              customerName: data.customer || "",
              customerCode: data.customer_code || "",
              subject: data.subject || "Permohonan Credit Limit",
              requestedLimit: data.requested_limit ? Number(data.requested_limit).toLocaleString('id-ID') : "",
              cc: data.cc || "",
              groupPerusahaan: data.company_group || "",
              liniBisnis: data.business_line || "",
              signedBy: data.signed_by || "DWI HANDOKO",
              signedTitle: data.signed_title || "Branch Head",
            });

            try {
              const altrakParsed = data.units_from_altrak ? JSON.parse(data.units_from_altrak) : [];
              setAltrakUnits(altrakParsed.length > 0 ? altrakParsed : [{ model: "", qty: "", status: "running" }]);
            } catch (e) {
              setAltrakUnits([{ model: "", qty: "", status: "running" }]);
            }

            try {
              const otherParsed = data.units_from_other ? JSON.parse(data.units_from_other) : [];
              setOtherUnits(otherParsed.length > 0 ? otherParsed : [{ model: "", qty: "", status: "running" }]);
            } catch (e) {
              setOtherUnits([{ model: "", qty: "", status: "running" }]);
            }

            setPotensiBisnis({
              spareparts: data.spareparts || 0,
              filter: data.filter_amount || 0,
              valvoline: data.valvoline || 0,
              lainLain: data.others || 0,
            });

            setAgingAR({
              belumJT: data.aging_not_due || 0,
              kurang1Bulan: data.aging_1_month || 0,
              satuDuaBulan: data.aging_2_months || 0,
              duaTigaBulan: data.aging_3_months || 0,
              lebih3Bulan: data.aging_over_3 || 0,
            });
          }
        } else {
          console.error("Failed to load credit limit data:", res.statusText);
        }
      } catch (error) {
        console.error("Error fetching detail:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDetail();
  }, [id]);

  const calculateProgress = () => {
    let filled = 0;
    const total = 8;
    if (formData.customerName) filled++;
    if (formData.customerCode) filled++;
    if (formData.requestedLimit) filled++;
    if (formData.groupPerusahaan) filled++;
    if (formData.liniBisnis) filled++;
    if (altrakUnits.some(u => u.model)) filled++;
    if (Object.values(potensiBisnis).some(v => v > 0)) filled++;
    if (Object.values(agingAR).some(v => v > 0)) filled++;
    return Math.round((filled / total) * 100);
  };
  const progress = calculateProgress();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (mode === "view") return;
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
    if (errors[name]) {
      setErrors(prev => {
        const newErrors = { ...prev };
        delete newErrors[name];
        return newErrors;
      });
    }
  };

  const updatePotensi = (field: keyof typeof potensiBisnis, value: string) => {
    if (mode === "view") return;
    setPotensiBisnis(prev => ({ ...prev, [field]: parseFloat(value) || 0 }));
  };

  const updateAging = (field: keyof typeof agingAR, value: string) => {
    if (mode === "view") return;
    setAgingAR(prev => ({ ...prev, [field]: parseFloat(value) || 0 }));
  };

  const addUnitRow = (type: 'altrak' | 'other') => {
    if (mode === "view") return;
    const newRow: UnitRow = { model: "", qty: "", status: "running" };
    if (type === 'altrak') setAltrakUnits([...altrakUnits, newRow]);
    else setOtherUnits([...otherUnits, newRow]);
  };

  const updateUnit = (type: 'altrak' | 'other', index: number, field: keyof UnitRow, value: string) => {
    if (mode === "view") return;
    const list = type === 'altrak' ? [...altrakUnits] : [...otherUnits];
    (list[index] as any)[field] = value;
    if (type === 'altrak') setAltrakUnits(list);
    else setOtherUnits(list);
  };

  const handleSubmit = async () => {
    const newErrors: { [key: string]: string } = {};
    if (!formData.customerName.trim()) newErrors.customerName = "Customer Name is required";
    if (!formData.customerCode.trim()) newErrors.customerCode = "Customer Code is required";
    const limitVal = parseFloat(normalizeCurrencyValue(formData.requestedLimit)) || 0;
    if (limitVal <= 0) {
      newErrors.requestedLimit = "Requested Credit Limit must be a positive number greater than 0";
    }

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      const firstErrorField = Object.keys(newErrors)[0];
      const element = document.getElementsByName(firstErrorField)[0];
      if (element) {
        element.focus();
        element.scrollIntoView({ behavior: 'smooth', block: 'center' });
      }
      return;
    }

    setIsSaving(true);
    setErrors({});

    try {
      const payload = {
        customer: formData.customerName,
        customer_code: formData.customerCode,
        subject: formData.subject,
        requested_limit: parseFloat(formData.requestedLimit.replace(/\./g, '').replace(/,/g, '')) || 0,
        requested_limit_raw: formData.requestedLimit,
        cc: formData.cc,
        company_group: formData.groupPerusahaan,
        business_line: formData.liniBisnis,
        units_from_altrak: JSON.stringify(altrakUnits.filter(u => u.model)),
        units_from_other: JSON.stringify(otherUnits.filter(u => u.model)),
        spareparts: potensiBisnis.spareparts,
        filter_amount: potensiBisnis.filter,
        valvoline: potensiBisnis.valvoline,
        others: potensiBisnis.lainLain,
        aging_not_due: agingAR.belumJT,
        aging_1_month: agingAR.kurang1Bulan,
        aging_2_months: agingAR.satuDuaBulan,
        aging_3_months: agingAR.duaTigaBulan,
        aging_over_3: agingAR.lebih3Bulan,
        signed_by: formData.signedBy,
        signed_title: formData.signedTitle
      };

      const response = await apiClient(`/api/iom/credit-limit/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload)
      });

      if (response.ok) {
        setIsSaved(true);
        toast("Credit Limit Memo successfully updated", "success");
        setTimeout(() => {
          window.location.href = `/iom/credit-limit/detail?id=${id}&mode=view`;
        }, 1500);
      } else {
        const data = await response.json().catch(() => ({}));
        if (data.errors) {
          const backendErrors: { [key: string]: string } = {};
          Object.keys(data.errors).forEach(key => {
            if (key === 'customer') backendErrors.customerName = data.errors[key];
            else if (key === 'customer_code') backendErrors.customerCode = data.errors[key];
            else backendErrors[key] = data.errors[key];
          });
          setErrors(backendErrors);
          const firstKey = Object.keys(backendErrors)[0];
          const el = document.getElementsByName(firstKey)[0];
          if (el) el.scrollIntoView({ behavior: 'smooth', block: 'center' });
        } else {
          toast("Error: " + (data.message || "An unexpected error occurred while saving."), "error");
        }
      }
    } catch (error: any) {
      toast("Critical Error: " + (error.message || "Connection failed"), "error");
    } finally {
      setIsSaving(false);
    }
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportWord = () => {
    const content = document.getElementById("document-preview-content");
    if (!content) return;

    const clone = content.cloneNode(true) as HTMLElement;

    const tables = clone.querySelectorAll('table');
    tables.forEach(table => {
      table.setAttribute('border', '1');
      table.style.borderCollapse = 'collapse';
      table.style.width = '100%';
    });

    const cells = clone.querySelectorAll('td, th');
    cells.forEach(cell => {
      (cell as HTMLElement).style.padding = '4px';
    });

    const imgs = clone.querySelectorAll('img');
    imgs.forEach((img, idx) => {
      const originalImgs = content.querySelectorAll('img');
      const originalImg = originalImgs[idx] as HTMLImageElement;
      if (originalImg) {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = originalImg.naturalWidth || originalImg.width || 140;
          canvas.height = originalImg.naturalHeight || originalImg.height || 50;
          const ctx = canvas.getContext("2d");
          if (ctx) {
            ctx.drawImage(originalImg, 0, 0);
            img.src = canvas.toDataURL("image/png");
          }
        } catch (e) {
          console.error("Base64 conversion failed", e);
          img.src = window.location.origin + '/assets/img/sabda-logo.png';
        }
      } else {
        img.src = window.location.origin + '/assets/img/sabda-logo.png';
      }
      img.style.width = '140px';
      img.style.height = '50px';
    });

    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Credit Limit Memo</title></head><body>";
    const footer = "</body></html>";
    const sourceHTML = header + clone.innerHTML + footer;

    try {
      const blob = new Blob([sourceHTML], { type: "application/msword;charset=utf-8" });
      const url = window.URL.createObjectURL(blob);
      const fileDownload = document.createElement("a");
      document.body.appendChild(fileDownload);
      fileDownload.href = url;
      fileDownload.download = `Credit_Limit_Memo_${ref.replace(/\//g, '_')}.doc`;
      fileDownload.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(fileDownload);
      toast("Word export successful", "success");
    } catch (err: any) {
      console.error("Word export failed:", err);
      toast("Word export failed", "error");
    }
  };

  const totalPotensi = potensiBisnis.spareparts + potensiBisnis.filter + potensiBisnis.valvoline + potensiBisnis.lainLain;
  const totalAging = agingAR.belumJT + agingAR.kurang1Bulan + agingAR.satuDuaBulan + agingAR.duaTigaBulan + agingAR.lebih3Bulan;

  if (isLoading || !mounted) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-colors duration-500 ${theme === 'dark' ? 'bg-[#020617]' : 'bg-slate-50'
        }`}>
        <div className="flex flex-col items-center">
          <RefreshCw className="text-indigo-500 animate-spin w-12 h-12 mb-4" />
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Loading Document...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex relative font-inter overflow-hidden print:overflow-visible print:bg-white transition-colors duration-500 ${theme === "dark" ? "bg-[#020617] text-white" : "bg-slate-50 text-slate-900"
      }`}>
      <div className="print:hidden z-[60]">
        <Sidebar />
      </div>

      <div className={`flex-1 flex flex-col transition-all duration-500 min-h-screen relative overflow-hidden print:overflow-visible print:ml-0 print:w-full ${isSidebarCollapsed ? "sm:ml-20" : "sm:ml-72"
        }`}>
        <div className="sticky top-0 z-[40] print:hidden">
          <Navbar />
        </div>

        <main className="flex-1 flex overflow-hidden print:block print:overflow-visible print:w-full">
          {/* Left Panel: Input Form (Only visible in edit mode) */}
          <div className={`${mode === 'edit' ? 'w-full lg:w-5/12 xl:w-[45%] p-8 border-r' : 'w-0 hidden'
            } overflow-y-auto custom-scrollbar print:hidden transition-colors duration-500 ${theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-inner'
            }`}>
            <div className="flex flex-col space-y-8 max-w-2xl mx-auto">
              <div className="flex items-center justify-between">
                <Link href={`/iom/credit-limit/detail?id=${id}&mode=view`} className={`p-4 rounded-2xl transition-all active:scale-90 ${theme === 'dark' ? 'bg-white/5 text-slate-400 hover:bg-white/10' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}>
                  <ArrowLeft size={22} />
                </Link>

                <div className="flex items-center space-x-8">
                  <h2 className="text-2xl font-black tracking-tight uppercase text-slate-900 dark:text-white">Edit Credit Limit</h2>
                  <button
                    onClick={handleSubmit}
                    disabled={isSaving || isSaved}
                    className={`flex items-center px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl active:scale-95 disabled:opacity-50 ${isSaved
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-900 dark:bg-indigo-600 text-white hover:bg-black dark:hover:bg-indigo-500"
                      }`}
                  >
                    {isSaving ? (
                      <RefreshCw size={18} className="mr-3 animate-spin" />
                    ) : isSaved ? (
                      <CheckCircle2 size={18} className="mr-3" />
                    ) : (
                      <Save size={18} className="mr-3 text-indigo-400 dark:text-white" />
                    )}
                    {isSaving ? "Syncing..." : isSaved ? "Saved" : "Save Changes"}
                  </button>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-4">
                <div className="flex justify-between items-end mb-2">
                  <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">Draft Completion</span>
                  <span className="text-[10px] font-black text-indigo-500">{progress}%</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-white/5 rounded-full h-1.5 overflow-hidden flex">
                  <div
                    className="bg-indigo-500 h-full transition-all duration-1000 ease-out relative"
                    style={{ width: `${progress}%` }}
                  >
                    <div className="absolute top-0 right-0 bottom-0 left-0 bg-white/20 animate-pulse"></div>
                  </div>
                </div>
              </div>

              <div className="space-y-10 pb-20">
                {/* Basic Document Info */}
                <section className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                  <div className="flex items-center space-x-3 border-b border-slate-100 dark:border-white/5 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center shadow-sm">
                      <FileText size={20} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Header Information</h3>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">To (Default)</label>
                      <input disabled value="Credit Analyst" className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold opacity-50 ${theme === 'dark' ? 'bg-white/5 border-white/5' : 'bg-slate-50 border-slate-100'
                        }`} />
                    </div>
                    <div className="space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">From (Default)</label>
                      <input disabled value="PT. Altrak 1978 - Banjarmasin" className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold opacity-50 ${theme === 'dark' ? 'bg-white/5 border-white/5' : 'bg-slate-50 border-slate-100'
                        }`} />
                    </div>
                    <div className="col-span-2 space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-indigo-500 transition-colors">Subject</label>
                      <input
                        name="subject"
                        value={formData.subject}
                        onChange={handleInputChange}
                        placeholder="e.g. Permohonan Credit Limit"
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-indigo-500/10 ${theme === 'dark'
                            ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-indigo-500/30'
                            : 'bg-slate-50 border-slate-100 text-slate-700 placeholder:text-slate-300 focus:border-indigo-500/20'
                          }`}
                      />
                    </div>
                    <div className="col-span-2 space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-indigo-500 transition-colors">Cc Recipients</label>
                      <input
                        name="cc"
                        value={formData.cc}
                        onChange={handleInputChange}
                        placeholder="e.g. Finance Manager, Sales Lead"
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-indigo-500/10 ${theme === 'dark'
                            ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-indigo-500/30'
                            : 'bg-slate-50 border-slate-100 text-slate-700 placeholder:text-slate-300 focus:border-indigo-500/20'
                          }`}
                      />
                    </div>
                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-indigo-500 transition-colors">Signed By</label>
                      <input
                        name="signedBy"
                        value={formData.signedBy}
                        onChange={handleInputChange}
                        placeholder="e.g. DWI HANDOKO"
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-indigo-500/10 ${theme === 'dark'
                            ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-indigo-500/30'
                            : 'bg-slate-50 border-slate-100 text-slate-700 placeholder:text-slate-300 focus:border-indigo-500/20'
                          }`}
                      />
                    </div>
                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-indigo-500 transition-colors">Signed Title</label>
                      <input
                        name="signedTitle"
                        value={formData.signedTitle}
                        onChange={handleInputChange}
                        placeholder="e.g. Branch Head"
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-indigo-500/10 ${theme === 'dark'
                            ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-indigo-500/30'
                            : 'bg-slate-50 border-slate-100 text-slate-700 placeholder:text-slate-300 focus:border-indigo-500/20'
                          }`}
                      />
                    </div>
                  </div>
                </section>

                {/* Customer Details */}
                <section className="space-y-6">
                  <div className="flex items-center space-x-3 border-b border-slate-100 dark:border-white/5 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shadow-sm">
                      <User size={20} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Customer Details</h3>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="col-span-2 space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">
                        Customer Name / Entity <span className="text-rose-500">*</span>
                      </label>
                      <input
                        name="customerName"
                        value={formData.customerName}
                        onChange={handleInputChange}
                        placeholder="Enter full legal name..."
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 ${errors.customerName
                            ? 'border-rose-500 ring-4 ring-rose-500/10'
                            : 'focus:ring-blue-500/10'
                          } ${theme === 'dark'
                            ? `bg-white/5 ${errors.customerName ? 'border-rose-500/50' : 'border-white/5'} text-white placeholder:text-slate-600 focus:border-blue-500/30`
                            : `bg-slate-50 ${errors.customerName ? 'border-rose-500/50' : 'border-slate-100'} text-slate-700 placeholder:text-slate-300 focus:border-blue-500/20`
                          }`}
                      />
                      {errors.customerName && (
                        <p className="text-[10px] font-bold text-rose-500 mt-1 ml-1 animate-in fade-in slide-in-from-top-1">
                          {errors.customerName}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">
                        Customer Code <span className="text-rose-500">*</span>
                      </label>
                      <input
                        name="customerCode"
                        value={formData.customerCode}
                        onChange={handleInputChange}
                        placeholder="e.g. 39S00175"
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 ${errors.customerCode
                            ? 'border-rose-500 ring-4 ring-rose-500/10'
                            : 'focus:ring-blue-500/10'
                          } ${theme === 'dark'
                            ? `bg-white/5 ${errors.customerCode ? 'border-rose-500/50' : 'border-white/5'} text-white placeholder:text-slate-600 focus:border-blue-500/30`
                            : `bg-slate-50 ${errors.customerCode ? 'border-rose-500/50' : 'border-slate-100'} text-slate-700 placeholder:text-slate-300 focus:border-blue-500/20`
                          }`}
                      />
                      {errors.customerCode && (
                        <p className="text-[10px] font-bold text-rose-500 mt-1 ml-1 animate-in fade-in slide-in-from-top-1">
                          {errors.customerCode}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">
                        Requested Limit (Rp) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        name="requestedLimit"
                        value={formData.requestedLimit}
                        onChange={handleInputChange}
                        placeholder="e.g. 10.000.000"
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 ${errors.requestedLimit
                            ? 'border-rose-500 ring-4 ring-rose-500/10'
                            : 'focus:ring-blue-500/10'
                          } ${theme === 'dark'
                            ? `bg-white/5 ${errors.requestedLimit ? 'border-rose-500/50' : 'border-white/5'} text-white placeholder:text-slate-600 focus:border-blue-500/30`
                            : `bg-slate-50 ${errors.requestedLimit ? 'border-rose-500/50' : 'border-slate-100'} text-slate-700 placeholder:text-slate-300 focus:border-blue-500/20`
                          }`}
                      />
                      {errors.requestedLimit && (
                        <p className="text-[10px] font-bold text-rose-500 mt-1 ml-1 animate-in fade-in slide-in-from-top-1">
                          {errors.requestedLimit}
                        </p>
                      )}
                    </div>
                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">Company Group</label>
                      <input
                        name="groupPerusahaan"
                        value={formData.groupPerusahaan}
                        onChange={handleInputChange}
                        placeholder="Group Name"
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-blue-500/10 ${theme === 'dark'
                            ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-blue-500/30'
                            : 'bg-slate-50 border-slate-100 text-slate-700 placeholder:text-slate-300 focus:border-blue-500/20'
                          }`}
                      />
                    </div>
                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">Business Line</label>
                      <input
                        name="liniBisnis"
                        value={formData.liniBisnis}
                        onChange={handleInputChange}
                        placeholder="e.g. Mining, Construction"
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-blue-500/10 ${theme === 'dark'
                            ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-blue-500/30'
                            : 'bg-slate-50 border-slate-100 text-slate-700 placeholder:text-slate-300 focus:border-blue-500/20'
                          }`}
                      />
                    </div>
                  </div>
                </section>

                {/* Units Owned Section */}
                <section className="space-y-6">
                  <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-4">
                    <div className="flex items-center space-x-3">
                      <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center shadow-sm">
                        <Briefcase size={20} />
                      </div>
                      <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Units Owned</h3>
                    </div>
                  </div>

                  {/* PT. Altrak 1978 Subsection */}
                  <div className="space-y-4">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-orange-500">Dibeli dari PT. Altrak 1978</h4>
                      <button onClick={() => addUnitRow('altrak')} className="px-3 py-1.5 bg-orange-500/10 text-orange-600 dark:text-orange-400 rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-orange-500 hover:text-white transition-all">+ Add Altrak Unit</button>
                    </div>
                    <div className="space-y-3">
                      {altrakUnits.map((unit, i) => (
                        <div key={i} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center animate-in fade-in zoom-in-95 duration-300">
                          <input
                            placeholder="Model Unit"
                            value={unit.model}
                            onChange={(e) => updateUnit('altrak', i, 'model', e.target.value)}
                            className={`md:col-span-2 px-4 py-3 border rounded-xl text-xs font-bold transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100'
                              }`}
                          />
                          <input
                            placeholder="Qty"
                            value={unit.qty}
                            onChange={(e) => updateUnit('altrak', i, 'qty', e.target.value)}
                            className={`px-4 py-3 border rounded-xl text-xs font-bold transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100'
                              }`}
                          />
                          <div className="flex items-center space-x-2">
                            <select
                              value={unit.status}
                              onChange={(e) => updateUnit('altrak', i, 'status', e.target.value as any)}
                              className={`flex-1 px-4 py-3 border rounded-xl text-xs font-bold transition-all ${theme === 'dark' ? 'bg-[#0f172a] border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                                }`}
                            >
                              <option value="running">Running</option>
                              <option value="standby">Standby</option>
                            </select>
                            <button onClick={() => setAltrakUnits(altrakUnits.filter((_, idx) => idx !== i))} className="p-2 text-slate-400 hover:text-rose-500 transition-colors">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Perusahaan Lain Subsection */}
                  <div className="space-y-4 pt-4 border-t border-slate-100 dark:border-white/5">
                    <div className="flex items-center justify-between">
                      <h4 className="text-[10px] font-black uppercase tracking-widest text-slate-400">Dibeli dari Perusahaan Lain</h4>
                      <button onClick={() => addUnitRow('other')} className="px-3 py-1.5 bg-slate-500/10 text-slate-600 dark:text-slate-400 rounded-lg text-[9px] font-black uppercase tracking-widest hover:bg-slate-500 hover:text-white transition-all">+ Add Other Unit</button>
                    </div>
                    <div className="space-y-3">
                      {otherUnits.map((unit, i) => (
                        <div key={i} className="grid grid-cols-1 md:grid-cols-4 gap-3 items-center animate-in fade-in zoom-in-95 duration-300">
                          <input
                            placeholder="Model Unit"
                            value={unit.model}
                            onChange={(e) => updateUnit('other', i, 'model', e.target.value)}
                            className={`md:col-span-2 px-4 py-3 border rounded-xl text-xs font-bold transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100'
                              }`}
                          />
                          <input
                            placeholder="Qty"
                            value={unit.qty}
                            onChange={(e) => updateUnit('other', i, 'qty', e.target.value)}
                            className={`px-4 py-3 border rounded-xl text-xs font-bold transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100'
                              }`}
                          />
                          <div className="flex items-center space-x-2">
                            <select
                              value={unit.status}
                              onChange={(e) => updateUnit('other', i, 'status', e.target.value as any)}
                              className={`flex-1 px-4 py-3 border rounded-xl text-xs font-bold transition-all ${theme === 'dark' ? 'bg-[#0f172a] border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                                }`}
                            >
                              <option value="running">Running</option>
                              <option value="standby">Standby</option>
                            </select>
                            <button onClick={() => setOtherUnits(otherUnits.filter((_, idx) => idx !== i))} className="p-2 text-slate-400 hover:text-rose-500 transition-colors">
                              <Trash2 size={16} />
                            </button>
                          </div>
                        </div>
                      ))}
                    </div>
                  </div>
                </section>

                {/* Potensi Bisnis & Aging AR */}
                <section className="space-y-6">
                  <div className="flex items-center space-x-3 border-b border-slate-100 dark:border-white/5 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-emerald-500/10 text-emerald-500 flex items-center justify-center shadow-sm">
                      <Target size={20} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Financial & Potential</h3>
                  </div>

                  <div className="grid grid-cols-1 md:grid-cols-2 gap-8">
                    {/* Potensi Bisnis */}
                    <div className="space-y-4">
                      <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-2">Business Potential / Month (Rp)</h4>
                      <div className="space-y-3">
                        {['spareparts', 'filter', 'valvoline', 'lainLain'].map((key) => (
                          <div key={key} className="flex flex-col space-y-1">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400 capitalize">{key.replace('lainLain', 'Others')}</label>
                            <input
                              type="number"
                              value={(potensiBisnis as any)[key] || ''}
                              onChange={(e) => updatePotensi(key as any, e.target.value)}
                              placeholder="0"
                              className={`w-full px-4 py-3 border rounded-xl text-sm font-bold transition-all outline-none focus:ring-2 focus:ring-emerald-500/20 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                                }`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>

                    {/* Aging AR */}
                    <div className="space-y-4">
                      <h4 className="text-xs font-black uppercase tracking-widest text-slate-500 mb-2">Aging A/R Status (Rp)</h4>
                      <div className="space-y-3">
                        {[
                          { key: 'belumJT', label: 'Belum Jatuh Tempo' },
                          { key: 'kurang1Bulan', label: '< 1 Bulan' },
                          { key: 'satuDuaBulan', label: '1 - 2 Bulan' },
                          { key: 'duaTigaBulan', label: '2 - 3 Bulan' },
                          { key: 'lebih3Bulan', label: '> 3 Bulan' }
                        ].map((item) => (
                          <div key={item.key} className="flex flex-col space-y-1">
                            <label className="text-[10px] font-bold uppercase tracking-wider text-slate-400">{item.label}</label>
                            <input
                              type="number"
                              value={(agingAR as any)[item.key] || ''}
                              onChange={(e) => updateAging(item.key as any, e.target.value)}
                              placeholder="0"
                              className={`w-full px-4 py-3 border rounded-xl text-sm font-bold transition-all outline-none focus:ring-2 focus:ring-emerald-500/20 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                                }`}
                            />
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </div>

          {/* Right Panel: A4 Preview / Print Panel */}
          <div className={`flex flex-col items-center py-10 px-4 overflow-y-auto custom-scrollbar relative print:flex print:w-full print:bg-white print:p-0 print:m-0 print:overflow-visible bg-slate-800 ${mode === 'view' ? 'w-full' : 'hidden lg:flex lg:w-7/12 xl:w-[55%]'
            }`}>
            <div className="sticky top-0 z-20 flex items-center justify-between w-full max-w-[210mm] mb-8 bg-slate-800/50 backdrop-blur-xl p-4 rounded-3xl border border-white/5 shadow-2xl print:hidden">
              <div className="flex items-center space-x-2">
                <Link href="/iom/credit-limit" className="flex items-center px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all backdrop-blur-md active:scale-90">
                  <ArrowLeft size={16} className="mr-2" /> Back
                </Link>
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-[10px] font-black text-white uppercase tracking-widest">
                  {mode === 'edit' ? 'Live Preview' : 'Document Viewer'}
                </span>
              </div>
              <div className="flex space-x-3">
                {mode === 'view' && (
                  <Link href={`/iom/credit-limit/detail?id=${id}&mode=edit`} className="flex items-center px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-500/30 active:scale-95">
                    <FileEdit size={16} className="mr-2" /> Modify
                  </Link>
                )}
                <button onClick={handleExportWord} aria-label="Ekspor dokumen ke format Word" className="flex items-center px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
                  <FileEdit size={16} className="xl:mr-2" /> <span className="hidden xl:inline-block">Word</span>
                </button>
                <button onClick={handlePrint} aria-label="Cetak dokumen ke PDF" className="flex items-center px-6 py-3 bg-indigo-600 hover:bg-indigo-500 text-white shadow-lg shadow-indigo-500/30 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
                  <Printer size={16} className="mr-2" /> <span>PDF / Print</span>
                </button>
              </div>
            </div>

            {/* Print Styles */}
            <style type="text/css" media="print">
              {`
                @page { size: A4 portrait; margin: 15mm; }
                body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: white !important; }
              `}
            </style>

            <div className="relative group w-full flex justify-center overflow-x-auto pb-20 print:p-0 print:m-0 print:overflow-visible">
              <div
                id="document-preview-content"
                className={`w-[210mm] min-h-[297mm] print:min-h-0 print:h-auto print:w-full print:max-w-none print:p-0 print:border-none print:shadow-none bg-white shadow-2xl p-[15mm] text-[#333] flex flex-col font-serif relative overflow-hidden transition-all duration-500 origin-top print:scale-100 print:shadow-none animate-in fade-in slide-in-from-bottom-8 mx-auto ${mode === 'view' ? 'scale-[0.95]' : 'scale-[0.6] lg:scale-[0.7] xl:scale-[0.85]'
                  }`}
              >
                {mode === 'edit' && !isSaved && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-0 print:hidden">
                    <div className="text-[120px] font-black text-slate-200 -rotate-45 opacity-40 tracking-[0.2em] uppercase select-none">
                      DRAFT
                    </div>
                  </div>
                )}
                <div className="relative z-10 flex-1 flex flex-col" style={{ fontFamily: 'Times New Roman, serif' }}>
                  {/* Header */}
                  <div className="grid grid-cols-[80px_1fr_80px] items-center mb-10 pt-4">
                    <div className="flex justify-start">
                      <Image src="/assets/img/sabda-logo.png" alt="Logo" width={80} height={80} className="object-contain" />
                    </div>
                    <div className="text-center px-4">
                      <h1 className="text-[16px] font-bold tracking-[0.1em] text-black uppercase font-serif whitespace-nowrap leading-none">
                        INTER OFFICE MEMORANDUM
                      </h1>
                    </div>
                    <div className="w-[80px]"></div>
                  </div>

                  {/* Header Table */}
                  <table className="w-full border border-black border-collapse text-[11px] mb-6 text-black">
                    <tbody>
                      <tr className="border-b border-black">
                        <td className="w-16 p-1 border-r border-black italic">To</td>
                        <td className="p-1 border-r border-black">: <i>Credit Analyst</i></td>
                        <td className="w-12 p-1 border-r border-black">Date</td>
                        <td className="p-1">: {date ? new Date(date).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) : "---"}</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="w-16 p-1 border-r border-black">From</td>
                        <td className="p-1 border-r border-black">: PT. Altrak 1978 – Banjarmasin</td>
                        <td className="w-12 p-1 border-r border-black">Ref</td>
                        <td className="p-1">: {ref}</td>
                      </tr>
                      <tr>
                        <td className="w-16 p-1 border-r border-black align-top">Subject</td>
                        <td className="p-1 border-r border-black align-top">
                          : {formData.subject}<br />
                          &nbsp;&nbsp;<span className="font-bold">{formData.customerName || "................"}</span>
                        </td>
                        <td className="w-12 p-1 border-r border-black align-top">Cc</td>
                        <td className="p-1 align-top">: {formData.cc || ""}</td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Body Content */}
                  <div className="text-[12px] space-y-4 text-black leading-relaxed">
                    <p>Dengan hormat,</p>
                    <p className="indent-12 text-justify">
                      Dengan ini kami ajukan permohonan pemberian/perubahan Credit Limit untuk customer kami, <span className="font-bold">{formData.customerName || "................"} ({formData.customerCode || "---"})</span> sebesar Rp. {formData.requestedLimit ? Number(formData.requestedLimit.replace(/\./g, '')).toLocaleString('id-ID') : "0"}.
                    </p>

                    <p>Adapun informasi mengenai customer ini seperti berikut :</p>

                    <div className="flex justify-between pl-4 pr-8">
                      <p>1. Group Perusahaan : <span>{formData.groupPerusahaan || "\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0"}</span></p>
                      <p>2. Lini Bisnis : <span>{formData.liniBisnis || "\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0\u00a0"}</span></p>
                    </div>

                    <p><span>Unit yang dimiliki</span> :</p>

                    {/* Table: Dibeli dari PT. Altrak 1978 */}
                    <div className="space-y-1">
                      <p>Dibeli dari PT. Altrak 1978</p>
                      <table className="w-full border border-black border-collapse text-[11px] text-black">
                        <thead>
                          <tr>
                            <th className="border border-black p-1 w-8 text-center font-normal">No</th>
                            <th className="border border-black p-1 text-center font-normal">Model Unit</th>
                            <th className="border border-black p-1 w-14 text-center font-normal">Qty</th>
                            <th className="border border-black p-1 w-36 text-center font-normal">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {altrakUnits.length > 0 ? altrakUnits.map((u, i) => (
                            <tr key={i}>
                              <td className="border border-black text-center p-1">{i + 1}.</td>
                              <td className="border border-black p-1">{u.model || ""}</td>
                              <td className="border border-black text-center p-1">{u.qty || "x"}</td>
                              <td className="border border-black text-center p-1">({u.status})</td>
                            </tr>
                          )) : (
                            <tr>
                              <td className="border border-black text-center p-1">1.</td>
                              <td className="border border-black p-1"></td>
                              <td className="border border-black text-center p-1">x</td>
                              <td className="border border-black text-center p-1">(running/standby)</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Table: Dibeli dari perusahaan lain */}
                    <div className="space-y-1">
                      <p>Dibeli dari perusahaan lain</p>
                      <table className="w-full border border-black border-collapse text-[11px] text-black">
                        <thead>
                          <tr>
                            <th className="border border-black p-1 w-8 text-center font-normal">No</th>
                            <th className="border border-black p-1 text-center font-normal">Model Unit</th>
                            <th className="border border-black p-1 w-14 text-center font-normal">Qty</th>
                            <th className="border border-black p-1 w-36 text-center font-normal">Status</th>
                          </tr>
                        </thead>
                        <tbody>
                          {otherUnits.length > 0 ? otherUnits.map((u, i) => (
                            <tr key={i}>
                              <td className="border border-black text-center p-1">{i + 1}.</td>
                              <td className="border border-black p-1">{u.model || ""}</td>
                              <td className="border border-black text-center p-1">{u.qty || "x"}</td>
                              <td className="border border-black text-center p-1">({u.status})</td>
                            </tr>
                          )) : (
                            <tr>
                              <td className="border border-black text-center p-1">1.</td>
                              <td className="border border-black p-1"></td>
                              <td className="border border-black text-center p-1">x</td>
                              <td className="border border-black text-center p-1">(running/standby)</td>
                            </tr>
                          )}
                        </tbody>
                      </table>
                    </div>

                    {/* Potensi Bisnis & Aging A/R - side by side */}
                    <div className="grid grid-cols-2 gap-x-8 pt-2 text-black">
                      <div>
                        <p className="mb-2 font-bold">Potensi bisnis per bulan</p>
                        <table className="w-full text-[11px] text-black">
                          <tbody>
                            <tr><td>a. Spareparts</td><td className="text-right w-28">Rp.{potensiBisnis.spareparts > 0 ? potensiBisnis.spareparts.toLocaleString('id-ID') : ""}</td></tr>
                            <tr><td>b. Filter</td><td className="text-right w-28">Rp.{potensiBisnis.filter > 0 ? potensiBisnis.filter.toLocaleString('id-ID') : ""}</td></tr>
                            <tr><td>c. Valvoline</td><td className="text-right w-28">Rp.{potensiBisnis.valvoline > 0 ? potensiBisnis.valvoline.toLocaleString('id-ID') : ""}</td></tr>
                            <tr><td>d. Lain-lain</td><td className="text-right w-28">Rp.{potensiBisnis.lainLain > 0 ? potensiBisnis.lainLain.toLocaleString('id-ID') : ""}</td></tr>
                            <tr className="border-t border-black font-bold"><td>Jumlah</td><td className="text-right w-28">Rp.{totalPotensi > 0 ? totalPotensi.toLocaleString('id-ID') : ""}</td></tr>
                          </tbody>
                        </table>
                      </div>
                      <div>
                        <p className="mb-2 font-bold">Aging A/R per......</p>
                        <table className="w-full text-[11px] text-black">
                          <tbody>
                            <tr><td>a.&nbsp; belum j. t.</td><td className="text-right w-20">Rp.{agingAR.belumJT > 0 ? agingAR.belumJT.toLocaleString('id-ID') : ""}</td></tr>
                            <tr><td>b.&nbsp; {"<"} 1 bulan</td><td className="text-right w-20">Rp.{agingAR.kurang1Bulan > 0 ? agingAR.kurang1Bulan.toLocaleString('id-ID') : ""}</td></tr>
                            <tr><td>c.&nbsp; 1-2 bulan</td><td className="text-right w-20">Rp.{agingAR.satuDuaBulan > 0 ? agingAR.satuDuaBulan.toLocaleString('id-ID') : ""}</td></tr>
                            <tr><td>d.&nbsp; 2-3 bulan</td><td className="text-right w-20">Rp.{agingAR.duaTigaBulan > 0 ? agingAR.duaTigaBulan.toLocaleString('id-ID') : ""}</td></tr>
                            <tr><td>e.&nbsp; {">"} 3 bulan</td><td className="text-right w-20">Rp.{agingAR.lebih3Bulan > 0 ? agingAR.lebih3Bulan.toLocaleString('id-ID') : ""}</td></tr>
                            <tr className="border-t border-black font-bold"><td>&nbsp;&nbsp;&nbsp;&nbsp;Jumlah</td><td className="text-right w-20">Rp.{totalAging > 0 ? totalAging.toLocaleString('id-ID') : ""}</td></tr>
                          </tbody>
                        </table>
                      </div>
                    </div>

                    {/* Closing */}
                    <div className="pt-4 space-y-0 text-black">
                      <p><span>Terimakasih</span></p>
                      <p>Salam,</p>
                    </div>
                  </div>

                  {/* Signature */}
                  <div className="pt-6 pb-4 text-black">
                    <p className="font-bold text-[12px]">{formData.signedBy || "DWI HANDOKO"}</p>
                    <p className="text-[11px] font-bold">{formData.signedTitle || "Branch Head"}</p>
                  </div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function CreditLimitDetailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 dark:bg-[#020617] flex items-center justify-center">
        <RefreshCw className="text-indigo-500 animate-spin w-12 h-12" />
      </div>
    }>
      <CreditLimitDetailContent />
    </Suspense>
  );
}

