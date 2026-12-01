"use client";

import { useState, useEffect } from "react";
import Sidebar from "@/components/Sidebar";
import Navbar from "@/components/Navbar";
import { useTheme } from "next-themes";
import Link from "next/link";
import { 
  FileCog, 
  Search, 
  Plus, 
  RefreshCw, 
  Wrench, 
  Settings2,
  Trash2,
  FileDown,
  ArrowUpRight,
  Database,
  ChevronRight,
  Truck,
  Zap,
  WrenchIcon
} from "lucide-react";
import { apiClient } from "@/lib/api-client";

interface SJRDocument {
  id: number;
  ref: string;
  date: string;
  request_type: string;
  customer_name: string;
  job_name: string;
  component: string;
  engine_brand: string;
  engine_model: string;
  esn: string;
  status: string;
}

export default function SJRPage() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const [documents, setDocuments] = useState<SJRDocument[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [mounted, setMounted] = useState(false);

  useEffect(() => {
    setMounted(true);
  }, []);
  const [searchQuery, setSearchQuery] = useState("");
  const [typeFilter, setTypeFilter] = useState("");

  const fetchDocuments = async () => {
    setIsLoading(true);
    try {
      const res = await apiClient("/api/service-job-iom");
      if (res.ok) {
        const responseData = await res.json();
        setDocuments(responseData.data || []);
      }
    } catch (error) {
      console.error("Error fetching SJR data:", error);
    } finally {
      setIsLoading(false);
    }
  };

  useEffect(() => {
    fetchDocuments();
  }, []);

  const handleDelete = async (id: number) => {
    if (!confirm("Apakah Anda yakin ingin menghapus SJR ini?")) return;
    try {
      const res = await apiClient(`/api/service-job-iom/${id}`, {
        method: "DELETE",
      });
      if (res.ok) fetchDocuments();
    } catch (err) {
      console.error(err);
    }
  };

  const filteredDocs = documents.filter((doc) => {
    if (typeFilter && doc.request_type !== typeFilter) return false;
    const q = searchQuery.toLowerCase();
    if (!q) return true;
    return (
      doc.ref?.toLowerCase().includes(q) ||
      doc.customer_name?.toLowerCase().includes(q) ||
      doc.esn?.toLowerCase().includes(q) ||
      doc.engine_model?.toLowerCase().includes(q)
    );
  });

  if (!mounted) return null;

  return (
    <div className="bg-[#f1f5f9] text-slate-900 min-h-screen flex relative transition-all duration-300 font-inter overflow-x-hidden">
      <Sidebar />
      
      <div className="flex-1 flex flex-col sm:ml-72 min-h-screen relative">
        <div className="sticky top-0 z-[40]">
          <Navbar />
        </div>

        <main className="flex-1 px-4 sm:px-8 lg:px-12 py-8 animate-card-enter">
          <div className="flex flex-col space-y-10">
            
            {/* Header Section */}
            <div className="flex flex-col xl:flex-row justify-between items-start xl:items-center gap-8">
              <div className="flex items-center space-x-6 shrink-0 w-full xl:w-auto">
                <div className="w-16 h-16 rounded-[2rem] bg-blue-600 text-white flex items-center justify-center shadow-2xl shadow-blue-600/20">
                  <FileCog size={28} />
                </div>
                <div>
                  <h2 className="text-3xl font-black text-slate-900 tracking-tight leading-none mb-2">Service Jobs</h2>
                  <div className="flex items-center">
                    <div className={`inline-flex items-center px-3 py-1 rounded-full border ${theme === 'dark' ? 'bg-blue-500/10 border-blue-500/20' : 'bg-blue-50 border-blue-100'}`}>
                      <span className="w-1.5 h-1.5 rounded-full bg-blue-500 mr-2 animate-pulse"></span>
                      <span className={`text-[9px] font-black uppercase tracking-widest ${theme === 'dark' ? 'text-blue-400' : 'text-blue-600'}`}>Operational Workflow Engine</span>
                    </div>
                  </div>
                </div>
              </div>

              <div className="flex flex-wrap items-center gap-4 w-full xl:w-auto">
                <button onClick={fetchDocuments} className="p-4 bg-white hover:bg-slate-50 text-slate-500 rounded-2xl border border-slate-200 transition-all active:scale-95">
                  <RefreshCw size={20} className={isLoading ? 'animate-spin' : ''} />
                </button>
                <div className="flex-1 xl:flex-none relative">
                  <Search size={18} className="absolute left-4 top-1/2 -translate-y-1/2 text-slate-400" />
                  <input id="field-duvnf" name="field-duvnf" 
                    type="text" 
                    value={searchQuery}
                    onChange={(e) => setSearchQuery(e.target.value)}
                    placeholder="Search Job / SN / Entity..." 
                    className="w-full xl:w-64 pl-12 pr-4 py-4 bg-white border border-slate-200 rounded-2xl text-sm font-bold text-slate-700 placeholder:text-slate-400 focus:ring-4 focus:ring-blue-500/10 focus:border-blue-500/30 transition-all outline-none"
                  />
                </div>
                <Link href="/sjr/create" className="px-8 py-4 bg-slate-900 hover:bg-black text-white rounded-2xl font-black text-[10px] uppercase tracking-widest transition-all shadow-xl shadow-slate-900/10 active:scale-95 flex items-center">
                  <Plus size={18} className="mr-3 text-blue-400" /> Issue SJR
                </Link>
              </div>
            </div>

            {/* Metrics Ribbon */}
            <div className="grid grid-cols-1 md:grid-cols-3 gap-6">
              {[
                { label: "Total Assignments", value: documents.length, icon: Database, color: "blue" },
                { label: "Repair Tasks", value: documents.filter(d => d.request_type === 'repair').length, icon: Wrench, color: "orange" },
                { label: "Calibration Matrix", value: documents.filter(d => d.request_type === 'calibration').length, icon: Settings2, color: "purple" },
              ].map((item, i) => (
                <div key={i} className="premium-card p-6 flex items-center space-x-5">
                  <div className={`w-12 h-12 rounded-xl bg-${item.color}-50 text-${item.color}-600 flex items-center justify-center`}>
                    <item.icon size={20} />
                  </div>
                  <div>
                    <p className="text-[10px] font-black text-slate-400 uppercase tracking-widest mb-1">{item.label}</p>
                    <p className="text-xl font-black text-slate-900">{isLoading ? "---" : item.value}</p>
                  </div>
                </div>
              ))}
            </div>

            {/* Filter Tabs */}
            <div className="flex p-1.5 bg-slate-200/50 rounded-2xl w-fit">
              {[
                { id: "", label: "All Assignments", icon: Database },
                { id: "repair", label: "Repair / Perbaikan", icon: Wrench },
                { id: "calibration", label: "Calibration / Kalibrasi", icon: Settings2 },
              ].map((tab) => (
                <button
                  key={tab.id}
                  onClick={() => setTypeFilter(tab.id)}
                  className={`flex items-center px-6 py-3 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all duration-300 ${
                    typeFilter === tab.id
                      ? "bg-white text-blue-600 shadow-sm"
                      : "text-slate-500 hover:text-slate-700 hover:bg-slate-200"
                  }`}
                >
                  <tab.icon size={14} className="mr-2" />
                  {tab.label}
                </button>
              ))}
            </div>

            {/* Matrix Table */}
            <div className="premium-card overflow-hidden">
              <div className="px-8 py-6 bg-slate-900 text-white flex justify-between items-center">
                <div className="flex items-center space-x-3">
                  <div className="w-2 h-2 rounded-full bg-blue-400 animate-pulse"></div>
                  <span className="text-[10px] font-black uppercase tracking-[0.2em]">Service Job Registry Node</span>
                </div>
                <div className="text-[10px] font-black text-slate-500 uppercase tracking-widest">
                  Secure Operational Stream v4.2
                </div>
              </div>

              <div className="overflow-x-auto custom-scrollbar">
                <table className="w-full border-collapse">
                  <thead>
                    <tr className="bg-slate-50 border-b border-slate-100">
                      <th className="px-8 py-5 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em] w-16">Index</th>
                      <th className="px-8 py-5 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Job Identifier / Ref</th>
                      <th className="px-8 py-5 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Type</th>
                      <th className="px-8 py-5 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Entity / Customer</th>
                      <th className="px-8 py-5 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Assignment Details</th>
                      <th className="px-8 py-5 text-left text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Asset Specs (ESN)</th>
                      <th className="px-8 py-5 text-center text-[9px] font-black text-slate-400 uppercase tracking-[0.2em]">Actions</th>
                    </tr>
                  </thead>
                  <tbody className="divide-y divide-slate-50">
                    {isLoading ? (
                      <tr>
                        <td colSpan={7} className="py-32">
                          <div className="flex flex-col items-center justify-center">
                            <RefreshCw size={48} className="text-blue-500 animate-spin mb-4" />
                            <p className="text-[10px] font-black text-slate-300 uppercase tracking-[0.4em]">Deciphering Data Node...</p>
                          </div>
                        </td>
                      </tr>
                    ) : filteredDocs.length === 0 ? (
                      <tr>
                        <td colSpan={7} className="py-32">
                          <div className="flex flex-col items-center justify-center opacity-30">
                            <FileCog size={64} className="mb-4" />
                            <p className="text-sm font-bold text-slate-400 uppercase tracking-widest">No service jobs found</p>
                          </div>
                        </td>
                      </tr>
                    ) : (
                      filteredDocs.map((doc, idx) => (
                        <tr key={doc.id} className="group hover:bg-blue-50/30 transition-all duration-300">
                          <td className="px-8 py-6">
                            <span className="text-xs font-black text-slate-300">{idx + 1}</span>
                          </td>
                          <td className="px-8 py-6">
                            <div className="flex flex-col">
                              <span className="text-xs font-black text-blue-600 group-hover:scale-105 inline-block transition-transform">{doc.ref || "N/A"}</span>
                              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest">{doc.date?.split("T")[0]}</span>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            {doc.request_type === 'calibration' ? (
                              <span className="inline-flex items-center px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest bg-purple-50 text-purple-600">
                                <Settings2 size={10} className="mr-1.5" /> Kalibrasi
                              </span>
                            ) : (
                              <span className="inline-flex items-center px-3 py-1 rounded-lg text-[9px] font-black uppercase tracking-widest bg-orange-50 text-orange-600">
                                <Wrench size={10} className="mr-1.5" /> Perbaikan
                              </span>
                            )}
                          </td>
                          <td className="px-8 py-6">
                            <span className="text-xs font-black text-slate-700 uppercase">{doc.customer_name || "Unknown Entity"}</span>
                          </td>
                          <td className="px-8 py-6">
                            <div className="flex flex-col max-w-[200px]">
                              <span className="text-xs font-black text-slate-800 truncate">{doc.job_name}</span>
                              <span className="text-[9px] font-bold text-slate-400 uppercase tracking-widest mt-1">{doc.component || "---"}</span>
                            </div>
                          </td>
                          <td className="px-8 py-6">
                            <div className="flex flex-col">
                              <span className="text-xs font-bold text-slate-600">{doc.engine_brand} {doc.engine_model}</span>
                              <div className="flex items-center space-x-1 mt-1 text-[9px] font-black text-blue-500 bg-blue-50 px-2 py-0.5 rounded-md w-fit">
                                <Zap size={10} /> <span>SN: {doc.esn}</span>
                              </div>
                            </div>
                          </td>
                          <td className="px-8 py-6 text-center">
                            <div className="flex items-center justify-center space-x-2">
                              <a href={`/api/service-job-iom/${doc.id}/pdf`} target="_blank" className="w-9 h-9 rounded-xl bg-slate-50 text-slate-400 hover:bg-rose-500 hover:text-white transition-all flex items-center justify-center">
                                <FileDown size={16} />
                              </a>
                              <button onClick={() => handleDelete(doc.id)} className="w-9 h-9 rounded-xl bg-slate-50 text-slate-400 hover:bg-rose-100 hover:text-rose-600 transition-all flex items-center justify-center">
                                <Trash2 size={16} />
                              </button>
                              <Link href={`/sjr/detail?id=${doc.id}`} className="w-9 h-9 rounded-xl bg-slate-50 text-slate-400 hover:bg-blue-600 hover:text-white transition-all flex items-center justify-center">
                                <ArrowUpRight size={16} />
                              </Link>
                            </div>
                          </td>
                        </tr>
                      ))
                    )}
                  </tbody>
                </table>
              </div>
            </div>

          </div>
        </main>
      </div>
    </div>
  );
}
