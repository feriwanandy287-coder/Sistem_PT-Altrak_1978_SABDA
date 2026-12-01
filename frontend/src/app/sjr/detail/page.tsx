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
  RefreshCw,
  User,
  Settings,
  Zap,
  Wrench,
  CheckCircle2,
  FolderSync
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { apiClient } from "@/lib/api-client";

function SjrDetailContent() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const mode = searchParams.get("mode") === "edit" ? "edit" : "view";

  const [ref, setRef] = useState("");
  const [date, setDate] = useState("");
  const [status, setStatus] = useState("draft");

  const [formData, setFormData] = useState({
    request_type: "repair", // repair, calibration
    customer_name: "",
    job_name: "",
    component: "",
    engine_brand: "",
    engine_model: "",
    esn: "",
    to_department: "Service Operations – PT.A Banjarmasin Hub",
    from_department: "Inventory Assets – PT.A Banjarmasin Hub",
    signed_by: "Authorized Supervisor",
    signed_title: "OPERATIONAL SPV",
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
  }, [formData]);

  useEffect(() => {
    if (!id) return;

    const fetchDetail = async () => {
      setIsLoading(true);
      try {
        const res = await apiClient(`/api/service-job-iom/${id}`);
        if (res.ok) {
          const json = await res.json();
          const data = json.data;
          if (data) {
            setRef(data.ref || "");
            setDate(data.date || "");
            setStatus(data.status || "draft");
            setFormData({
              request_type: data.request_type || "repair",
              customer_name: data.customer_name || "",
              job_name: data.job_name || "",
              component: data.component || "",
              engine_brand: data.engine_brand || "",
              engine_model: data.engine_model || "",
              esn: data.esn || "",
              to_department: data.to_department || "Service Operations – PT.A Banjarmasin Hub",
              from_department: data.from_department || "Inventory Assets – PT.A Banjarmasin Hub",
              signed_by: data.signed_by || "Authorized Supervisor",
              signed_title: data.signed_title || "OPERATIONAL SPV",
            });
          }
        } else {
          console.error("Failed to load service job data:", res.statusText);
        }
      } catch (error) {
        console.error("Error fetching detail:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchDetail();
  }, [id]);

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLSelectElement>) => {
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

  const calculateProgress = () => {
    let filled = 0;
    const total = 6;
    if (formData.customer_name) filled++;
    if (formData.job_name) filled++;
    if (formData.engine_brand) filled++;
    if (formData.engine_model) filled++;
    if (formData.esn) filled++;
    if (formData.component) filled++;
    return Math.round((filled / total) * 100);
  };
  const progress = calculateProgress();

  const handleSubmit = async () => {
    const newErrors: { [key: string]: string } = {};
    if (!formData.customer_name.trim()) newErrors.customer_name = "Customer Name is required";
    if (!formData.job_name.trim()) newErrors.job_name = "Job Name is required";
    if (!formData.engine_brand.trim()) newErrors.engine_brand = "Engine Brand is required";
    if (!formData.engine_model.trim()) newErrors.engine_model = "Engine Model is required";
    if (!formData.esn.trim()) newErrors.esn = "Serial Number (ESN) is required";

    if (Object.keys(newErrors).length > 0) {
      setErrors(newErrors);
      const firstErrorField = Object.keys(newErrors)[0];
      const element = document.getElementsByName(firstErrorField)[0];
      if (element) {
        element.focus();
        element.scrollIntoView({ behavior: "smooth", block: "center" });
      }
      return;
    }

    setIsSaving(true);
    try {
      const res = await apiClient(`/api/service-job-iom/${id}`, {
        method: "PUT",
        body: JSON.stringify(formData),
      });

      if (res.ok) {
        setIsSaved(true);
        setTimeout(() => {
          window.location.href = `/sjr/detail?id=${id}&mode=view`;
        }, 1500);
      } else {
        const errData = await res.json().catch(() => ({}));
        if (errData.errors) {
          const backendErrors: { [key: string]: string } = {};
          Object.keys(errData.errors).forEach(key => {
            backendErrors[key] = errData.errors[key];
          });
          setErrors(backendErrors);
        } else {
          alert("Failed to save: " + (errData.message || "Unknown error"));
        }
      }
    } catch (error) {
      console.error("Save error:", error);
      alert("An error occurred while saving.");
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
    const tables = clone.querySelectorAll("table");
    tables.forEach(table => {
      table.setAttribute("border", "1");
      table.style.borderCollapse = "collapse";
      table.style.width = "100%";
    });

    const cells = clone.querySelectorAll("td, th");
    cells.forEach(cell => {
      (cell as HTMLElement).style.padding = "6px";
    });

    const imgs = clone.querySelectorAll("img");
    imgs.forEach(img => {
      img.src = window.location.origin + "/assets/img/sabda-logo.png";
      img.style.width = "140px";
      img.style.height = "50px";
    });

    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Service Job Request</title></head><body>";
    const footer = "</body></html>";
    const sourceHTML = header + clone.innerHTML + footer;

    const source = "data:application/vnd.ms-word;charset=utf-8," + encodeURIComponent(sourceHTML);
    const fileDownload = document.createElement("a");
    document.body.appendChild(fileDownload);
    fileDownload.href = source;
    fileDownload.download = `Service_Authorization_Memo_${ref.replace(/\//g, "_")}.doc`;
    fileDownload.click();
    document.body.removeChild(fileDownload);
  };

  const getBodyText = () => {
    if (formData.request_type === "calibration") {
      return `Based on the technical requirements for customer ${formData.customer_name || "................"} regarding the calibration of ${formData.job_name || "................"} ${formData.component || "................"}, Engine ${formData.engine_brand || "................"} model ${formData.engine_model || "................"} (ESN: ${formData.esn || "........"}), we hereby request authorization to transport the component to PT. ALTRAK1978 Jakarta Headquarters for specialized calibration procedures.`;
    }
    return `Following the service request from customer ${formData.customer_name || "................"} for the maintenance of ${formData.job_name || "................"} involving Engine ${formData.engine_brand || "................"} model ${formData.engine_model || "................"} (ESN: ${formData.esn || "........"}), we request that a formal service job be initialized so that the technical team at PT. Altrak1978 Banjarmasin Hub can proceed with the required repairs.`;
  };

  const getSubjectText = () => {
    if (formData.request_type === "calibration") {
      return `Operational Request: Calibration for ${formData.job_name || "................"} ${formData.component || "................"}, Engine ${formData.engine_brand || "................"} (Model ${formData.engine_model || "................"}), ESN: ${formData.esn || "........"}`;
    }
    return `Operational Request: Service Authorization for ${formData.job_name || "................"}, Engine ${formData.engine_brand || "................"} (Model ${formData.engine_model || "................"}), ESN: ${formData.esn || "........"}`;
  };

  const formattedDate = date ? new Date(date).toLocaleDateString("id-ID", {
    day: "2-digit",
    month: "long",
    year: "numeric"
  }) : (mounted ? new Date().toLocaleDateString("id-ID", { day: "2-digit", month: "long", year: "numeric" }) : "---");

  if (isLoading || !mounted) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-colors duration-500 ${theme === 'dark' ? 'bg-[#020617]' : 'bg-slate-50'
        }`}>
        <div className="flex flex-col items-center">
          <RefreshCw className="text-blue-500 animate-spin w-12 h-12 mb-4" />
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
          {/* Left Panel: Form Input (only edit mode) */}
          <div className={`${mode === "edit" ? "w-full lg:w-5/12 xl:w-[45%] p-8 border-r" : "w-0 hidden"
            } overflow-y-auto custom-scrollbar print:hidden transition-colors duration-500 ${theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-inner'
            }`}>
            <div className="flex flex-col space-y-8 max-w-2xl mx-auto">
              <div className="flex items-center justify-between">
                <Link href={`/sjr/detail?id=${id}&mode=view`} className={`p-4 rounded-2xl transition-all active:scale-90 ${theme === 'dark' ? 'bg-white/5 text-slate-400 hover:bg-white/10' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}>
                  <ArrowLeft size={22} />
                </Link>

                <div className="flex items-center space-x-8">
                  <h2 className="text-2xl font-black tracking-tight uppercase text-slate-900 dark:text-white">Edit SJR</h2>
                  <button
                    onClick={handleSubmit}
                    disabled={isSaving || isSaved}
                    className={`flex items-center px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl active:scale-95 disabled:opacity-50 ${isSaved
                        ? "bg-emerald-500 text-white"
                        : "bg-slate-900 dark:bg-blue-600 text-white hover:bg-black dark:hover:bg-blue-500"
                      }`}
                  >
                    {isSaving ? (
                      <RefreshCw size={18} className="mr-3 animate-spin" />
                    ) : isSaved ? (
                      <CheckCircle2 size={18} className="mr-3" />
                    ) : (
                      <Save size={18} className="mr-3 text-blue-400 dark:text-white" />
                    )}
                    {isSaving ? "Syncing..." : isSaved ? "Saved" : "Save Changes"}
                  </button>
                </div>
              </div>

              {/* Progress Bar */}
              <div className="mb-4">
                <div className="flex justify-between items-end mb-2">
                  <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">Draft Completion</span>
                  <span className="text-[10px] font-black text-blue-500">{progress}%</span>
                </div>
                <div className="w-full bg-slate-100 dark:bg-white/5 rounded-full h-1.5 overflow-hidden flex">
                  <div
                    className="bg-blue-500 h-full transition-all duration-1000 ease-out relative"
                    style={{ width: `${progress}%` }}
                  >
                    <div className="absolute top-0 right-0 bottom-0 left-0 bg-white/20 animate-pulse"></div>
                  </div>
                </div>
              </div>

              <div className="space-y-10 pb-20">
                {/* Workflow */}
                <section className="space-y-6">
                  <div className="flex items-center space-x-3 border-b border-slate-100 dark:border-white/5 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shadow-sm">
                      <FolderSync size={20} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Workflow Details</h3>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="col-span-2 space-y-2">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Request Type</label>
                      <select
                        name="request_type"
                        value={formData.request_type}
                        onChange={handleInputChange}
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-blue-500/10 ${theme === 'dark'
                            ? 'bg-[#0f172a] border-white/5 text-white focus:border-blue-500/30'
                            : 'bg-slate-50 border-slate-100 text-slate-700 focus:border-blue-500/20'
                          }`}
                      >
                        <option value="repair">Repair / Perbaikan</option>
                        <option value="calibration">Calibration / Kalibrasi</option>
                      </select>
                    </div>

                    <div className="col-span-2 space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">
                        Customer Name / Entity <span className="text-rose-500">*</span>
                      </label>
                      <input
                        name="customer_name"
                        value={formData.customer_name}
                        onChange={handleInputChange}
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 ${errors.customer_name ? 'border-rose-500 ring-4 ring-rose-500/10' : 'focus:ring-blue-500/10'
                          } ${theme === 'dark'
                            ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-blue-500/30'
                            : 'bg-slate-50 border-slate-100 text-slate-700 placeholder:text-slate-300 focus:border-blue-500/20'
                          }`}
                      />
                      {errors.customer_name && (
                        <p className="text-[10px] font-bold text-rose-500 mt-1 ml-1">
                          {errors.customer_name}
                        </p>
                      )}
                    </div>

                    <div className="col-span-2 space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">
                        Job Name <span className="text-rose-500">*</span>
                      </label>
                      <input
                        name="job_name"
                        value={formData.job_name}
                        onChange={handleInputChange}
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 ${errors.job_name ? 'border-rose-500 ring-4 ring-rose-500/10' : 'focus:ring-blue-500/10'
                          } ${theme === 'dark'
                            ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-blue-500/30'
                            : 'bg-slate-50 border-slate-100 text-slate-700 placeholder:text-slate-300 focus:border-blue-500/20'
                          }`}
                      />
                      {errors.job_name && (
                        <p className="text-[10px] font-bold text-rose-500 mt-1 ml-1">
                          {errors.job_name}
                        </p>
                      )}
                    </div>

                    <div className="col-span-2 space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">Component / Spec Part</label>
                      <input
                        name="component"
                        value={formData.component}
                        onChange={handleInputChange}
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-blue-500/10 ${theme === 'dark'
                            ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-blue-500/30'
                            : 'bg-slate-50 border-slate-100 text-slate-700 placeholder:text-slate-300 focus:border-blue-500/20'
                          }`}
                      />
                    </div>
                  </div>
                </section>

                {/* Specs */}
                <section className="space-y-6">
                  <div className="flex items-center space-x-3 border-b border-slate-100 dark:border-white/5 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center shadow-sm">
                      <Zap size={20} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Asset Specifications</h3>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-orange-500 transition-colors">
                        Engine Brand <span className="text-rose-500">*</span>
                      </label>
                      <input
                        name="engine_brand"
                        value={formData.engine_brand}
                        onChange={handleInputChange}
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 ${errors.engine_brand ? 'border-rose-500 ring-4 ring-rose-500/10' : 'focus:ring-orange-500/10'
                          } ${theme === 'dark'
                            ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-orange-500/30'
                            : 'bg-slate-50 border-slate-100 text-slate-700 placeholder:text-slate-300 focus:border-orange-500/20'
                          }`}
                      />
                      {errors.engine_brand && (
                        <p className="text-[10px] font-bold text-rose-500 mt-1 ml-1">
                          {errors.engine_brand}
                        </p>
                      )}
                    </div>

                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-orange-500 transition-colors">
                        Engine Model <span className="text-rose-500">*</span>
                      </label>
                      <input
                        name="engine_model"
                        value={formData.engine_model}
                        onChange={handleInputChange}
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 ${errors.engine_model ? 'border-rose-500 ring-4 ring-rose-500/10' : 'focus:ring-orange-500/10'
                          } ${theme === 'dark'
                            ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-orange-500/30'
                            : 'bg-slate-50 border-slate-100 text-slate-700 placeholder:text-slate-300 focus:border-orange-500/20'
                          }`}
                      />
                      {errors.engine_model && (
                        <p className="text-[10px] font-bold text-rose-500 mt-1 ml-1">
                          {errors.engine_model}
                        </p>
                      )}
                    </div>

                    <div className="col-span-2 space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-orange-500 transition-colors">
                        Serial Number (ESN) <span className="text-rose-500">*</span>
                      </label>
                      <input
                        name="esn"
                        value={formData.esn}
                        onChange={handleInputChange}
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 ${errors.esn ? 'border-rose-500 ring-4 ring-rose-500/10' : 'focus:ring-orange-500/10'
                          } ${theme === 'dark'
                            ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-orange-500/30'
                            : 'bg-slate-50 border-slate-100 text-slate-700 placeholder:text-slate-300 focus:border-orange-500/20'
                          }`}
                      />
                      {errors.esn && (
                        <p className="text-[10px] font-bold text-rose-500 mt-1 ml-1">
                          {errors.esn}
                        </p>
                      )}
                    </div>
                  </div>
                </section>

                {/* routing */}
                <section className="space-y-6">
                  <div className="flex items-center space-x-3 border-b border-slate-100 dark:border-white/5 pb-4">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shadow-sm">
                      <Settings size={20} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Routing & Signatures</h3>
                  </div>

                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">To Department</label>
                      <input
                        name="to_department"
                        value={formData.to_department}
                        onChange={handleInputChange}
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-purple-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                          }`}
                      />
                    </div>

                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">From Department</label>
                      <input
                        name="from_department"
                        value={formData.from_department}
                        onChange={handleInputChange}
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-purple-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                          }`}
                      />
                    </div>

                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Signed By Name</label>
                      <input
                        name="signed_by"
                        value={formData.signed_by}
                        onChange={handleInputChange}
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-purple-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                          }`}
                      />
                    </div>

                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Signed By Title</label>
                      <input
                        name="signed_title"
                        value={formData.signed_title}
                        onChange={handleInputChange}
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-purple-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                          }`}
                      />
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </div>

          {/* Right Panel: A4 Preview */}
          <div className={`flex flex-col items-center py-10 px-4 overflow-y-auto custom-scrollbar relative print:flex print:w-full print:bg-white print:p-0 print:m-0 print:overflow-visible bg-slate-800 ${mode === "view" ? "w-full" : "hidden lg:flex lg:w-7/12 xl:w-[55%]"
            }`}>
            <div className="sticky top-0 z-20 flex items-center justify-between w-full max-w-[210mm] mb-8 bg-slate-800/50 backdrop-blur-xl p-4 rounded-3xl border border-white/5 shadow-2xl print:hidden">
              <div className="flex items-center space-x-2">
                <Link href="/sjr" className="flex items-center px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all backdrop-blur-md active:scale-90">
                  <ArrowLeft size={16} className="mr-2" /> Back
                </Link>
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-[10px] font-black text-white uppercase tracking-widest">
                  {mode === "edit" ? "Live Preview" : "Document Viewer"}
                </span>
              </div>
              <div className="flex space-x-3">
                {mode === "view" && (
                  <Link href={`/sjr/detail?id=${id}&mode=edit`} className="flex items-center px-4 py-3 bg-blue-600 hover:bg-blue-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-blue-500/30 active:scale-95">
                    <FileEdit size={16} className="mr-2" /> Modify
                  </Link>
                )}
                <button onClick={handleExportWord} className="flex items-center px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
                  <FileEdit size={16} className="xl:mr-2" /> <span className="hidden xl:inline-block">Word</span>
                </button>
                <button onClick={handlePrint} className="flex items-center px-6 py-3 bg-blue-600 hover:bg-blue-500 text-white shadow-lg shadow-blue-500/30 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
                  <Printer size={16} className="mr-2" /> <span>PDF / Print</span>
                </button>
              </div>
            </div>

            <style type="text/css" media="print">
              {`
                @page { size: A4 portrait; margin: 15mm; }
                body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: white !important; }
              `}
            </style>

            <div className="relative group w-full flex justify-center overflow-x-auto pb-20 print:p-0 print:m-0 print:overflow-visible">
              <div
                id="document-preview-content"
                className={`w-[210mm] min-h-[297mm] print:min-h-0 print:h-auto print:w-full print:max-w-none print:p-0 print:border-none print:shadow-none bg-white shadow-2xl p-[15mm] text-[#333] flex flex-col font-serif relative overflow-hidden transition-all duration-500 origin-top print:scale-100 print:shadow-none animate-in fade-in slide-in-from-bottom-8 mx-auto ${mode === "view" ? "scale-[0.95]" : "scale-[0.6] lg:scale-[0.7] xl:scale-[0.85]"
                  }`}
              >
                {mode === "edit" && !isSaved && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-0 print:hidden">
                    <div className="text-[120px] font-black text-slate-200 -rotate-45 opacity-20 tracking-[0.2em] uppercase select-none">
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

                  {/* Header Info Table */}
                  <table className="w-full border border-black border-collapse text-[11px] mb-6">
                    <tbody>
                      <tr className="border-b border-black">
                        <td className="w-16 p-2 border-r border-black font-bold italic">To</td>
                        <td className="p-2 border-r border-black font-medium">: {formData.to_department}</td>
                        <td className="w-12 p-2 border-r border-black font-bold">Date</td>
                        <td className="p-2">: {formattedDate}</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="w-16 p-2 border-r border-black font-bold">From</td>
                        <td className="p-2 border-r border-black font-medium">: {formData.from_department}</td>
                        <td className="w-12 p-2 border-r border-black font-bold">Ref</td>
                        <td className="p-2">: {ref}</td>
                      </tr>
                      <tr>
                        <td className="w-16 p-2 border-r border-black font-bold align-top">Subject</td>
                        <td className="p-2 font-bold align-top" colSpan={3}>
                          : {getSubjectText()}
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Body Content */}
                  <div className="text-[12px] space-y-4 text-black leading-relaxed">
                    <p>Dengan hormat,</p>
                    <p className="indent-12 text-justify">
                      {getBodyText()}
                    </p>

                    <p>Adapun rincian detail data operational permohonan pekerjaan ini adalah sebagai berikut:</p>

                    <table className="w-full border border-black border-collapse text-[11px] my-6">
                      <tbody>
                        <tr className="border-b border-black">
                          <td className="w-[30%] p-2 border-r border-black font-bold">Customer Name</td>
                          <td className="p-2">: {formData.customer_name || "................"}</td>
                        </tr>
                        <tr className="border-b border-black">
                          <td className="p-2 border-r border-black font-bold">Job Name</td>
                          <td className="p-2">: {formData.job_name || "................"}</td>
                        </tr>
                        <tr className="border-b border-black">
                          <td className="p-2 border-r border-black font-bold">Component / Spec Part</td>
                          <td className="p-2">: {formData.component || "................"}</td>
                        </tr>
                        <tr className="border-b border-black">
                          <td className="p-2 border-r border-black font-bold">Engine Brand</td>
                          <td className="p-2">: {formData.engine_brand || "................"}</td>
                        </tr>
                        <tr className="border-b border-black">
                          <td className="p-2 border-r border-black font-bold">Engine Model</td>
                          <td className="p-2">: {formData.engine_model || "................"}</td>
                        </tr>
                        <tr>
                          <td className="p-2 border-r border-black font-bold">Serial Number (ESN)</td>
                          <td className="p-2">: {formData.esn || "................"}</td>
                        </tr>
                      </tbody>
                    </table>

                    <p className="indent-12">
                      Demikian memorandum permohonan service job ini kami sampaikan. Atas perhatian, bantuan, serta kerjasama Bapak/Ibu kami ucapkan terima kasih.
                    </p>
                  </div>

                  {/* Signature */}
                  <div className="mt-16">
                    <table className="border-none w-full text-[11px]">
                      <tbody>
                        <tr>
                          <td className="border-none w-[60%]"></td>
                          <td className="border-none w-[40%] text-center">
                            <p className="mb-14 font-medium">Requested / Authorized By,</p>
                            <p className="text-black font-bold underline leading-none">{formData.signed_by}</p>
                            <p className="text-black mt-1 font-medium leading-none uppercase">{formData.signed_title}</p>
                          </td>
                        </tr>
                      </tbody>
                    </table>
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

export default function SjrDetailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-slate-50 dark:bg-[#020617] flex items-center justify-center">
        <RefreshCw className="text-blue-500 animate-spin w-12 h-12" />
      </div>
    }>
      <SjrDetailContent />
    </Suspense>
  );
}
