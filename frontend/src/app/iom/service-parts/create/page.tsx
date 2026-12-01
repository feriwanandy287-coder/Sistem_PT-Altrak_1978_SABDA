"use client";

import { useState, useEffect } from "react";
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
  Clock,
  User,
  Settings,
  ShieldCheck,
  Zap,
  ChevronRight,
  Download,
  ClipboardList,
  Layers,
  Cpu,
  Plus,
  Trash2
} from "lucide-react";
import Link from "next/link";
import { useToast } from "@/context/ToastContext";
import Image from "next/image";
import { apiClient } from "@/lib/api-client";

interface EquipmentRow {
  no: number;
  brand: string;
  model: string;
  serial_number: string;
  qty: number;
  mhp_no: string;
}

export default function CreateServicePartsPage() {
  const { toast } = useToast();
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const [formData, setFormData] = useState({
    customer: "",
    engine_unit: "",
    esn_number: "",
    to: "Service Dept – PT.A Banjarmasin",
    from: "Parts Dept – PT.A Banjarmasin",
    cc: "",
    charge_to: "",
    spjb_no: "",
    equipment_location: "",
    description: "",
    spv_name: "Martinda Taofik Akbar",
    spv_position: "SPV",
    status: "draft",
  });

  const [checklist, setChecklist] = useState({
    pre_delivery_check: false,
    delivery_check: false,
    periodic_maintenance: false,
    repair: false,
    assemble: false,
    recondition: false,
    training: false,
    other: false,
    unit: false,
    panel_cabel: false,
    fuel_tank: false,
    exhaust_system: false,
    front_attachment: false,
    rear_attachment: false,
    manuals: false,
    others: false,
  });

  const [equipments, setEquipments] = useState<EquipmentRow[]>([
    { no: 1, brand: "", model: "", serial_number: "", qty: 1, mhp_no: "" }
  ]);

  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [mounted, setMounted] = useState(false);

  const calculateProgress = () => {
    let filled = 0;
    const total = 8;
    if (formData.customer) filled++;
    if (formData.engine_unit) filled++;
    if (formData.esn_number) filled++;
    if (formData.spjb_no) filled++;
    if (formData.equipment_location) filled++;
    if (formData.description) filled++;
    if (Object.values(checklist).some(v => v)) filled++;
    if (equipments.some(eq => eq.brand !== "")) filled++;
    return Math.round((filled / total) * 100);
  };
  const progress = calculateProgress();

  useEffect(() => {
    setIsSaved(false);
  }, [formData, checklist, equipments]);

  useEffect(() => {
    setMounted(true);
    const fetchSettings = async () => {
      try {
        const res = await apiClient("/api/settings");
        if (res.ok) {
          const json = await res.json();
          const settings = json.data || json || {};
          setFormData(prev => ({
            ...prev,
            to: settings.memo_parts_default_to || prev.to,
            from: settings.memo_parts_default_from || prev.from,
          }));
        }
      } catch (err) {
        console.error("Failed to fetch default settings:", err);
      }
    };
    fetchSettings();
  }, []);

  const currentMonth = mounted ? new Date().getMonth() + 1 : 1;
  const romanMonths = ["I", "II", "III", "IV", "V", "VI", "VII", "VIII", "IX", "X", "XI", "XII"];
  const romanMonth = mounted ? romanMonths[Number(currentMonth) - 1] : "II";
  const shortYear = mounted ? String(new Date().getFullYear()).slice(-2) : "26";
  const docRef = mounted ? `001/IOM-BJM/${romanMonth}/${shortYear}` : "001/IOM-BJM/II/26";

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleChecklistChange = (field: keyof typeof checklist) => {
    setChecklist(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const addEquipmentRow = () => {
    setEquipments([...equipments, {
      no: equipments.length + 1,
      brand: "",
      model: "",
      serial_number: "",
      qty: 1,
      mhp_no: ""
    }]);
  };

  const updateEquipment = (index: number, field: keyof EquipmentRow, value: any) => {
    const updated = [...equipments];
    (updated[index] as any)[field] = value;
    setEquipments(updated);
  };

  const removeEquipment = (index: number) => {
    if (equipments.length > 1) {
      const updated = equipments.filter((_, i) => i !== index);
      const reindexed = updated.map((item, i) => ({ ...item, no: i + 1 }));
      setEquipments(reindexed);
    }
  };

  const handleSubmit = async () => {
    if (!formData.customer || !formData.engine_unit || !formData.esn_number) {
      toast("Please fill in Customer, Engine/Unit, and ESN Number", "error");
      return;
    }

    setIsSaving(true);
    try {
      const subject = `Request Pekerjaan Service Replace Part, untuk ${formData.engine_unit}, ESN : ${formData.esn_number}`;

      const payload = {
        ...formData,
        subject: subject,
        ref: docRef,
        date: new Date().toISOString(),
        checklist: checklist,
        equipments: equipments.filter(e => e.brand || e.model),
      };

      const res = await apiClient("/api/service-parts", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setIsSaved(true);
        toast("Service Parts Memo successfully created", "success");
        setTimeout(() => {
          window.location.href = "/iom/service-parts";
        }, 1500);
      } else {
        const err = await res.json();
        toast("Failed to save: " + (err.message || "Unknown error"), "error");
      }
    } catch (error) {
      console.error("Save error:", error);
      toast("An error occurred while saving.", "error");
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

    // Fix tables for MS Word
    const tables = clone.querySelectorAll('table');
    tables.forEach(table => {
      table.setAttribute('border', '1');
      table.style.borderCollapse = 'collapse';
      table.style.width = '100%';
    });

    const cells = clone.querySelectorAll('td, th');
    cells.forEach(cell => {
      if (cell.classList.contains('border-black')) {
        (cell as HTMLElement).style.border = '1px solid black';
      }
      (cell as HTMLElement).style.padding = '4px';
    });

    const imgs = clone.querySelectorAll('img');
    imgs.forEach((img, idx) => {
      const originalImgs = content.querySelectorAll('img');
      const originalImg = originalImgs[idx] as HTMLImageElement;
      if (originalImg) {
        try {
          const canvas = document.createElement("canvas");
          canvas.width = originalImg.naturalWidth || originalImg.width || 160;
          canvas.height = originalImg.naturalHeight || originalImg.height || 60;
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
      img.style.width = '160px';
      img.style.height = '60px';
    });

    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>IOM Service Parts</title></head><body>";
    const footer = "</body></html>";
    const sourceHTML = header + clone.innerHTML + footer;

    try {
      const blob = new Blob([sourceHTML], { type: "application/msword;charset=utf-8" });
      const url = window.URL.createObjectURL(blob);
      const fileDownload = document.createElement("a");
      document.body.appendChild(fileDownload);
      fileDownload.href = url;
      fileDownload.download = 'IOM_Service_Parts.doc';
      fileDownload.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(fileDownload);
      toast("Word export successful", "success");
    } catch (err: any) {
      console.error("Word export failed:", err);
      toast("Word export failed", "error");
    }
  };

  if (!mounted) return null;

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
          {/* Left Panel: Form Input */}
          <div className={`w-full lg:w-5/12 xl:w-[45%] overflow-y-auto custom-scrollbar p-8 transition-colors duration-500 border-r print:hidden ${theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-inner'
            }`}>
            <div className="flex flex-col space-y-8 max-w-2xl mx-auto">
              <div className="flex items-center justify-between">
                <div className="flex items-center space-x-4">
                  <Link href="/iom/service-parts" className={`p-3 rounded-2xl transition-all active:scale-90 ${theme === 'dark' ? 'bg-white/5 text-slate-400 hover:bg-white/10' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                    }`}>
                    <ArrowLeft size={20} />
                  </Link>
                  <h2 className="text-2xl font-black tracking-tight uppercase">Service Part</h2>
                </div>
                <button
                  onClick={handleSubmit}
                  disabled={isSaving}
                  className="flex items-center px-8 py-4 bg-slate-900 dark:bg-blue-600 text-white rounded-2xl text-[10px] font-black uppercase tracking-widest hover:bg-black dark:hover:bg-blue-500 transition-all shadow-xl shadow-slate-900/10 active:scale-95 disabled:opacity-50"
                >
                  {isSaving ? <RefreshCw size={18} className="mr-3 animate-spin" /> : <Save size={18} className="mr-3 text-blue-400 dark:text-white" />}
                  {isSaving ? "Syncing..." : "Save Data"}
                </button>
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

              <div className="space-y-12">
                {/* Basic Info */}
                <section className="space-y-6">
                  <div className={`flex items-center space-x-3 border-b pb-4 ${theme === 'dark' ? 'border-white/5' : 'border-slate-100'}`}>
                    <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-500 flex items-center justify-center">
                      <FileText size={20} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest">Header Information</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">To</label>
                      <input name="to" value={formData.to} onChange={handleInputChange} className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-blue-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                        }`} />
                    </div>
                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">From</label>
                      <input name="from" value={formData.from} onChange={handleInputChange} className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-blue-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                        }`} />
                    </div>
                  </div>
                </section>

                <section className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                  <div className={`flex items-center space-x-3 border-b pb-4 ${theme === 'dark' ? 'border-white/5' : 'border-slate-100'}`}>
                    <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-500 flex items-center justify-center">
                      <Zap size={20} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest">Operational Detail</h3>
                  </div>

                  <div className="grid grid-cols-1 gap-6">
                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">Customer Name</label>
                      <input
                        type="text"
                        name="customer"
                        value={formData.customer}
                        onChange={handleInputChange}
                        placeholder="e.g. PT. Asmin Bara Bronang"
                        className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-blue-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                          }`}
                      />
                    </div>
                    <div className="grid grid-cols-1 md:grid-cols-2 gap-6">
                      <div className="space-y-2 group">
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">Engine / Unit</label>
                        <input name="engine_unit" value={formData.engine_unit} onChange={handleInputChange} placeholder="e.g. Cummins QSK60" className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-blue-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                          }`} />
                      </div>
                      <div className="space-y-2 group">
                        <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">ESN Number</label>
                        <input name="esn_number" value={formData.esn_number} onChange={handleInputChange} placeholder="e.g. 33196421" className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-blue-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                          }`} />
                      </div>
                    </div>
                  </div>
                </section>

                <section className="space-y-6 pb-20">
                  <div className={`flex items-center space-x-3 border-b pb-4 ${theme === 'dark' ? 'border-white/5' : 'border-slate-100'}`}>
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center">
                      <User size={20} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest">Signing Authority</h3>
                  </div>
                  <div className="grid grid-cols-2 gap-6">
                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">Approver Name</label>
                      <input name="spv_name" value={formData.spv_name} onChange={handleInputChange} className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-blue-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                        }`} />
                    </div>
                    <div className="space-y-2 group">
                      <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">Position</label>
                      <input name="spv_position" value={formData.spv_position} onChange={handleInputChange} className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-blue-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                        }`} />
                    </div>
                  </div>
                </section>
              </div>
            </div>
          </div>

          {/* Right Panel: A4 Live Preview */}
          <div className="hidden lg:flex lg:w-7/12 xl:w-[55%] bg-slate-800 flex-col items-center py-10 px-4 overflow-y-auto custom-scrollbar relative print:flex print:w-full print:bg-white print:p-0 print:m-0 print:overflow-visible">
            <div className="sticky top-0 z-20 flex items-center justify-between w-full max-w-[210mm] mb-8 bg-slate-800/50 backdrop-blur-xl p-4 rounded-3xl border border-white/5 shadow-2xl print:hidden">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-[10px] font-black text-white uppercase tracking-widest">Live Preview System</span>
              </div>
              <div className="flex space-x-3">
                <button onClick={handleExportWord} aria-label="Ekspor dokumen ke format Word" className="flex items-center px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
                  <FileEdit size={16} className="xl:mr-2" /> <span className="hidden xl:inline-block">Word</span>
                </button>
                <button onClick={handlePrint} aria-label="Print atau ekspor PDF" className="flex items-center px-6 py-3 bg-blue-600 hover:bg-blue-5 text-white shadow-lg shadow-blue-500/30 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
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
                className="w-[210mm] min-h-[297mm] print:min-h-0 print:h-auto print:w-full print:max-w-none print:p-0 print:border-none print:shadow-none bg-white shadow-2xl p-[15mm] text-[#333] flex flex-col font-serif relative overflow-hidden transition-all duration-500 scale-[0.6] lg:scale-[0.7] xl:scale-[0.85] origin-top print:scale-100 print:shadow-none animate-in fade-in slide-in-from-bottom-8 mx-auto"
              >
                {!isSaved && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-0 print:hidden">
                    <div className="text-[120px] font-black text-slate-200 -rotate-45 opacity-40 tracking-[0.2em] uppercase select-none">
                      DRAFT
                    </div>
                  </div>
                )}
                <div className="relative z-10 flex-1 flex flex-col px-4">
                  {/* Header: Exact Match with Gambar 2 proportions */}
                  <div className="grid grid-cols-[80px_1fr_80px] items-center mb-10 pt-4">
                    <div className="flex justify-start">
                      <Image src="/assets/img/sabda-logo.png" alt="Logo" width={80} height={80} className="object-contain" />
                    </div>
                    <div className="text-center px-4">
                      <h1 className="text-[16px] font-bold tracking-[0.1em] text-black uppercase font-serif whitespace-nowrap leading-none">
                        INTER OFFICE MEMORANDUM
                      </h1>
                    </div>
                    <div className="w-[80px]"></div> {/* Spacer for perfect horizontal centering */}
                  </div>

                  {/* Info Table */}
                  <table className="w-full border border-black border-collapse text-[12px] mb-8">
                    <tbody>
                      <tr className="border-b border-black">
                        <td className="w-[8%] p-2 font-medium border-r border-black">To</td>
                        <td className="w-[47%] p-2 border-r border-black font-medium">: {formData.to}</td>
                        <td className="w-[8%] p-2 font-medium border-r border-black">Date</td>
                        <td className="w-[37%] p-2 font-medium">: {mounted ? new Date().toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) : "---"}</td>
                      </tr>
                      <tr className="border-b border-black">
                        <td className="w-[8%] p-2 font-medium border-r border-black">From</td>
                        <td className="w-[47%] p-2 border-r border-black font-medium">: {formData.from}</td>
                        <td className="w-[8%] p-2 font-medium border-r border-black">Ref</td>
                        <td className="w-[37%] p-2 whitespace-nowrap">: {docRef}</td>
                      </tr>
                      <tr>
                        <td className="w-[10%] p-2 font-medium border-r border-black align-top">Subject</td>
                        <td className="p-2 font-medium leading-relaxed" colSpan={3}>
                          : Request Pekerjaan Service Replace Part, untuk {formData.engine_unit || "................"}, <span> ESN: {formData.esn_number || "........"}</span>
                        </td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Body Content */}
                  <div className="text-[13px] space-y-6 mb-12 leading-relaxed text-black">
                    <p>Dengan hormat,</p>
                    <p className="indent-12 leading-[1.8] text-justify">
                      Sehubungan dengan adanya permintaan customer <strong>{formData.customer || "................"}</strong> untuk Pekerjaan Service Replace Part, untuk Engine <strong>{formData.engine_unit || "................"}</strong>, <span> ESN: <strong>{formData.esn_number || "........"}</strong></span>. Maka bersama ini kami mohon agar job bisa dibuka dan teknisi PT. Altrak1978 Banjarmasin bisa melakukan perbaikan atas Unit tersebut.
                    </p>
                    <p className="leading-[1.8]">
                      Demikianlah informasi dari kami, atas bantuan dan kerjasamanya kami ucapkan terima kasih.
                    </p>
                  </div>

                  {/* Closing */}
                  <div className="mt-auto space-y-16 pb-12">
                    <p className="text-[13px] text-black">Salam,</p>
                    <div className="flex flex-col">
                      <p className="font-bold text-[14px] text-black uppercase">{formData.spv_name || "Martinda Taofik Akbar"}</p>
                      <p className="text-[12px] font-medium text-black uppercase mt-1">{formData.spv_position || "SPV"}</p>
                    </div>
                  </div>

                  <div className="absolute bottom-0 left-0 right-0 h-1 bg-slate-100 print:hidden"></div>
                </div>
              </div>
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}
