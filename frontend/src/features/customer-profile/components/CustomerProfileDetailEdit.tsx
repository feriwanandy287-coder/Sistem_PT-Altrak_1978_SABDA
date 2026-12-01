"use client";

import React from "react";
import Link from "next/link";
import { ArrowLeft, Save, RefreshCw, Building2, Plus, Users2, FileCode, Briefcase, FileText } from "lucide-react";
import { DecisionMaker, Equipment, Affiliation, CustomerProfileForm } from "@/features/customer-profile/types";

type Props = {
    formData: CustomerProfileForm;
    handleInputChange: (e: any) => void;
    handleNatureChange: (opt: string) => void;
    decisionMakers: DecisionMaker[];
    updateDecisionMaker: (i: number, f: string, v: string) => void;
    altrakEquipment: Equipment[];
    otherEquipment: Equipment[];
    updateEquipment: (t: 'altrak' | 'other', i: number, f: string, v: string) => void;
    addEquipmentRow: (t: 'altrak' | 'other') => void;
    affiliations: Affiliation[];
    updateAffiliation: (i: number, f: string, v: string) => void;
    addAffiliationRow: () => void;
    addDecisionMaker: () => void;
    handleSubmit: () => void;
    isSaving: boolean;
    progress: number;
    theme: string;
    backLinkClass: string;
    isSaved: boolean;
};

