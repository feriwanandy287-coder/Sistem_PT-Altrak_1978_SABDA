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
  Plus,
  Trash2,
  Building2,
  Layers,
  Cpu,
  ClipboardList,
  ChevronRight,
  Download,
  Zap,
  ShieldCheck,
  Clock,
  CheckCircle2
} from "lucide-react";
import Link from "next/link";
import Image from "next/image";
import { apiClient } from "@/lib/api-client";
import { useToast } from "@/context/ToastContext";

interface EquipmentRow {
  no: number;
  brand: string;
  model: string;
  serial_number: string;
  qty: number;
  mhp_no: string;
}

function ISRDetailContent() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const { toast } = useToast();
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const router = useRouter();
  const searchParams = useSearchParams();
  const id = searchParams.get("id");
  const mode = searchParams.get("mode") || "view";

  const [formData, setFormData] = useState({
    to: "",
    from: "",
    cc: "",
    product_mgr: "",
    charge_to: "",
    customer: "",
    equipment_location: "",
    spjb_no: "",
    description: "",
    status: "draft",
    ref: "",
    date: "",
    manager_name: "",
    dept_mgr_name: "",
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

  const [equipments, setEquipments] = useState<EquipmentRow[]>([]);
  const [isLoading, setIsLoading] = useState(true);
  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [mounted, setMounted] = useState(false);

  // Track mount state separately
  useEffect(() => {
    setMounted(true);
  }, []);

  useEffect(() => {
    setIsSaved(false);
  }, [formData, checklist, equipments]);

  useEffect(() => {
    // id comes from URL params set in a separate useEffect
    // When id is null, it means params haven't been read yet — keep loading
    // Only stop loading when mounted AND (id is set OR id is definitively absent)
    if (!mounted) return;
    if (id === null) return; // Still waiting for URL params to be parsed

    const fetchISR = async () => {
      try {
        const res = await apiClient(`/api/sr/${id}`);
        if (res.ok) {
          const { data } = await res.json();
          setFormData({
            to: data.to || "",
            from: data.from || "",
            cc: data.cc || "",
            product_mgr: data.product_mgr || "",
            charge_to: data.charge_to || "",
            customer: data.customer || "",
            equipment_location: data.equipment_location || "",
            spjb_no: data.sales_agreement_no || "",
            description: data.description || "",
            status: data.status || "draft",
            ref: data.ref || "",
            date: data.date || "",
            manager_name: data.approved_by || "",
            dept_mgr_name: data.dept_mgr || "",
          });

          if (data.checklist) {
            setChecklist({
              pre_delivery_check: data.checklist.pre_delivery_check,
              delivery_check: data.checklist.delivery_check,
              periodic_maintenance: data.checklist.periodic_maintenance,
              repair: data.checklist.repair,
              assemble: data.checklist.assemble,
              recondition: data.checklist.recondition,
              training: data.checklist.training,
              other: data.checklist.other,
              unit: data.checklist.unit,
              panel_cabel: data.checklist.panel_cabel,
              fuel_tank: data.checklist.fuel_tank,
              exhaust_system: data.checklist.exhaust_system,
              front_attachment: data.checklist.front_attachment,
              rear_attachment: data.checklist.rear_attachment,
              manuals: data.checklist.manuals,
              others: data.checklist.others,
            });
          }

          if (data.equipments) {
            setEquipments(data.equipments.map((e: any) => ({
              no: e.no,
              brand: e.brand,
              model: e.model,
              serial_number: e.serial_number,
              qty: e.qty,
              mhp_no: e.mhp_no
            })));
          }
        }
      } catch (error) {
        console.error("Fetch error:", error);
      } finally {
        setIsLoading(false);
      }
    };

    fetchISR();
  }, [id, mounted]);

  const calculateProgress = () => {
    let filled = 0;
    const total = 10;
    if (formData.to) filled++;
    if (formData.from) filled++;
    if (formData.charge_to) filled++;
    if (formData.customer) filled++;
    if (formData.equipment_location) filled++;
    if (formData.spjb_no) filled++;
    if (formData.description) filled++;
    if (formData.manager_name) filled++;
    if (formData.dept_mgr_name) filled++;
    if (Object.values(checklist).some(v => v)) filled++;
    return Math.round((filled / total) * 100);
  };
  const progress = calculateProgress();

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement>) => {
    if (mode === "view") return;
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handleChecklistChange = (field: keyof typeof checklist) => {
    if (mode === "view") return;
    setChecklist(prev => ({ ...prev, [field]: !prev[field] }));
  };

  const updateEquipment = (index: number, field: keyof EquipmentRow, value: any) => {
    if (mode === "view") return;
    const updated = [...equipments];
    (updated[index] as any)[field] = value;
    setEquipments(updated);
  };

  const removeEquipment = (index: number) => {
    if (mode === "view") return;
    if (equipments.length > 1) {
      const updated = equipments.filter((_, i) => i !== index);
      const reindexed = updated.map((item, i) => ({ ...item, no: i + 1 }));
      setEquipments(reindexed);
    }
  };

  const addEquipmentRow = () => {
    if (mode === "view") return;
    setEquipments([...equipments, {
      no: equipments.length + 1,
      brand: "",
      model: "",
      serial_number: "",
      qty: 1,
      mhp_no: ""
    }]);
  };

  const handleSubmit = async () => {
    if (!formData.customer || !formData.customer.trim()) {
      toast("Customer Name is required", "error");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        to: formData.to,
        from: formData.from,
        cc: formData.cc,
        product_mgr: formData.product_mgr,
        charge_to: formData.charge_to,
        customer: formData.customer,
        equipment_location: formData.equipment_location,
        spjb_no: formData.spjb_no,
        description: formData.description,
        status: formData.status,
        approved_by: formData.manager_name,
        dept_mgr: formData.dept_mgr_name,
        checklist,
        equipments,
      };

      const res = await apiClient(`/api/sr/${id}`, {
        method: "PUT",
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setIsSaved(true);
        toast("Changes saved successfully", "success");
        setTimeout(() => {
          window.location.href = `/isr/detail?id=${id}&mode=view`;
        }, 1500);
      } else {
        const err = await res.json();
        toast("Failed to save changes: " + (err.message || "Unknown error"), "error");
      }
    } catch (error: any) {
      console.error("Update error:", error);
      toast("Failed to save changes: Connection error", "error");
    } finally {
      setIsSaving(false);
    }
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

    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Internal Service Requisition</title></head><body>";
    const footer = "</body></html>";
    const sourceHTML = header + clone.innerHTML + footer;

    try {
      const blob = new Blob([sourceHTML], { type: "application/msword;charset=utf-8" });
      const url = window.URL.createObjectURL(blob);
      const fileDownload = document.createElement("a");
      document.body.appendChild(fileDownload);
      fileDownload.href = url;
      fileDownload.download = 'ISR_Document.doc';
      fileDownload.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(fileDownload);
      toast("Word export successful", "success");
    } catch (err: any) {
      console.error("Word export failed:", err);
      toast("Word export failed", "error");
    }
  };

  if (isLoading || !mounted) {
    return (
      <div className={`min-h-screen flex items-center justify-center transition-colors duration-500 ${theme === 'dark' ? 'bg-[#020617]' : 'bg-slate-50'
        }`}>
        <div className="flex flex-col items-center">
          <RefreshCw className="text-purple-500 animate-spin w-12 h-12 mb-4" />
          <p className="text-[10px] font-black uppercase tracking-[0.3em] text-slate-400">Syncing Node...</p>
        </div>
      </div>
    );
  }

  return (
    <div className={`min-h-screen flex relative font-inter overflow-hidden print:overflow-visible print:bg-white transition-colors duration-500 ${theme === "dark" ? "bg-[#020617] text-white" : "bg-slate-50 text-slate-900"
      }`}>
      <style type="text/css" media="print">
        {`
          @page { size: A4 portrait; margin: 0 !important; }
          body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: white !important; margin: 0 !important; padding: 0 !important; }
          @media print {
            #document-preview-content {
              padding: 8mm !important;
              height: auto !important;
              width: 210mm !important;
              zoom: 0.88;
              min-height: 0 !important;
              overflow: visible !important;
              break-inside: avoid;
            }
            td, th { padding-top: 2px !important; padding-bottom: 2px !important; }
          }
        `}
      </style>
      <div className="print:hidden z-[60]">
        <Sidebar />
      </div>

      <div className={`flex-1 flex flex-col transition-all duration-500 min-h-screen relative overflow-hidden print:overflow-visible print:ml-0 print:block ${isSidebarCollapsed ? "sm:ml-20" : "sm:ml-72"
        }`}>
        <div className="sticky top-0 z-[40] print:hidden">
          <Navbar />
        </div>

        <main className="flex-1 flex overflow-hidden print:block print:overflow-visible print:w-full">
          {/* Left Panel: Edit Form */}
          <div className={`${mode === 'edit' ? 'w-full lg:w-5/12 xl:w-[45%] p-8' : 'w-0 invisible overflow-hidden p-0'} overflow-y-auto custom-scrollbar print:hidden transition-all duration-500 border-r ${theme === 'dark' ? 'bg-slate-900/50 border-white/5' : 'bg-white border-slate-200 shadow-inner'
            }`}>
            <div className="flex items-center justify-between mb-10">
              <div className="flex items-center space-x-4">
                <Link href={`/isr/detail?id=${id}&mode=view`} className={`p-3 rounded-2xl transition-all active:scale-95 ${theme === 'dark' ? 'hover:bg-white/5 text-slate-400' : 'hover:bg-slate-100 text-slate-500'
                  }`}>
                  <ArrowLeft size={20} />
                </Link>
                <div className="flex flex-col">
                  <h2 className="text-2xl font-black tracking-tight uppercase">ISR</h2>
                </div>
              </div>
              <button
                onClick={handleSubmit}
                disabled={isSaving || isSaved}
                className={`flex items-center px-8 py-4 rounded-2xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl active:scale-95 disabled:opacity-50 ${isSaved
                    ? "bg-emerald-500 text-white cursor-default"
                    : "bg-slate-900 dark:bg-purple-600 text-white hover:bg-black dark:hover:bg-purple-500 shadow-slate-900/10"
                  }`}
              >
                {isSaving ? <RefreshCw size={18} className="mr-3 animate-spin" /> : isSaved ? <CheckCircle2 size={18} className="mr-3" /> : <Save size={18} className="mr-3 text-purple-400 dark:text-white" />}
                {isSaving ? "Synchronizing..." : isSaved ? "Saved" : "Save Data"}
              </button>
            </div>

            {/* Progress Bar */}
            <div className="mb-6">
              <div className="flex justify-between items-end mb-2">
                <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">Draft Completion</span>
                <span className="text-[10px] font-black text-purple-500">{progress}%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-white/5 rounded-full h-1.5 overflow-hidden flex">
                <div
                  className="bg-purple-500 h-full transition-all duration-1000 ease-out relative"
                  style={{ width: `${progress}%` }}
                >
                  <div className="absolute top-0 right-0 bottom-0 left-0 bg-white/20 animate-pulse"></div>
                </div>
              </div>
            </div>

            <div className="space-y-12">
              {/* Top Section Headers */}
              <section className="grid grid-cols-2 gap-8">
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">To</label>
                    <input name="to" value={formData.to} onChange={handleInputChange} className={`w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-purple-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                      }`} placeholder="Department" />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">From</label>
                    <input name="from" value={formData.from} onChange={handleInputChange} className={`w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-purple-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                      }`} placeholder="Department" />
                  </div>
                </div>
                <div className="space-y-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Charge To</label>
                    <input name="charge_to" value={formData.charge_to} onChange={handleInputChange} className={`w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-purple-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                      }`} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">CC (*)</label>
                    <input name="cc" value={formData.cc} onChange={handleInputChange} className={`w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-purple-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                      }`} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Product Mgr.</label>
                    <input name="product_mgr" value={formData.product_mgr} onChange={handleInputChange} className={`w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-purple-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                      }`} />
                  </div>
                </div>
              </section>

              {/* Service Type Checkboxes */}
              <section className="space-y-6">
                <div className={`flex items-center space-x-3 border-b pb-4 ${theme === 'dark' ? 'border-white/5' : 'border-slate-100'}`}>
                  <div className="w-10 h-10 rounded-xl bg-purple-600/10 text-purple-500 flex items-center justify-center">
                    <ClipboardList size={20} />
                  </div>
                  <h3 className="text-sm font-black uppercase tracking-widest">Service Categories</h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { id: 'pre_delivery_check', label: 'Pre Delivery Check' },
                    { id: 'assemble', label: 'Assemble / Disassemble' },
                    { id: 'delivery_check', label: 'Delivery Check / Start Up' },
                    { id: 'recondition', label: 'Recondition / Overhaul' },
                    { id: 'periodic_maintenance', label: 'Periodic Maintenance' },
                    { id: 'training', label: 'Training' },
                    { id: 'repair', label: 'Repair' },
                    { id: 'other', label: 'Other,' },
                  ].map(item => (
                    <label key={item.id} className={`flex items-center space-x-3 p-4 rounded-2xl border cursor-pointer transition-all group ${theme === 'dark' ? 'bg-white/5 border-white/5 hover:bg-white/10' : 'bg-slate-50 border-slate-100 hover:bg-white hover:shadow-xl'
                      }`}>
                      <input id="field-5u45h" name="field-5u45h"
                        type="checkbox"
                        checked={(checklist as any)[item.id]}
                        onChange={() => handleChecklistChange(item.id as any)}
                        className="w-5 h-5 rounded-lg text-purple-600 border-slate-300 focus:ring-purple-500 transition-all"
                      />
                      <span className="text-[11px] font-black uppercase tracking-widest text-slate-500 group-hover:text-purple-500 transition-colors">{item.label}</span>
                    </label>
                  ))}
                </div>
              </section>

              {/* Customer & Equipment */}
              <section className="space-y-6">
                <div className={`flex items-center space-x-3 border-b pb-4 ${theme === 'dark' ? 'border-white/5' : 'border-slate-100'}`}>
                  <div className="w-10 h-10 rounded-xl bg-teal-600/10 text-teal-500 flex items-center justify-center">
                    <Building2 size={20} />
                  </div>
                  <h3 className="text-sm font-black uppercase tracking-widest">Operational Identity</h3>
                </div>
                <div className="grid grid-cols-1 gap-6">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Customer</label>
                    <input name="customer" value={formData.customer} onChange={handleInputChange} className={`w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-teal-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                      }`} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Equipment Location</label>
                    <input name="equipment_location" value={formData.equipment_location} onChange={handleInputChange} className={`w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-teal-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                      }`} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">S.P.J.B. NO. (*)</label>
                    <input name="spjb_no" value={formData.spjb_no} onChange={handleInputChange} className={`w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none focus:ring-4 focus:ring-teal-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                      }`} />
                  </div>
                </div>
              </section>

              {/* Scope of Supply */}
              <section className="space-y-6">
                <div className={`flex items-center space-x-3 border-b pb-4 ${theme === 'dark' ? 'border-white/5' : 'border-slate-100'}`}>
                  <div className="w-10 h-10 rounded-xl bg-orange-600/10 text-orange-500 flex items-center justify-center">
                    <Layers size={20} />
                  </div>
                  <h3 className="text-sm font-black uppercase tracking-widest">Scope of Supply (*)</h3>
                </div>
                <div className="grid grid-cols-2 gap-4">
                  {[
                    { id: 'unit', label: 'Unit' },
                    { id: 'front_attachment', label: 'Front Attachment,' },
                    { id: 'panel_cabel', label: 'Panel & Cabel' },
                    { id: 'rear_attachment', label: 'Rear Attachment,' },
                    { id: 'fuel_tank', label: 'Fuel Tank' },
                    { id: 'manuals', label: 'Manuals,' },
                    { id: 'exhaust_system', label: 'Exhaust System' },
                    { id: 'others', label: 'Others,' },
                  ].map(item => (
                    <label key={item.id} className={`flex items-center space-x-3 p-4 rounded-2xl border cursor-pointer transition-all group ${theme === 'dark' ? 'bg-white/5 border-white/5 hover:bg-white/10' : 'bg-slate-50 border-slate-100 hover:bg-white hover:shadow-xl'
                      }`}>
                      <input id="field-qzijo" name="field-qzijo"
                        type="checkbox"
                        checked={(checklist as any)[item.id]}
                        onChange={() => handleChecklistChange(item.id as any)}
                        className="w-5 h-5 rounded-lg text-orange-600 border-slate-300 focus:ring-orange-500 transition-all"
                      />
                      <span className="text-[11px] font-black uppercase tracking-widest text-slate-500 group-hover:text-orange-500 transition-colors">{item.label}</span>
                    </label>
                  ))}
                </div>
              </section>

              {/* Equipment Data Table */}
              <section className="space-y-6 pb-20">
                <div className={`flex items-center justify-between border-b pb-4 ${theme === 'dark' ? 'border-white/5' : 'border-slate-100'}`}>
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-blue-600/10 text-blue-500 flex items-center justify-center">
                      <Cpu size={20} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest">Equipment Cluster</h3>
                  </div>
                  <button onClick={addEquipmentRow} className="p-3 bg-blue-600/10 hover:bg-blue-600 text-blue-600 hover:text-white rounded-xl transition-all active:scale-95 shadow-sm">
                    <Plus size={18} />
                  </button>
                </div>

                <div className="space-y-4">
                  {equipments.map((eq, idx) => (
                    <div key={idx} className={`p-6 rounded-3xl border relative group transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 hover:bg-white/10' : 'bg-slate-50 border-slate-100 hover:bg-white hover:shadow-xl'
                      }`}>
                      <div className="absolute -left-3 top-1/2 -translate-y-1/2 w-8 h-8 rounded-full bg-white dark:bg-slate-800 border border-slate-200 dark:border-white/10 flex items-center justify-center text-[10px] font-black text-slate-400 shadow-sm">
                        {eq.no}
                      </div>
                      <div className="grid grid-cols-1 md:grid-cols-2 lg:grid-cols-5 gap-4">
                        <div className="space-y-1">
                          <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">Brand</label>
                          <input id="field-ukgcm" name="field-ukgcm" value={eq.brand} onChange={(e) => updateEquipment(idx, 'brand', e.target.value)} className={`w-full px-4 py-3 rounded-xl text-xs font-bold outline-none transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-white border-slate-200 text-slate-700'
                            }`} />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">Model</label>
                          <input id="field-s3983" name="field-s3983" value={eq.model} onChange={(e) => updateEquipment(idx, 'model', e.target.value)} className={`w-full px-4 py-3 rounded-xl text-xs font-bold outline-none transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-white border-slate-200 text-slate-700'
                            }`} />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">S/N</label>
                          <input id="field-yu46c" name="field-yu46c" value={eq.serial_number} onChange={(e) => updateEquipment(idx, 'serial_number', e.target.value)} className={`w-full px-4 py-3 rounded-xl text-xs font-bold outline-none transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-white border-slate-200 text-slate-700'
                            }`} />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">Qty</label>
                          <input id="field-bry3r" name="field-bry3r" type="number" value={eq.qty} onChange={(e) => updateEquipment(idx, 'qty', parseInt(e.target.value))} className={`w-full px-4 py-3 rounded-xl text-xs font-bold outline-none transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-white border-slate-200 text-slate-700'
                            }`} />
                        </div>
                        <div className="space-y-1">
                          <label className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1">MHP NO.</label>
                          <div className="flex items-center space-x-2">
                            <input id="field-ui6ny" name="field-ui6ny" value={eq.mhp_no} onChange={(e) => updateEquipment(idx, 'mhp_no', e.target.value)} className={`flex-1 px-4 py-3 rounded-xl text-xs font-bold outline-none transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-white border-slate-200 text-slate-700'
                              }`} />
                            {equipments.length > 1 && (
                              <button onClick={() => removeEquipment(idx)} className="p-3 text-slate-300 hover:text-rose-500 transition-colors">
                                <Trash2 size={18} />
                              </button>
                            )}
                          </div>
                        </div>
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Description & Signatures */}
              <section className="space-y-8 pb-32">
                <div className="space-y-2">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Description (**)</label>
                  <textarea name="description" value={formData.description} onChange={handleInputChange} rows={4} className={`w-full px-5 py-4 rounded-3xl text-sm font-bold outline-none focus:ring-4 focus:ring-purple-500/10 transition-all resize-none ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                    }`} />
                </div>

                <div className="grid grid-cols-2 gap-8">
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Received By (Manager)</label>
                    <input name="manager_name" value={formData.manager_name} onChange={handleInputChange} className={`w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                      }`} />
                  </div>
                  <div className="space-y-2">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1">Requested By (Dept Mgr)</label>
                    <input name="dept_mgr_name" value={formData.dept_mgr_name} onChange={handleInputChange} className={`w-full px-5 py-4 rounded-2xl text-sm font-bold outline-none ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white' : 'bg-slate-50 border-slate-100 text-slate-700'
                      }`} />
                  </div>
                </div>
              </section>
            </div>
          </div>

          {/* Right Panel: A4 Live Preview */}
          <div className={`flex-col items-center py-10 px-4 overflow-y-auto custom-scrollbar relative transition-all duration-500 bg-slate-800 print:flex print:w-full print:bg-white print:p-0 print:m-0 print:overflow-visible ${mode === 'view' ? 'flex w-full' : 'hidden lg:flex lg:w-7/12 xl:w-[55%]'
            }`}>
            <div className="sticky top-0 z-20 flex items-center justify-between w-full max-w-[210mm] mb-8 bg-slate-800/50 backdrop-blur-xl p-4 rounded-3xl border border-white/5 shadow-2xl print:hidden">
              <div className="flex items-center space-x-2">
                {mode === 'view' && (
                  <Link href="/isr" className="flex items-center px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all backdrop-blur-md active:scale-90">
                    <ArrowLeft size={16} className="mr-2" /> Registry
                  </Link>
                )}
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-[10px] font-black text-white uppercase tracking-widest">
                  {mode === 'edit' ? 'Live Document Preview' : 'Document Analysis Mode'}
                </span>
              </div>
              <div className="flex space-x-3">
                {mode === 'view' && (
                  <Link href={`/isr/detail?id=${id}&mode=edit`} className="flex items-center px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-900/20 active:scale-90">
                    <FileEdit size={16} className="mr-2" /> Modify
                  </Link>
                )}
                <button onClick={handleExportWord} className="flex items-center px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
                  <Download size={16} className="xl:mr-2" /> <span className="hidden xl:inline-block">Export Word</span>
                </button>
                <button onClick={() => window.print()} className="flex items-center px-6 py-3 bg-purple-600 hover:bg-purple-500 text-white shadow-lg shadow-purple-500/30 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
                  <Printer size={16} className="mr-2" /> <span>PDF / Print</span>
                </button>
              </div>
            </div>

            <div className="relative group w-full flex justify-center overflow-x-auto pb-20 print:p-0 print:m-0 print:overflow-visible">
              <div
                id="document-preview-content"
                className={`w-[210mm] min-h-[297mm] print:min-h-0 print:h-auto print:w-full print:max-w-none print:p-0 print:border-none print:shadow-none bg-white shadow-2xl p-[15mm] text-[#111] flex flex-col font-serif relative overflow-hidden transition-all duration-500 origin-top border-t-8 border-slate-900 ${mode === 'view' ? 'scale-[0.95] xl:scale-[0.95]' : 'scale-[0.6] lg:scale-[0.7] xl:scale-[0.85]'} print:scale-100 animate-in fade-in slide-in-from-bottom-8 mx-auto`}
              >
                {(mode === "edit" && !isSaved) && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-0 print:hidden">
                    <div className="text-[120px] font-black text-slate-200 -rotate-45 opacity-40 tracking-[0.2em] uppercase select-none">
                      DRAFT
                    </div>
                  </div>
                )}
                <div className="relative z-10 flex-1 flex flex-col">
                  {/* Official Header matching IOM proportions */}
                  <div className="grid grid-cols-[80px_1fr_80px] items-center mb-6 print:mb-4 pt-4">
                    <div className="flex justify-start">
                      <Image src="/assets/img/sabda-logo.png" alt="Logo" width={80} height={80} className="object-contain" />
                    </div>
                    <div className="text-center px-4 flex justify-center">
                      <div className="border border-black shadow-[2px_2px_0px_rgba(0,0,0,1)] px-6 py-2 bg-white">
                        <h1 className="text-[14px] sm:text-[16px] font-bold tracking-[0.1em] text-black uppercase font-serif whitespace-nowrap leading-none">
                          INTERNAL SERVICE REQUISITION
                        </h1>
                      </div>
                    </div>
                    <div className="w-[80px]"></div> {/* Spacer for perfect horizontal centering */}
                  </div>

                  {/* Precise Info Matrix with 6-column grid for perfect alignment */}
                  <div className="grid grid-cols-[85px_15px_1fr_100px_15px_1fr] gap-y-2.5 print:gap-y-1.5 text-[11px] mb-6 print:mb-4 items-start">
                    {/* Row 1 */}
                    <div className="font-black uppercase whitespace-nowrap text-slate-500">TO</div>
                    <div className="font-black text-center text-slate-500">:</div>
                    <div className="font-bold truncate">{formData.to || "________________________"}</div>

                    <div className="font-black uppercase whitespace-nowrap pl-6 text-slate-500">REF</div>
                    <div className="font-black text-center text-slate-500">:</div>
                    <div className="font-black truncate text-blue-600">{formData.ref || "________________________"}</div>

                    {/* Row 2 */}
                    <div className="font-black uppercase whitespace-nowrap text-slate-500">FROM</div>
                    <div className="font-black text-center text-slate-500">:</div>
                    <div className="font-bold truncate">{formData.from || "________________________"}</div>

                    <div className="font-black uppercase whitespace-nowrap pl-6 text-slate-500">DATE</div>
                    <div className="font-black text-center text-slate-500">:</div>
                    <div className="font-bold truncate">{formData.date ? new Date(formData.date).toLocaleDateString('id-ID', { day: '2-digit', month: 'long', year: 'numeric' }) : "________________________"}</div>

                    {/* Row 3 */}
                    <div className="font-black uppercase whitespace-nowrap text-slate-500">CC (*)</div>
                    <div className="font-black text-center text-slate-500">:</div>
                    <div className="font-bold truncate">{formData.cc || "________________________"}</div>

                    <div className="font-black uppercase whitespace-nowrap pl-6 text-slate-500">CHARGE TO</div>
                    <div className="font-black text-center text-slate-500">:</div>
                    <div className="font-bold truncate">{formData.charge_to || "________________________"}</div>

                    {/* Row 4 */}
                    <div className="font-black uppercase whitespace-nowrap text-slate-500 pl-3 text-[10px]">PRODUCT MGR.</div>
                    <div className="font-black text-center text-slate-500">:</div>
                    <div className="font-bold truncate">{formData.product_mgr || "________________________"}</div>

                    <div></div>
                    <div></div>
                    <div></div>
                  </div>

                  {/* Service Categories Grid */}
                  <div className="border-2 border-black grid grid-cols-2 text-[10px] mb-4 print:mb-3">
                    <div className="border-r-2 border-black divide-y-2 divide-black">
                      {[
                        { id: 'pre_delivery_check', label: 'PRE DELIVERY CHECK' },
                        { id: 'delivery_check', label: 'DELIVERY CHECK / START UP' },
                        { id: 'periodic_maintenance', label: 'PERIODIC MAINTENANCE' },
                        { id: 'repair', label: 'REPAIR' },
                      ].map(item => (
                        <div key={item.id} className="flex items-center px-4 py-2 space-x-4">
                          <div className={`w-4 h-4 border-2 border-black flex items-center justify-center font-black ${checklist[item.id as keyof typeof checklist] ? 'bg-black text-white' : ''}`}>
                            {checklist[item.id as keyof typeof checklist] ? 'X' : ''}
                          </div>
                          <span className="font-black">{item.label}</span>
                        </div>
                      ))}
                    </div>
                    <div className="divide-y-2 divide-black">
                      {[
                        { id: 'assemble', label: 'ASSEMBLE / DISASSEMBLE' },
                        { id: 'recondition', label: 'RECONDITION / OVERHAUL' },
                        { id: 'training', label: 'TRAINING' },
                        { id: 'other', label: 'OTHER,' },
                      ].map(item => (
                        <div key={item.id} className="flex items-center px-4 py-2 space-x-4">
                          <div className={`w-4 h-4 border-2 border-black flex items-center justify-center font-black ${checklist[item.id as keyof typeof checklist] ? 'bg-black text-white' : ''}`}>
                            {checklist[item.id as keyof typeof checklist] ? 'X' : ''}
                          </div>
                          <span className="font-black">{item.label}</span>
                        </div>
                      ))}
                    </div>
                  </div>

                  {/* Identification Box */}
                  <div className="border border-black divide-y divide-black text-[11px] mb-4 print:mb-2">
                    <div className="grid grid-cols-[150px_15px_1fr] items-center p-2.5">
                      <span className="font-black uppercase text-slate-500">CUSTOMER</span>
                      <span className="font-black text-center text-slate-500">:</span>
                      <span className="font-black uppercase tracking-wider">{formData.customer || "---"}</span>
                    </div>
                    <div className="grid grid-cols-[150px_15px_1fr] items-center p-2.5">
                      <span className="font-black uppercase text-slate-500">Equipment Location</span>
                      <span className="font-black text-center text-slate-500">:</span>
                      <span className="font-bold">{formData.equipment_location || "---"}</span>
                    </div>
                    <div className="grid grid-cols-[150px_15px_1fr] items-center p-2.5">
                      <span className="font-black uppercase text-slate-500">S.P.J.B. NO. (*)</span>
                      <span className="font-black text-center text-slate-500">:</span>
                      <span className="font-bold">{formData.spjb_no || "---"}</span>
                    </div>
                  </div>

                  {/* Scope Matrix */}
                  <div className="border border-black text-[10px] mb-4 print:mb-2">
                    <div className="border-b border-black p-2 bg-slate-50 font-black uppercase text-slate-500 tracking-wider">
                      SCOPE OF SUPPLY (*)
                    </div>
                    <div className="grid grid-cols-2">
                      <div className="border-r border-black divide-y divide-black">
                        {[
                          { id: 'unit', label: 'UNIT' },
                          { id: 'panel_cabel', label: 'PANEL & CABEL' },
                          { id: 'fuel_tank', label: 'FUEL TANK' },
                          { id: 'exhaust_system', label: 'EXHAUST SYSTEM' },
                        ].map(item => (
                          <div key={item.id} className="flex items-center px-3 py-1.5 space-x-4">
                            <div className={`w-3.5 h-3.5 border border-black flex items-center justify-center font-black ${checklist[item.id as keyof typeof checklist] ? 'bg-black text-white' : ''}`}>
                              {checklist[item.id as keyof typeof checklist] ? 'X' : ''}
                            </div>
                            <span className="font-black">{item.label}</span>
                          </div>
                        ))}
                      </div>
                      <div className="divide-y divide-black">
                        {[
                          { id: 'front_attachment', label: 'FRONT ATTACHMENT,' },
                          { id: 'rear_attachment', label: 'REAR ATTACHMENT,' },
                          { id: 'manuals', label: 'MANUALS,' },
                          { id: 'others', label: 'OTHERS,' },
                        ].map(item => (
                          <div key={item.id} className="flex items-center px-3 py-1.5 space-x-4">
                            <div className={`w-3.5 h-3.5 border border-black flex items-center justify-center font-black ${checklist[item.id as keyof typeof checklist] ? 'bg-black text-white' : ''}`}>
                              {checklist[item.id as keyof typeof checklist] ? 'X' : ''}
                            </div>
                            <span className="font-black">{item.label}</span>
                          </div>
                        ))}
                      </div>
                    </div>
                  </div>

                  {/* Equipment Data Table */}
                  <div className="mb-4 print:mb-2">
                    <div className="inline-block border border-black px-2 py-1 text-[10px] font-black uppercase mb-1.5 bg-slate-50 text-slate-500">
                      EQUIPMENT DATA :
                    </div>
                    <table className="w-full border border-black border-collapse text-[10px]">
                      <thead>
                        <tr className="border-b border-black bg-slate-50">
                          <th rowSpan={2} className="border-r border-black p-1.5 w-10 uppercase text-slate-500">No</th>
                          <th rowSpan={2} className="border-r border-black p-1.5 uppercase text-slate-500">Brand</th>
                          <th colSpan={2} className="border-b-r-2 border-b border-r border-black p-1.5 uppercase tracking-widest text-slate-500">EQUIPMENT</th>
                          <th rowSpan={2} className="border-r border-black p-1.5 w-12 uppercase text-slate-500">Qty</th>
                          <th rowSpan={2} className="p-1.5 uppercase tracking-tighter text-slate-500">MHP No. (*)</th>
                        </tr>
                        <tr className="border-b border-black bg-slate-50">
                          <th className="border-r border-black p-1.5 uppercase tracking-tighter text-slate-500">Model</th>
                          <th className="border-r border-black p-1.5 uppercase tracking-tighter text-slate-500">S/N</th>
                        </tr>
                      </thead>
                      <tbody>
                        {equipments.map((eq, i) => (
                          <tr key={i} className="border-b border-black h-8 text-center font-bold">
                            <td className="border-r border-black">{eq.no}</td>
                            <td className="border-r border-black uppercase text-[9px]">{eq.brand}</td>
                            <td className="border-r border-black uppercase text-[9px]">{eq.model}</td>
                            <td className="border-r border-black uppercase text-[9px]">{eq.serial_number}</td>
                            <td className="border-r border-black">{eq.qty}</td>
                            <td className="uppercase text-[9px]">{eq.mhp_no}</td>
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>

                  {/* Description Box */}
                  <div className="border border-black p-3 print:p-2 min-h-[70px] relative mb-2 print:mb-1">
                    <p className="text-[8px] font-black absolute top-1.5 left-3 opacity-30 uppercase tracking-[0.3em]">DESCRIPTION : (**)</p>
                    <p className="mt-4 text-[11px] leading-relaxed font-bold italic text-slate-700">{formData.description || "--- No additional description provided ---"}</p>
                  </div>

                  <div className="flex justify-between items-start text-[8px] font-black text-slate-400 uppercase tracking-widest mb-6 print:mb-4">
                    <div>* FOR NEW EQUIPMENT ONLY</div>
                    <div>** DETAIL EXPLANATION IF NECESSARY</div>
                  </div>

                  {/* Signatures Cluster matching Gambar 2 */}
                  <div className="mt-6 flex justify-between px-8 text-center">
                    <div className="flex flex-col items-center">
                      <p className="text-[10px] font-black uppercase mb-10 tracking-widest text-slate-500">RECEIVED BY :</p>
                      <div className="w-56 text-center">
                        <p className="text-[10px] font-black uppercase min-h-[16px]">{formData.manager_name || ""}</p>
                        <div className="border-t border-black mt-1 pt-1">
                          <p className="text-[9px] font-black uppercase text-slate-500">MANAGER</p>
                        </div>
                      </div>
                    </div>
                    <div className="flex flex-col items-center">
                      <p className="text-[10px] font-black uppercase mb-10 tracking-widest text-slate-500">REQUESTED BY :</p>
                      <div className="w-64 text-center">
                        <p className="text-[10px] font-black uppercase min-h-[16px]">{formData.dept_mgr_name || ""}</p>
                        <div className="border-t border-black mt-1 pt-1">
                          <p className="text-[9px] font-black uppercase text-slate-500">DEPT. MGR / MARKETING DIV MGR</p>
                        </div>
                      </div>
                    </div>
                  </div>

                  {/* Printing Footer matching Gambar 2 labels */}
                  <div className="mt-6 print:mt-4 grid grid-cols-1 gap-0.5 text-[9px] font-black text-slate-400">
                    <div className="flex items-center space-x-2">
                      <span className="w-12">White</span>
                      <span>(Original)</span>
                      <span>: Service Dept.</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="w-12">Red</span>
                      <span>(1st Copy)</span>
                      <span>: Product Mgr.</span>
                    </div>
                    <div className="flex items-center space-x-2">
                      <span className="w-12">Yellow</span>
                      <span>(2nd Copy)</span>
                      <span>: File Product Dept</span>
                    </div>
                  </div>
                </div>{/* end z-10 wrapper */}
              </div>{/* end document-preview-content */}
            </div>{/* end relative group wrapper */}
          </div>
        </main>
      </div>
    </div>
  );
}

export default function ISRDetailPage() {
  return (
    <Suspense fallback={
      <div className="min-h-screen bg-[#020617] flex items-center justify-center">
        <RefreshCw className="text-purple-500 animate-spin w-12 h-12" />
      </div>
    }>
      <ISRDetailContent />
    </Suspense>
  );
}
