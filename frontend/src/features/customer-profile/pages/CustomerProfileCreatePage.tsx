"use client";

import { useState, useRef, useEffect } from "react";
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
  RefreshCw
} from "lucide-react";
import { useTheme } from "next-themes";
import { useUIStore } from "@/store/uiStore";
import Link from "next/link";
import Image from "next/image";
import { apiClient } from "@/lib/api-client";
import { useToast } from "@/context/ToastContext";

interface DecisionMaker {
  name: string;
  position: string;
  hpEmail: string;
  level: string;
}

interface Equipment {
  brand: string;
  model: string;
  machineSN: string;
  engineModel: string;
  engineSN: string;
  delDate: string;
}

interface Affiliation {
  name: string;
  address: string;
}

function CustomerProfileCreateSkeleton({ theme }: { theme: string }) {
  return (
    <div className={`min-h-screen flex relative font-inter overflow-hidden print:overflow-visible print:bg-white transition-colors duration-500 ${theme === "dark" ? "bg-[#020617] text-white" : "bg-slate-50 text-slate-900"}`}>
      <div className="print:hidden z-[60]">
        <Sidebar />
      </div>

      <div className={`flex-1 flex flex-col transition-all duration-500 min-h-screen relative overflow-hidden print:overflow-visible print:ml-0 print:block ${theme === "dark" ? "sm:ml-72" : "sm:ml-72"}`}>
        <div className="sticky top-0 z-[40] print:hidden">
          <Navbar />
        </div>

        <main className="flex-1 flex overflow-hidden print:block print:overflow-visible print:w-full">
          <div className={`w-full lg:w-5/12 xl:w-[45%] overflow-y-auto custom-scrollbar p-8 border-r print:hidden ${theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-inner'}`}>
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center space-x-4">
                <div className={`p-3 rounded-2xl ${theme === 'dark' ? 'bg-white/5' : 'bg-slate-100'} animate-pulse`}>
                  <ArrowLeft size={20} className="opacity-0" />
                </div>
                <div className="space-y-2">
                  <div className="h-5 w-40 rounded-full bg-slate-200 dark:bg-white/10 animate-pulse" />
                  <div className="h-3 w-24 rounded-full bg-slate-200 dark:bg-white/10 animate-pulse" />
                </div>
              </div>
              <div className="h-11 w-32 rounded-xl bg-slate-200 dark:bg-white/10 animate-pulse" />
            </div>

            <div className="mb-10 space-y-2">
              <div className="flex justify-between items-end">
                <div className="h-3 w-32 rounded-full bg-slate-200 dark:bg-white/10 animate-pulse" />
                <div className="h-3 w-10 rounded-full bg-slate-200 dark:bg-white/10 animate-pulse" />
              </div>
              <div className="w-full bg-slate-100 dark:bg-white/5 rounded-full h-1.5 overflow-hidden">
                <div className="h-full w-1/3 bg-emerald-500/60 animate-pulse" />
              </div>
            </div>

            <div className="space-y-10 pb-20">
              <div className="space-y-6">
                <div className="flex items-center space-x-3 border-b border-slate-100 dark:border-white/5 pb-4">
                  <div className="w-10 h-10 rounded-xl bg-teal-500/10 animate-pulse" />
                  <div className="h-4 w-40 rounded-full bg-slate-200 dark:bg-white/10 animate-pulse" />
                </div>
                <div className="grid grid-cols-2 gap-6">
                  <div className="col-span-2 space-y-2">
                    <div className="h-3 w-28 rounded-full bg-slate-200 dark:bg-white/10 animate-pulse" />
                    <div className="h-14 rounded-2xl bg-slate-100 dark:bg-white/5 animate-pulse" />
                  </div>
                  <div className="col-span-2 space-y-2">
                    <div className="h-3 w-32 rounded-full bg-slate-200 dark:bg-white/10 animate-pulse" />
                    <div className="h-24 rounded-2xl bg-slate-100 dark:bg-white/5 animate-pulse" />
                  </div>
                  <div className="h-14 rounded-2xl bg-slate-100 dark:bg-white/5 animate-pulse" />
                  <div className="h-14 rounded-2xl bg-slate-100 dark:bg-white/5 animate-pulse" />
                  <div className="h-14 rounded-2xl bg-slate-100 dark:bg-white/5 animate-pulse" />
                  <div className="h-14 rounded-2xl bg-slate-100 dark:bg-white/5 animate-pulse" />
                </div>
              </div>
            </div>
          </div>

          <div className="hidden lg:flex flex-1 items-center justify-center bg-slate-100/60 dark:bg-white/5">
            <div className="text-center space-y-4">
              <div className="mx-auto h-14 w-14 rounded-2xl bg-slate-200 dark:bg-white/10 animate-pulse" />
              <div className="h-4 w-48 rounded-full bg-slate-200 dark:bg-white/10 animate-pulse mx-auto" />
              <div className="h-3 w-72 rounded-full bg-slate-200 dark:bg-white/10 animate-pulse mx-auto" />
            </div>
          </div>
        </main>
      </div>
    </div>
  );
}