export default function CustomerProfileDetailEdit(props: Props) {
    const {
        formData,
        handleInputChange,
        handleNatureChange,
        decisionMakers,
        updateDecisionMaker,
        altrakEquipment,
        otherEquipment,
        updateEquipment,
        addEquipmentRow,
        affiliations,
        updateAffiliation,
        addAffiliationRow,
        handleSubmit,
        isSaving,
        progress,
        theme,
        backLinkClass,
        isSaved
    } = props;

    return (
        <>
            <div className="flex items-center justify-between mb-8">
                <div className="flex items-center space-x-4">
                    <Link href="/customer-profile" className={backLinkClass}>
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
                        {isSaving ? "Menyimpan..." : "Perbarui Data"}
                    </button>
                </div>
            </div>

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
                                    }`
                                    />
            </div>

                        <div className="space-y-2 group">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-teal-500 transition-colors">Kota Pengiriman</label>
                            <input type="text" name="deliveryCity" value={formData.deliveryCity} onChange={handleInputChange} className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-teal-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus;border-teal-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-400 focus;border-teal-500/30 focus:bg-white hover:bg-slate-100/70 shadow-sm'}`} />
                        </div>
                        <div className="space-y-2 group">
                            <label className="text-[10px] font-black uppercase tracking-[0.2em] text-slate-400 ml-1 group-focus-within:text-teal-500 transition-colors">NPWP</label>
                            <input type="text" name="npwp" value={formData.npwp} onChange={handleInputChange} placeholder="00.000.000.0-000.000" className={`w-full px-5 py-4 border rounded-2xl text-sm font-bold transition-all outline-none focus:ring-4 focus:ring-teal-500/10 ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus;border-teal-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-400 focus;border-teal-500/30 focus:bg-white hover:bg-slate-100/70 shadow-sm'}`} />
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
                        {[
                            "Agriculture", "Mining", "Public Utility",
                            "Construction", "OEM Distributor", "Rail",
                            "Finance", "Oil / Gas", "Rental",
                            "Industry Mfg", "Shipping", "Retail",
                            "Logging", "Port", "Trader",
                            "Marine, Fishery", "Property", "Supplier"
                        ].map((option, nIdx) => (
                            <label key={option} htmlFor={`detail-nature-${nIdx}`} className={`flex items-center space-x-3 p-3 rounded-xl border cursor-pointer transition-colors ${theme === 'dark' ? 'border-white/5 hover:bg-white/5' : 'border-slate-100 hover:bg-slate-50'}`}>
                                <input
                                    id={`detail-nature-${nIdx}`}
                                    name={`detail-nature-${nIdx}`}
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
                        <button onClick={props.addDecisionMaker} className={`p-2 rounded-xl transition-all shadow-sm ${theme === 'dark' ? 'bg-white/5 hover:bg-white/10 text-slate-400' : 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-600'}`}>
                            <Plus size={18} />
                        </button>
                    </div>

                    <div className="space-y-4">
                        {decisionMakers.map((dm, idx) => (
                            <div key={idx} className={`grid grid-cols-2 lg:grid-cols-4 gap-4 p-5 rounded-2xl border shadow-sm ${theme === 'dark' ? 'bg-white/[0.02] border-white/5' : 'bg-white border-slate-200'}`}>
                                <div className="space-y-2">
                                    <label className="text-[9px] font-black uppercase tracking-widest text-slate-500 dark:text-slate-400 ml-1">Name</label>
                                    <input
                                        id={`dm-name-${idx}`}
                                        name={`dm-name-${idx}`}
                                        type="text"
                                        value={dm.name}
                                        onChange={(e) => updateDecisionMaker(idx, 'name', e.target.value)}
                                        placeholder="Full Name"
                                        className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white focus:border-indigo-500/30' : 'bg-white border-slate-200 text-slate-700 focus:border-indigo-500/30 shadow-sm placeholder:text-slate-300'}`} />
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
                                        className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white focus:border-indigo-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 focus:border-indigo-500/30'}`} />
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
                                        className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white focus:border-indigo-500/30' : 'bg-white border-slate-200 text-slate-700 focus:border-indigo-500/30 shadow-sm placeholder:text-slate-300'}`} />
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
                                        className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-indigo-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white focus:border-indigo-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 focus:border-indigo-500/30'}`} />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>

                {/* Equipment Tables and Affiliations (abbreviated for readability) */}
                <section className="space-y-6 pb-20 animate-in fade-in slide-in-from-bottom-4 duration-1000">
                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-4">
                        <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-xl bg-orange-500/10 text-orange-500 flex items-center justify-center shadow-sm">
                                <FileCode size={20} />
                            </div>
                            <h3 className="text-sm font-black uppercase tracking-widest opacity-80">Equipment Procured from Altrak</h3>
                        </div>
                        <button onClick={() => addEquipmentRow('altrak')} className={`p-2 rounded-xl transition-all shadow-sm ${theme === 'dark' ? 'bg-white/5 hover:bg-white/10 text-slate-400' : 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-600'}`}>
                            <Plus size={18} />
                        </button>
                    </div>

                    <div className="space-y-4">
                        {altrakEquipment.map((eq, idx) => (
                            <div key={idx} className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-5 rounded-2xl border shadow-sm ${theme === 'dark' ? 'bg-white/[0.02] border-white/5' : 'bg-white border-slate-200'}`}>
                                {['brand', 'model', 'machineSN', 'engineModel', 'engineSN', 'delDate'].map((field) => (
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
                                            className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-orange-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-orange-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-300 focus:border-orange-500/30 shadow-inner'}`}
                                        />
                                    </div>
                                ))}
                            </div>
                        ))}
                    </div>

                    <div className="flex items-center justify-between border-b border-slate-100 dark:border-white/5 pb-4 pt-6">
                        <div className="flex items-center space-x-3">
                            <div className="w-10 h-10 rounded-xl bg-slate-500/10 text-slate-500 flex items-center justify-center shadow-sm">
                                <FileCode size={20} />
                            </div>
                            <h3 className="text-sm font-black uppercase tracking-widest opacity-80">List of Other Equipment</h3>
                        </div>
                        <button onClick={() => addEquipmentRow('other')} className={`p-2 rounded-xl transition-all shadow-sm ${theme === 'dark' ? 'bg-white/5 hover:bg-white/10 text-slate-400' : 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-600'}`}>
                            <Plus size={18} />
                        </button>
                    </div>

                    <div className="space-y-4">
                        {otherEquipment.map((eq, idx) => (
                            <div key={idx} className={`grid grid-cols-1 md:grid-cols-2 lg:grid-cols-3 gap-4 p-5 rounded-2xl border shadow-sm ${theme === 'dark' ? 'bg-white/[0.02] border-white/5' : 'bg-white border-slate-200'}`}>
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
                                            className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-slate-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-slate-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-300 focus:border-slate-500/30 shadow-inner'}`}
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
                        <button onClick={addAffiliationRow} className={`p-2 rounded-xl transition-all shadow-sm ${theme === 'dark' ? 'bg-white/5 hover:bg-white/10 text-slate-400' : 'bg-white hover:bg-slate-50 border border-slate-200 text-slate-600'}`}>
                            <Plus size={18} />
                        </button>
                    </div>
                    <div className="space-y-4">
                        {affiliations.map((af, idx) => (
                            <div key={idx} className={`grid grid-cols-1 lg:grid-cols-3 gap-4 p-5 rounded-2xl border shadow-sm ${theme === 'dark' ? 'bg-white/[0.02] border-white/5' : 'bg-white border-slate-200'}`}>
                                <div className="space-y-1 group">
                                    <label htmlFor={`detail-af-name-${idx}`} className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1 group-focus-within:text-purple-500 transition-colors">Company Name</label>
                                    <input id={`detail-af-name-${idx}`} name={`detail-af-name-${idx}`} placeholder="e.g. PT. TRAC" value={af.name} onChange={(e) => updateAffiliation(idx, 'name', e.target.value)} className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-purple-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-purple-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-300 focus:border-purple-500/30 shadow-inner'}`} />
                                </div>
                                <div className="col-span-1 lg:col-span-2 space-y-1 group">
                                    <label htmlFor={`detail-af-address-${idx}`} className="text-[9px] font-black uppercase tracking-widest text-slate-400 ml-1 group-focus-within:text-purple-500 transition-colors">Address</label>
                                    <input id={`detail-af-address-${idx}`} name={`detail-af-address-${idx}`} placeholder="Full Address" value={af.address} onChange={(e) => updateAffiliation(idx, 'address', e.target.value)} className={`w-full px-4 py-3 border rounded-xl text-xs font-bold outline-none focus:ring-4 focus:ring-purple-500/10 transition-all ${theme === 'dark' ? 'bg-white/5 border-white/5 text-white placeholder:text-slate-600 focus:border-purple-500/30' : 'bg-slate-50 border-slate-200 text-slate-700 placeholder:text-slate-300 focus:border-purple-500/30 shadow-inner'}`} />
                                </div>
                            </div>
                        ))}
                    </div>
                </section>
            </div>
        </>
    );
}