export default function CreateCustomerProfilePage() {
  const { resolvedTheme } = useTheme();
  const theme = resolvedTheme || "light";
  const { toast } = useToast();
  const isSidebarCollapsed = useUIStore((state) => state.isSidebarCollapsed);
  const [mounted, setMounted] = useState(false);
  const [formData, setFormData] = useState({
    customerName: "",
    billingAddress: "",
    billingCity: "",
    telephone: "",
    fax: "",
    purchasingEmail: "",
    wapu: "No",
    financeEmail: "",
    deliveryAddress: "",
    deliveryCity: "",
    npwp: "",
    natureOfBusiness: [] as string[],
    otherNatureOfBusiness: "",
    parentCompany: "",
  });

  const [decisionMakers, setDecisionMakers] = useState<DecisionMaker[]>([
    { name: "", position: "Direktur", hpEmail: "", level: "Management" },
    { name: "", position: "Purchasing", hpEmail: "", level: "Purchasing" },
    { name: "", position: "Finance", hpEmail: "", level: "Finance" },
    { name: "", position: "Maintenance", hpEmail: "", level: "Maintenance" },
  ]);

  const [altrakEquipment, setAltrakEquipment] = useState<Equipment[]>([{ brand: "", model: "", machineSN: "", engineModel: "", engineSN: "", delDate: "" }]);
  const [otherEquipment, setOtherEquipment] = useState<Equipment[]>([{ brand: "", model: "", machineSN: "", engineModel: "", engineSN: "", delDate: "" }]);
  const [affiliations, setAffiliations] = useState<Affiliation[]>([{ name: "", address: "" }]);

  const [isSaving, setIsSaving] = useState(false);
  const [isSaved, setIsSaved] = useState(false);
  const [activePreviewPage, setActivePreviewPage] = useState(1);

  const calculateProgress = () => {
    let filled = 0;
    const total = 14;
    if (formData.customerName) filled++;
    if (formData.billingAddress) filled++;
    if (formData.billingCity) filled++;
    if (formData.telephone) filled++;
    if (formData.purchasingEmail) filled++;
    if (formData.financeEmail) filled++;
    if (formData.deliveryAddress) filled++;
    if (formData.deliveryCity) filled++;
    if (formData.npwp) filled++;
    if (formData.parentCompany) filled++;
    if (formData.natureOfBusiness.length > 0) filled++;
    if (decisionMakers.some(dm => dm.name !== "")) filled++;
    if (altrakEquipment.some(eq => eq.brand !== "")) filled++;
    if (affiliations.some(af => af.name !== "")) filled++;
    return Math.round((filled / total) * 100);
  };
  const progress = calculateProgress();

  useEffect(() => {
    setIsSaved(false);
  }, [formData, decisionMakers, altrakEquipment, otherEquipment, affiliations]);

  useEffect(() => {
    setMounted(true);
  }, []);

  if (!mounted) return <CustomerProfileCreateSkeleton theme={theme} />;

  const handleSubmit = async () => {
    if (!formData.customerName) {
      toast("Customer Name is required", "error");
      return;
    }

    setIsSaving(true);
    try {
      const payload = {
        customer_name: formData.customerName,
        billing_address: formData.billingAddress,
        city_billing: formData.billingCity,
        telephone: formData.telephone,
        fax: formData.fax,
        purchasing_email: formData.purchasingEmail,
        finance_email: formData.financeEmail,
        wapu_status: formData.wapu === "Yes",
        delivery_address: formData.deliveryAddress,
        city_delivery: formData.deliveryCity,
        npwp: formData.npwp,
        parent_company: formData.parentCompany,
        nature_of_business: formData.natureOfBusiness.join(", "),
        cat_agriculture: formData.natureOfBusiness.includes("Agriculture"),
        cat_construction: formData.natureOfBusiness.includes("Construction"),
        cat_finance: formData.natureOfBusiness.includes("Finance"),
        cat_industry_mfg: formData.natureOfBusiness.includes("Industry Mfg"),
        cat_logging: formData.natureOfBusiness.includes("Logging"),
        cat_marine_fishery: formData.natureOfBusiness.includes("Marine, Fishery"),
        cat_mining: formData.natureOfBusiness.includes("Mining"),
        cat_oem_distributor: formData.natureOfBusiness.includes("OEM Distributor"),
        cat_oil_gas: formData.natureOfBusiness.includes("Oil / Gas"),
        cat_shipping: formData.natureOfBusiness.includes("Shipping"),
        cat_port: formData.natureOfBusiness.includes("Port"),
        cat_property: formData.natureOfBusiness.includes("Property"),
        cat_public_utility: formData.natureOfBusiness.includes("Public Utility"),
        cat_rail: formData.natureOfBusiness.includes("Rail"),
        cat_rental: formData.natureOfBusiness.includes("Rental"),
        cat_retail: formData.natureOfBusiness.includes("Retail"),
        cat_trader: formData.natureOfBusiness.includes("Trader"),
        cat_supplier: formData.natureOfBusiness.includes("Supplier"),
        cat_others: !!formData.otherNatureOfBusiness,
        status: "draft",
        decision_makers: decisionMakers.filter(dm => dm.name).map(dm => ({
          name: dm.name,
          position: dm.position,
          contact_info: dm.hpEmail,
          level: dm.level
        })),
        equipments: [
          ...altrakEquipment.filter(e => e.brand || e.model).map(e => ({
            equipment_type: 'altrak',
            brand: e.brand,
            model: e.model,
            machine_sn: e.machineSN,
            engine_model: e.engineModel,
            engine_sn: e.engineSN,
            delivery_date: e.delDate || null
          })),
          ...otherEquipment.filter(e => e.brand || e.model).map(e => ({
            equipment_type: 'other',
            brand: e.brand,
            model: e.model,
            machine_sn: e.machineSN,
            engine_model: e.engineModel,
            engine_sn: e.engineSN,
            delivery_date: e.delDate || null
          }))
        ],
        affiliations: affiliations.filter(a => a.name).map(a => ({
          name: a.name,
          address: a.address
        }))
      };

      const res = await apiClient("/api/customer-profile", {
        method: "POST",
        body: JSON.stringify(payload),
      });

      if (res.ok) {
        setIsSaved(true);
        toast("Customer Profile successfully saved", "success");
        setTimeout(() => {
          window.location.href = "/customer-profile";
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

  const natureOptions = [
    "Agriculture", "Mining", "Public Utility",
    "Construction", "OEM Distributor", "Rail",
    "Finance", "Oil / Gas", "Rental",
    "Industry Mfg", "Shipping", "Retail",
    "Logging", "Port", "Trader",
    "Marine, Fishery", "Property", "Supplier"
  ];

  const handleInputChange = (e: React.ChangeEvent<HTMLInputElement | HTMLTextAreaElement | HTMLSelectElement>) => {
    const { name, value } = e.target;
    setFormData(prev => ({ ...prev, [name]: value }));
  };

  const handlePrint = () => {
    window.print();
  };

  const handleExportWord = () => {
    const content = document.getElementById("document-preview-content");
    if (!content) return;

    // We need to clone it to remove the 'hidden' classes for Word export
    const clone = content.cloneNode(true) as HTMLElement;
    const pages = clone.querySelectorAll('.page-container');
    pages.forEach(p => p.classList.remove('hidden'));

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

    // Fix logo for MS Word
    const imgs = clone.querySelectorAll('img');
    imgs.forEach(img => {
      img.src = window.location.origin + '/assets/img/sabda-logo.png';
      img.style.width = '100px';
      img.style.height = '60px';
    });

    const header = "<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'><head><meta charset='utf-8'><title>Customer Profile</title></head><body>";
    const footer = "</body></html>";
    const sourceHTML = header + clone.innerHTML + footer;

    try {
      const blob = new Blob([sourceHTML], { type: "application/msword;charset=utf-8" });
      const url = window.URL.createObjectURL(blob);
      const fileDownload = document.createElement("a");
      document.body.appendChild(fileDownload);
      fileDownload.href = url;
      fileDownload.download = 'Customer_Profile.doc';
      fileDownload.click();
      window.URL.revokeObjectURL(url);
      document.body.removeChild(fileDownload);
      toast("Word export successful", "success");
    } catch (err: any) {
      console.error("Word export failed:", err);
      toast("Word export failed", "error");
    }
  };

  const handleNatureChange = (option: string) => {
    setFormData(prev => {
      const current = prev.natureOfBusiness;
      if (current.includes(option)) {
        return { ...prev, natureOfBusiness: current.filter(item => item !== option) };
      } else {
        return { ...prev, natureOfBusiness: [...current, option] };
      }
    });
  };

  const updateDecisionMaker = (index: number, field: keyof DecisionMaker, value: string) => {
    const updated = [...decisionMakers];
    updated[index][field] = value;
    setDecisionMakers(updated);
  };

  const updateEquipment = (type: 'altrak' | 'other', index: number, field: keyof Equipment, value: string) => {
    if (type === 'altrak') {
      const updated = [...altrakEquipment];
      updated[index][field] = value;
      setAltrakEquipment(updated);
    } else {
      const updated = [...otherEquipment];
      updated[index][field] = value;
      setOtherEquipment(updated);
    }
  };

  const addEquipmentRow = (type: 'altrak' | 'other') => {
    const newRow = { brand: "", model: "", machineSN: "", engineModel: "", engineSN: "", delDate: "" };
    if (type === 'altrak') setAltrakEquipment([...altrakEquipment, newRow]);
    else setOtherEquipment([...otherEquipment, newRow]);
  };

  const updateAffiliation = (index: number, field: keyof Affiliation, value: string) => {
    const updated = [...affiliations];
    updated[index][field] = value;
    setAffiliations(updated);
  };

  const addAffiliationRow = () => {
    setAffiliations([...affiliations, { name: "", address: "" }]);
  };

  return (
    <div className={`min-h-screen flex relative font-inter overflow-hidden print:overflow-visible print:bg-white transition-colors duration-500 ${theme === "dark" ? "bg-[#020617] text-white" : "bg-slate-50 text-slate-900"
      }`}>
      <div className="print:hidden z-[60]">
        <Sidebar />
      </div>

      <div className={`flex-1 flex flex-col transition-all duration-500 min-h-screen relative overflow-hidden print:overflow-visible print:ml-0 print:block ${isSidebarCollapsed ? "sm:ml-20" : "sm:ml-72"
        }`}>
        <div className="sticky top-0 z-[40] print:hidden">
          <Navbar />
        </div>

        <main className="flex-1 flex overflow-hidden print:block print:overflow-visible print:w-full">
          {/* Left Panel: Form Input */}
          <div className={`w-full lg:w-5/12 xl:w-[45%] overflow-y-auto custom-scrollbar p-8 transition-colors duration-500 border-r print:hidden ${theme === 'dark' ? 'bg-slate-900/40 border-white/5' : 'bg-white border-slate-200 shadow-inner'
            }`}>
            <div className="flex items-center justify-between mb-8">
              <div className="flex items-center space-x-4">
                <Link href="/customer-profile" className={`p-3 rounded-2xl transition-all active:scale-90 ${theme === 'dark' ? 'bg-white/5 text-slate-400 hover:bg-white/10' : 'bg-slate-100 text-slate-500 hover:bg-slate-200'
                  }`}>
                  <ArrowLeft size={20} />
                </Link>
                <div>
                  <h2 className="text-xl font-black tracking-tight uppercase">Profil Pelanggan</h2>
                </div>
              </div>
              <div className="flex items-center space-x-2">
                <button
                  onClick={handleSubmit}
                  disabled={isSaving}
                  className="flex items-center px-6 py-3 bg-teal-600 text-white rounded-xl text-[10px] font-black uppercase tracking-widest hover:bg-teal-500 transition-all shadow-xl shadow-teal-600/20 active:scale-95 disabled:opacity-50"
                >
                  {isSaving ? (
                    <RefreshCw size={14} className="mr-2 animate-spin" />
                  ) : (
                    <Save size={14} className="mr-2" />
                  )}
                  {isSaving ? "Menyimpan..." : "Simpan Data"}
                </button>
              </div>
            </div>

            {/* Progress Bar */}
            <div className="mb-10">
              <div className="flex justify-between items-end mb-2">
                <span className="text-[10px] font-black tracking-widest text-slate-400 uppercase">Kelengkapan Profil</span>
                <span className="text-[10px] font-black text-emerald-500">{progress}%</span>
              </div>
              <div className="w-full bg-slate-100 dark:bg-white/5 rounded-full h-1.5 overflow-hidden flex">
                <div
                  className="bg-emerald-500 h-full transition-all duration-1000 ease-out relative"
                  style={{ width: `${progress}%` }}
                >
                  <div className="absolute top-0 right-0 bottom-0 left-0 bg-white/20 animate-pulse"></div>
                </div>
              </div>
            </div>

            <div className="space-y-10 pb-20">
              {/* Basic Information */}
              <section className="space-y-6 animate-in fade-in slide-in-from-bottom-4">
                <div className="flex items-center space-x-3 border-b border-slate-100 dark:border-white/5 pb-4">
                  <div className="w-10 h-10 rounded-xl bg-teal-500/10 text-teal-500 flex items-center justify-center shadow-sm">
                    <Building2 size={20} />
                  </div>
                  <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Informasi Dasar</h3>
                </div>

                <div className="grid grid-cols-2 gap-6">
                  <div className="col-span-2 space-y-2 group">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-teal-500 transition-colors">Nama Pelanggan</label>
                    <input
                      type="text"
                      name="customerName"
                      value={formData.customerName}
                      onChange={handleInputChange}
                      placeholder="contoh: PT. WAHANA HARAPAN ABADI"
                      className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-teal-500/10 ${theme === 'dark'
                        ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-teal-500/30'
                        : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-400 focus:border-teal-500/30 focus:bg-white hover:bg-slate-100/70 shadow-sm'
                        }`}
                    />
                  </div>

                  <div className="col-span-2 space-y-2 group">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-teal-500 transition-colors">Alamat Penagihan</label>
                    <textarea
                      name="billingAddress"
                      value={formData.billingAddress}
                      onChange={handleInputChange}
                      rows={3}
                      placeholder="Masukkan alamat penagihan..."
                      className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-teal-500/10 resize-none ${theme === 'dark'
                        ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-teal-500/30'
                        : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-400 focus:border-teal-500/30 focus:bg-white hover:bg-slate-100/70 shadow-sm'
                        }`}
                    />
                  </div>

                  <div className="space-y-2 group">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-teal-500 transition-colors">Kota</label>
                    <input type="text" name="billingCity" value={formData.billingCity} onChange={handleInputChange} placeholder="contoh: JAKARTA PUSAT" className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-teal-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-teal-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-400 focus:border-teal-500/30 focus:bg-white hover:bg-slate-100/70 shadow-sm'}`} />
                  </div>
                  <div className="space-y-2 group">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-teal-500 transition-colors">Telepon</label>
                    <input type="text" name="telephone" value={formData.telephone} onChange={handleInputChange} placeholder="contoh: 0899-0001-476" className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-teal-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-teal-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-400 focus:border-teal-500/30 focus:bg-white hover:bg-slate-100/70 shadow-sm'}`} />
                  </div>

                  <div className="space-y-2 group">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-teal-500 transition-colors">Fax</label>
                    <input type="text" name="fax" value={formData.fax} onChange={handleInputChange} className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-teal-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-teal-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-400 focus:border-teal-500/30 focus:bg-white hover:bg-slate-100/70 shadow-sm'}`} />
                  </div>
                  <div className="space-y-2 group">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-teal-500 transition-colors">Status WAPU</label>
                    <select name="wapu" value={formData.wapu} onChange={handleInputChange} className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-teal-500/10 appearance-none cursor-pointer ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white focus:border-teal-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 focus:border-teal-500/30 focus:bg-white hover:bg-slate-100/70 shadow-sm'}`}>
                      <option value="No">No</option>
                      <option value="Yes">Yes</option>
                    </select>
                  </div>

                  <div className="space-y-2 group">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-teal-500 transition-colors">Email Purchasing</label>
                    <input type="email" name="purchasingEmail" value={formData.purchasingEmail} onChange={handleInputChange} className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-teal-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-teal-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-400 focus:border-teal-500/30 focus:bg-white hover:bg-slate-100/70 shadow-sm'}`} />
                  </div>
                  <div className="space-y-2 group">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-teal-500 transition-colors">Email Finance</label>
                    <input type="email" name="financeEmail" value={formData.financeEmail} onChange={handleInputChange} className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-teal-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-teal-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-400 focus:border-teal-500/30 focus:bg-white hover:bg-slate-100/70 shadow-sm'}`} />
                  </div>

                  <div className="col-span-2 space-y-2 group">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-teal-500 transition-colors">Alamat Pengiriman</label>
                    <textarea
                      name="deliveryAddress"
                      value={formData.deliveryAddress}
                      onChange={handleInputChange}
                      rows={3}
                      placeholder="Masukkan alamat pengiriman..."
                      className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-teal-500/10 resize-none ${theme === 'dark'
                        ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-teal-500/30'
                        : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-400 focus:border-teal-500/30 focus:bg-white hover:bg-slate-100/70 shadow-sm'
                        }`}
                    />
                  </div>

                  <div className="space-y-2 group">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-teal-500 transition-colors">Kota Pengiriman</label>
                    <input type="text" name="deliveryCity" value={formData.deliveryCity} onChange={handleInputChange} className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-teal-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-teal-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-400 focus:border-teal-500/30 focus:bg-white hover:bg-slate-100/70 shadow-sm'}`} />
                  </div>
                  <div className="space-y-2 group">
                    <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-teal-500 transition-colors">NPWP</label>
                    <input type="text" name="npwp" value={formData.npwp} onChange={handleInputChange} placeholder="00.000.000.0-000.000" className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-teal-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-teal-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-400 focus:border-teal-500/30 focus:bg-white hover:bg-slate-100/70 shadow-sm'}`} />
                  </div>
                </div>
              </section>

              {/* Nature of Business */}
              <section className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-500">
                <div className="flex items-center space-x-3 border-b border-slate-100 dark:border-white/5 pb-4">
                  <div className="w-10 h-10 rounded-xl bg-blue-500/10 text-blue-500 flex items-center justify-center shadow-sm">
                    <Briefcase size={20} />
                  </div>
                  <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Bidang Usaha</h3>
                </div>

                <div className="grid grid-cols-3 gap-4">
                  {natureOptions.map((option, nIdx) => (
                    <label key={option} htmlFor={`nature-${nIdx}`} className={`flex items-center space-x-3 p-3 rounded-xl border cursor-pointer transition-colors ${theme === 'dark' ? 'border-white/5 hover:bg-white/5' : 'border-slate-100 hover:bg-slate-50'
                      }`}>
                      <input
                        id={`nature-${nIdx}`}
                        name={`nature-${nIdx}`}
                        type="checkbox"
                        checked={formData.natureOfBusiness.includes(option)}
                        onChange={() => handleNatureChange(option)}
                        className="w-4 h-4 rounded text-blue-600 border-slate-300 dark:border-slate-600 focus:ring-blue-500"
                      />
                      <span className={`text-[11px] font-bold ${theme === 'dark' ? 'text-slate-300' : 'text-slate-600'}`}>{option}</span>
                    </label>
                  ))}
                </div>
                <div className="space-y-2 group">
                  <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-blue-500 transition-colors">Lainnya</label>
                  <input type="text" name="otherNatureOfBusiness" value={formData.otherNatureOfBusiness} onChange={handleInputChange} className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-blue-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-blue-500/30' : 'bg-white border-slate-200 text-slate-700 placeholder:text-slate-300 focus:border-blue-500/30 focus:bg-white hover:bg-slate-100/70 shadow-sm'}`} />
                </div>
              </section>

              {/* Decision Makers */}
              <section className="space-y-6 animate-in fade-in slide-in-from-bottom-4 duration-700">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-indigo-500/10 text-indigo-500 flex items-center justify-center shadow-sm">
                      <Users2 size={20} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Decision Makers</h3>
                  </div>
                  <button onClick={() => setDecisionMakers([...decisionMakers, { name: "", position: "", hpEmail: "", level: "" }])} className={`p-2 rounded-xl transition-all shadow-sm ${theme === 'dark' ? 'bg-white/5 hover:bg-white/10 text-slate-400' : 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-600'
                    }`}>
                    <Plus size={18} />
                  </button>
                </div>

                <div className="space-y-4">
                  {decisionMakers.map((dm, idx) => (
                    <div key={idx} className={`grid grid-cols-2 lg:grid-cols-4 gap-4 p-5 rounded-2xl border shadow-sm ${theme === 'dark' ? 'bg-white/[0.02] border-white/5' : 'bg-white border-slate-200'
                      }`}>
                      <div className="space-y-2">
                        <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 ml-1">Name</label>
                        <input
                          id={`dm-name-${idx}`}
                          name={`dm-name-${idx}`}
                          type="text"
                          value={dm.name}
                          onChange={(e) => updateDecisionMaker(idx, 'name', e.target.value)}
                          placeholder="Full Name"
                          className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white focus:border-indigo-500/30' : 'bg-white border-slate-200 text-slate-700 focus:border-indigo-500/30 shadow-sm placeholder:text-slate-300'
                            }`}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 ml-1">Position</label>
                        <input
                          id={`dm-position-${idx}`}
                          name={`dm-position-${idx}`}
                          type="text"
                          value={dm.position}
                          onChange={(e) => updateDecisionMaker(idx, 'position', e.target.value)}
                          placeholder="e.g. Direktur"
                          className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white focus:border-indigo-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 focus:border-indigo-500/30'
                            }`}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 ml-1">HP / Email</label>
                        <input
                          id={`dm-hpemail-${idx}`}
                          name={`dm-hpemail-${idx}`}
                          type="text"
                          value={dm.hpEmail}
                          onChange={(e) => updateDecisionMaker(idx, 'hpEmail', e.target.value)}
                          placeholder="Contact Info"
                          className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white focus:border-indigo-500/30' : 'bg-white border-slate-200 text-slate-700 focus:border-indigo-500/30 shadow-sm placeholder:text-slate-300'
                            }`}
                        />
                      </div>
                      <div className="space-y-2">
                        <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 ml-1">Level</label>
                        <input
                          id={`dm-level-${idx}`}
                          name={`dm-level-${idx}`}
                          type="text"
                          value={dm.level}
                          onChange={(e) => updateDecisionMaker(idx, 'level', e.target.value)}
                          placeholder="e.g. Management"
                          className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white focus:border-indigo-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 focus:border-indigo-500/30'
                            }`}
                        />
                      </div>
                    </div>
                  ))}
                </div>
              </section>

              {/* Equipment Tables */}
              <section className="space-y-6 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-1000">
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-4">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center shadow-sm">
                      <FileCode size={20} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Equipment Procured from Altrak</h3>
                  </div>
                  <button onClick={() => addEquipmentRow('altrak')} className={`p-2 rounded-xl transition-all shadow-sm ${theme === 'dark' ? 'bg-white/5 hover:bg-white/10 text-slate-400' : 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-600'
                    }`}>
                    <Plus size={18} />
                  </button>
                </div>

                <div className="space-y-4">
                  {altrakEquipment.map((eq, idx) => (
                    <div key={idx} className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-5 rounded-2xl border shadow-sm ${theme === 'dark' ? 'bg-white/[0.02] border-white/5' : 'bg-white border-slate-200'
                      }`}>
                      {['brand', 'model', 'machineSN', 'engineModel', 'engineSN', 'delDate'].map((field) => (
                        <div key={field} className="space-y-1 group">
                          <label htmlFor={`altrak-eq-${idx}-${field}`} className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1 group-focus-within:text-orange-500 transition-colors">
                            {field.replace(/([A-Z])/g, ' $1').trim()}
                          </label>
                          <input
                            id={`altrak-eq-${idx}-${field}`}
                            name={`altrak-eq-${idx}-${field}`}
                            placeholder={field === 'delDate' ? 'YYYY-MM-DD' : 'Enter value...'}
                            value={(eq as any)[field]}
                            onChange={(e) => updateEquipment('altrak', idx, field as any, e.target.value)}
                            className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-orange-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-orange-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-300 focus:border-orange-500/30 shadow-inner'
                              }`}
                          />
                        </div>
                      ))}
                    </div>
                  ))}
                </div>

                {/* Other Equipment */}
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-4 pt-6">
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
                </div>
                <div className="space-y-4">
                  {otherEquipment.map((eq, idx) => (
                    <div key={idx} className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-5 rounded-2xl border shadow-sm ${theme === 'dark' ? 'bg-white/[0.02] border-white/5' : 'bg-white border-slate-200'
                      }`}>
                      {['brand', 'model', 'machineSN', 'engineModel', 'engineSN', 'delDate'].map((field) => (
                        <div key={field} className="space-y-1 group">
                          <label htmlFor={`other-eq-${idx}-${field}`} className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1 group-focus-within:text-slate-600 dark:group-focus-within:text-slate-300 transition-colors">
                            {field.replace(/([A-Z])/g, ' $1').trim()}
                          </label>
                          <input
                            id={`other-eq-${idx}-${field}`}
                            name={`other-eq-${idx}-${field}`}
                            placeholder={field === 'delDate' ? 'YYYY-MM-DD' : 'Enter value...'}
                            value={(eq as any)[field]}
                            onChange={(e) => updateEquipment('other', idx, field as any, e.target.value)}
                            className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-slate-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-slate-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-300 focus:border-slate-500/30 shadow-inner'
                              }`}
                          />
                        </div>
                      ))}
                    </div>
                  ))}
                </div>

                {/* Affiliations */}
                <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-4 pt-6">
                  <div className="flex items-center space-x-3">
                    <div className="w-10 h-10 rounded-xl bg-purple-500/10 text-purple-500 flex items-center justify-center shadow-sm">
                      <Building2 size={20} />
                    </div>
                    <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Affiliation Sub - Companies</h3>
                  </div>
                  <button onClick={addAffiliationRow} className={`p-2 rounded-xl transition-all shadow-sm ${theme === 'dark' ? 'bg-white/5 hover:bg-white/10 text-slate-400' : 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-600'
                    }`}>
                    <Plus size={18} />
                  </button>
                </div>
                <div className="space-y-4">
                  {affiliations.map((af, idx) => (
                    <div key={idx} className={`grid grid-cols-1 lg:grid-cols-3 gap-4 p-5 rounded-2xl border shadow-sm ${theme === 'dark' ? 'bg-white/[0.02] border-white/5' : 'bg-white border-slate-200'
                      }`}>
                      <div className="space-y-1 group">
                        <label htmlFor={`af-name-${idx}`} className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1 group-focus-within:text-purple-500 transition-colors">Company Name</label>
                        <input id={`af-name-${idx}`} name={`af-name-${idx}`} placeholder="e.g. PT. TRAC" value={af.name} onChange={(e) => updateAffiliation(idx, 'name', e.target.value)} className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-purple-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-purple-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-300 focus:border-purple-500/30 shadow-inner'
                          }`} />
                      </div>
                      <div className="col-span-1 lg:col-span-2 space-y-1 group">
                        <label htmlFor={`af-address-${idx}`} className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1 group-focus-within:text-purple-500 transition-colors">Address</label>
                        <input id={`af-address-${idx}`} name={`af-address-${idx}`} placeholder="Full Address" value={af.address} onChange={(e) => updateAffiliation(idx, 'address', e.target.value)} className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-purple-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-purple-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-300 focus:border-purple-500/30 shadow-inner'
                          }`} />
                      </div>
                    </div>
                  ))}
                </div>
              </section>
            </div>
          </div>

          {/* Right Panel: A4 Live Preview */}
          <div className="hidden lg:flex lg:w-7/12 xl:w-[55%] bg-slate-800 flex-col items-center py-10 px-4 overflow-y-auto custom-scrollbar relative print:flex print:w-full print:bg-white print:p-0 print:m-0 print:overflow-visible">
            <div className="sticky top-0 z-20 flex items-center justify-between w-full max-w-[210mm] mb-8 bg-slate-900/80 backdrop-blur-xl p-4 rounded-3xl border border-white/10 shadow-2xl print:hidden">
              <div className="flex items-center space-x-2">
                <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                <span className="text-[10px] font-black text-white uppercase tracking-widest hidden xl:inline-block">Pratinjau Langsung</span>
              </div>
              <div className="flex items-center space-x-3">
                <button onClick={handleExportWord} className="flex items-center px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
                  <FileEdit size={16} className="xl:mr-2" /> <span className="hidden xl:inline-block">WORD</span>
                </button>
                <button onClick={handlePrint} className="flex items-center px-6 py-3 bg-teal-600 hover:bg-teal-500 text-white shadow-lg shadow-teal-500/30 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
                  <Printer size={16} className="mr-2" /> <span>PDF / CETAK</span>
                </button>
              </div>
            </div>

            {/* Document Navigation */}
            <div className="flex items-center space-x-6 text-white/40 mb-6 bg-black/20 px-6 py-2 rounded-full print:hidden">
              <button onClick={() => setActivePreviewPage(1)} className={`hover:text-white transition-colors ${activePreviewPage === 1 ? 'text-white' : ''}`}>
                <ChevronLeft size={24} />
              </button>
              <span className="text-xs font-black uppercase tracking-widest">Halaman {activePreviewPage} dari 2</span>
              <button onClick={() => setActivePreviewPage(2)} className={`hover:text-white transition-colors ${activePreviewPage === 2 ? 'text-white' : ''}`}>
                <ChevronRight size={24} />
              </button>
            </div>

            {/* Print Styles */}
            <style type="text/css" media="print">
              {`
                @page { size: A4 portrait; margin: 15mm; }
                body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: white !important; }
                .page-container { page-break-after: always; break-after: page; }
                .page-container:last-child { page-break-after: auto; break-after: auto; }
              `}
            </style>

            {/* A4 Paper View Wrapper */}
            <div className="relative group w-full flex justify-center overflow-x-auto pb-20 print:p-0 print:m-0 print:overflow-visible">
              <div
                id="document-preview-content"
                className="w-[210mm] bg-white shadow-2xl text-black flex flex-col relative transition-all duration-500 scale-[0.6] lg:scale-[0.7] xl:scale-[0.85] origin-top print:scale-100 print:shadow-none print:w-full print:max-w-none"
                style={{ fontFamily: '"Times New Roman", Times, serif', fontSize: '12pt', lineHeight: '1.5' }}
              >
                {!isSaved && (
                  <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-0 print:hidden">
                    <div className="text-[120px] font-black text-slate-200 -rotate-45 opacity-40 tracking-[0.2em] uppercase select-none">
                      DRAFT
                    </div>
                  </div>
                )}

                {/* Page 1 */}
                <div key={`page-1-${activePreviewPage}`} className={`page-container p-[20mm] print:p-0 w-[210mm] min-h-[297mm] print:w-full print:min-h-0 print:h-auto ${activePreviewPage === 1 ? 'block animate-in fade-in slide-in-from-bottom-8 duration-700' : 'hidden'} print:block mx-auto relative z-10`}>
                  {/* Header */}
                  <div className="flex items-center justify-between mb-8 pt-2">
                    <div className="w-[120px] shrink-0">
                      <Image src="/assets/img/sabda-logo.png" alt="Logo" width={100} height={60} className="object-contain" style={{ width: 'auto', height: '60px' }} />
                    </div>
                    <div className="flex-1 flex justify-center">
                      <h1 className="text-[16pt] font-bold tracking-wide whitespace-nowrap">PROFIL PELANGGAN</h1>
                    </div>
                    <div className="w-[120px] shrink-0"></div>
                  </div>

                  {/* Field Table */}
                  <table className="w-full text-[12pt] mb-8" style={{ lineHeight: '1.8' }}>
                    <tbody>
                      <tr>
                        <td className="w-[160px] align-top">Nama Pelanggan</td>
                        <td className="w-[20px] align-top">:</td>
                        <td colSpan={4} className="align-top uppercase font-bold">{formData.customerName}</td>
                      </tr>
                      <tr>
                        <td className="align-top">Alamat Penagihan</td>
                        <td className="align-top">:</td>
                        <td colSpan={4} className="align-top uppercase whitespace-pre-wrap">{formData.billingAddress}</td>
                      </tr>
                      <tr>
                        <td className="align-top">Kota</td>
                        <td className="align-top">:</td>
                        <td colSpan={4} className="align-top uppercase">{formData.billingCity}</td>
                      </tr>
                      <tr>
                        <td className="align-top">Telepon</td>
                        <td className="align-top">:</td>
                        <td className="w-[200px] align-top uppercase">{formData.telephone}</td>
                        <td className="w-[50px] align-top">Faks</td>
                        <td className="w-[20px] align-top">:</td>
                        <td className="align-top uppercase">{formData.fax}</td>
                      </tr>
                      <tr>
                        <td className="align-top">Email Purchasing</td>
                        <td className="align-top">:</td>
                        <td className="align-top">{formData.purchasingEmail}</td>
                        <td className="w-[80px] align-top">WAPU</td>
                        <td className="w-[20px] align-top">:</td>
                        <td className="align-top whitespace-nowrap">{formData.wapu === 'Yes' ? <>Yes / <span className="line-through">No</span></> : <><span className="line-through">Yes</span> / No</>}</td>
                      </tr>
                      <tr>
                        <td className="align-top">Email Finance</td>
                        <td className="align-top">:</td>
                        <td colSpan={4} className="align-top">{formData.financeEmail}</td>
                      </tr>
                      <tr>
                        <td className="align-top">Alamat Pengiriman</td>
                        <td className="align-top">:</td>
                        <td colSpan={4} className="align-top uppercase whitespace-pre-wrap">{formData.deliveryAddress}</td>
                      </tr>
                      <tr>
                        <td className="align-top">Kota</td>
                        <td className="align-top">:</td>
                        <td colSpan={4} className="align-top uppercase">{formData.deliveryCity}</td>
                      </tr>
                      <tr>
                        <td className="align-top">NPWP</td>
                        <td className="align-top">:</td>
                        <td colSpan={4} className="align-top uppercase">{formData.npwp}</td>
                      </tr>
                    </tbody>
                  </table>

                  {/* Nature of Business */}
                  <div className="mt-4">
                    <div className="flex mb-2">
                      <span className="w-[160px] font-bold text-[12pt]">Bidang Usaha</span>
                      <span className="font-bold text-[12pt]">:</span>
                    </div>
                    <table className="w-full text-[11pt]" style={{ borderCollapse: 'collapse' }}>
                      <tbody>
                        {[
                          ['Agriculture', 'Mining', 'Public Utility'],
                          ['Construction', 'OEM Distributor', 'Rail'],
                          ['Finance', 'Oil / Gas', 'Rental'],
                          ['Industry Mfg', 'Shipping', 'Retail'],
                          ['Logging', 'Port', 'Trader'],
                          ['Marine, Fishery', 'Property', 'Supplier'],
                          ['Others', '', '']
                        ].map((row, rIdx) => (
                          <tr key={rIdx}>
                            {row.map((opt, cIdx) => [
                              <td key={`chk-${cIdx}`} className="w-[30px] h-[30px] text-center p-0 align-middle" style={{ border: '0.5pt solid black' }}>
                                {opt && formData.natureOfBusiness.includes(opt) ? '✓' : ''}
                              </td>,
                              <td key={`txt-${cIdx}`} className="pl-2 pr-2 w-[33%] align-middle" style={{ border: '0.5pt solid black' }}>
                                {opt === 'Others' ? (
                                  <div className="flex flex-col">
                                    <span>Lainnya</span>
                                    <span className="text-[9pt] italic truncate">{formData.otherNatureOfBusiness}</span>
                                  </div>
                                ) : (
                                  opt
                                )}
                              </td>
                            ])}
                          </tr>
                        ))}
                      </tbody>
                    </table>
                  </div>
                </div>

                {/* Page 2 */}
                <div key={`page-2-${activePreviewPage}`} className={`page-container p-[20mm] print:p-0 w-[210mm] min-h-[297mm] print:w-full print:min-h-0 print:h-auto ${activePreviewPage === 2 ? 'block animate-in fade-in slide-in-from-bottom-8 duration-700' : 'hidden'} print:block mx-auto relative z-10`}>
                  {/* Header Page 2 */}
                  <div className="mb-6 h-[70px]">
                    <Image src="/assets/img/sabda-logo.png" alt="Logo" width={100} height={60} className="object-contain" />
                  </div>

                  <div className="space-y-6 text-[11pt]">
                    {/* Parent Company */}
                    <div className="flex items-center">
                      <span className="w-[180px] font-bold">Perusahaan Induk</span>
                      <span className="w-[20px] font-bold">:</span>
                      <span className="flex-1 uppercase">{formData.parentCompany}</span>
                    </div>

                    {/* Decision Makers Table */}
                    <div className="space-y-2">
                      <h4 className="font-bold">Daftar Pengambil Keputusan</h4>
                      <table className="w-full border border-black border-collapse text-[11pt]">
                        <thead>
                          <tr>
                            <th className="border border-black p-1 w-[40px]">No</th>
                            <th className="border border-black p-1">Nama</th>
                            <th className="border border-black p-1">Jabatan</th>
                            <th className="border border-black p-1">No. HP/alamat email</th>
                            <th className="border border-black p-1">Level</th>
                          </tr>
                        </thead>
                        <tbody>
                          {decisionMakers.map((dm, i) => (
                            <tr key={i} className="h-[30px]">
                              <td className="border border-black text-center">{i + 1}</td>
                              <td className="border border-black px-2 uppercase">{dm.name}</td>
                              <td className="border border-black px-2">{dm.position}</td>
                              <td className="border border-black px-2">{dm.hpEmail}</td>
                              <td className="border border-black px-2">{dm.level}</td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Altrak Equipment Table */}
                    <div className="space-y-2">
                      <h4 className="font-bold">Daftar Peralatan dari Altrak (Populasi unit yang ada)</h4>
                      <table className="w-full border border-black border-collapse text-[11pt]">
                        <thead>
                          <tr>
                            <th className="border border-black p-1">Merek</th>
                            <th className="border border-black p-1">Model</th>
                            <th className="border border-black p-1">No. Seri Mesin</th>
                            <th className="border border-black p-1">Model Engine</th>
                            <th className="border border-black p-1">No. Seri Engine</th>
                            <th className="border border-black p-1">Tgl. Serah</th>
                          </tr>
                        </thead>
                        <tbody>
                          {altrakEquipment.map((eq, i) => (
                            <tr key={i} className="h-[30px]">
                              <td className="border border-black px-2 uppercase">{eq.brand}</td>
                              <td className="border border-black px-2 uppercase">{eq.model}</td>
                              <td className="border border-black px-2 uppercase">{eq.machineSN}</td>
                              <td className="border border-black px-2 uppercase">{eq.engineModel}</td>
                              <td className="border border-black px-2 uppercase">{eq.engineSN}</td>
                              <td className="border border-black px-2 text-center">{eq.delDate}</td>
                            </tr>
                          ))}
                          {[...Array(Math.max(0, 3 - altrakEquipment.length))].map((_, i) => (
                            <tr key={i} className="h-[30px]">
                              <td className="border border-black"></td><td className="border border-black"></td><td className="border border-black"></td><td className="border border-black"></td><td className="border border-black"></td><td className="border border-black"></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Other Equipment Table */}
                    <div className="space-y-2">
                      <h4 className="font-bold">Daftar Peralatan Lain</h4>
                      <table className="w-full border border-black border-collapse text-[11pt]">
                        <thead>
                          <tr>
                            <th className="border border-black p-1">Merek</th>
                            <th className="border border-black p-1">Model</th>
                            <th className="border border-black p-1">No. Seri Mesin</th>
                            <th className="border border-black p-1">Model Engine</th>
                            <th className="border border-black p-1">No. Seri Engine</th>
                            <th className="border border-black p-1">Tgl. Serah</th>
                          </tr>
                        </thead>
                        <tbody>
                          {otherEquipment.map((eq, i) => (
                            <tr key={i} className="h-[30px]">
                              <td className="border border-black px-2 uppercase">{eq.brand}</td>
                              <td className="border border-black px-2 uppercase">{eq.model}</td>
                              <td className="border border-black px-2 uppercase">{eq.machineSN}</td>
                              <td className="border border-black px-2 uppercase">{eq.engineModel}</td>
                              <td className="border border-black px-2 uppercase">{eq.engineSN}</td>
                              <td className="border border-black px-2 text-center">{eq.delDate}</td>
                            </tr>
                          ))}
                          {[...Array(Math.max(0, 3 - otherEquipment.length))].map((_, i) => (
                            <tr key={i} className="h-[30px]">
                              <td className="border border-black"></td><td className="border border-black"></td><td className="border border-black"></td><td className="border border-black"></td><td className="border border-black"></td><td className="border border-black"></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>

                    {/* Affiliation Table */}
                    <div className="space-y-2">
                      <h4 className="font-bold">Afiliasi, Perusahaan Anak</h4>
                      <table className="w-full border border-black border-collapse text-[11pt]">
                        <thead>
                          <tr>
                            <th className="border border-black p-1 w-[40px]">No</th>
                            <th className="border border-black p-1">Nama</th>
                            <th className="border border-black p-1">Alamat</th>
                          </tr>
                        </thead>
                        <tbody>
                          {affiliations.map((af, i) => (
                            <tr key={i} className="h-[30px]">
                              <td className="border border-black text-center">{i + 1}</td>
                              <td className="border border-black px-2 uppercase">{af.name}</td>
                              <td className="border border-black px-2">{af.address}</td>
                            </tr>
                          ))}
                          {[...Array(Math.max(0, 3 - affiliations.length))].map((_, i) => (
                            <tr key={i} className="h-[30px]">
                              <td className="border border-black"></td><td className="border border-black"></td><td className="border border-black"></td>
                            </tr>
                          ))}
                        </tbody>
                      </table>
                    </div>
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
