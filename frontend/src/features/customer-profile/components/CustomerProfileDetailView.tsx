"use client";

import Image from "next/image";
import { ChevronLeft, ChevronRight, ArrowLeft, FileEdit, Printer, Edit3 } from "lucide-react";
import Link from "next/link";
import React from "react";
import { DecisionMaker, Equipment, Affiliation, CustomerProfileForm } from "@/features/customer-profile/types";

type Props = {
    mode: string;
    activePreviewPage: number;
    setActivePreviewPage: (n: number) => void;
    formData: CustomerProfileForm;
    decisionMakers: DecisionMaker[];
    altrakEquipment: Equipment[];
    otherEquipment: Equipment[];
    affiliations: Affiliation[];
    isSaved: boolean;
    handleExportWord: () => void;
    handlePrint: () => void;
    router: any;
};

export default function CustomerProfileDetailView(props: Props) {
    const { mode, activePreviewPage, setActivePreviewPage, formData, decisionMakers, altrakEquipment, otherEquipment, affiliations, isSaved, handleExportWord, handlePrint, router } = props;

    return (
        <div className={`${mode === 'view' ? 'w-full flex' : 'hidden lg:flex lg:w-7/12 xl:w-[55%]'} bg-slate-800 flex-col items-center py-10 px-4 overflow-y-auto custom-scrollbar relative transition-all duration-500 print:flex print:w-full print:bg-white print:p-0 print:m-0 print:overflow-visible`}>
            <div className="sticky top-0 z-20 flex items-center justify-between w-full max-w-[210mm] mb-8 bg-slate-900/80 backdrop-blur-xl p-4 rounded-3xl border border-white/10 shadow-2xl print:hidden">
                <div className="flex items-center space-x-4">
                    {mode === 'view' && (
                        <Link href="/customer-profile" className="flex items-center px-4 py-2 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all backdrop-blur-md active:scale-90">
                            <ArrowLeft size={16} className="mr-2" /> Daftar
                        </Link>
                    )}
                    <div className="flex items-center space-x-2">
                        <div className="w-2 h-2 rounded-full bg-emerald-500 animate-pulse"></div>
                        <span className="text-[10px] font-black text-white uppercase tracking-widest hidden sm:inline-block">
                            {mode === 'edit' ? 'Pratinjau Langsung' : 'Mode Analisis Profil'}
                        </span>
                    </div>
                </div>

                {mode === 'view' && (
                    <div className="flex items-center space-x-6 text-white/40 hidden md:flex">
                        <button onClick={() => setActivePreviewPage(1)} className={`hover:text-white transition-colors ${activePreviewPage === 1 ? 'text-white' : ''}`}>
                            <ChevronLeft size={24} />
                        </button>
                        <span className="text-xs font-black uppercase tracking-widest">Halaman {activePreviewPage} dari 2</span>
                        <button onClick={() => setActivePreviewPage(2)} className={`hover:text-white transition-colors ${activePreviewPage === 2 ? 'text-white' : ''}`}>
                            <ChevronRight size={24} />
                        </button>
                    </div>
                )}

                <div className="flex items-center space-x-3">
                    {mode === 'view' && (
                        <button
                            onClick={() => router.push(`/customer-profile/detail?id=${(formData && formData.document_number) || ''}&mode=edit`)}
                            className="flex items-center px-4 py-3 bg-indigo-600 hover:bg-indigo-500 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all shadow-xl shadow-indigo-900/20 active:scale-90"
                        >
                            <Edit3 size={16} className="mr-2" /> Ubah
                        </button>
                    )}
                    <button onClick={handleExportWord} className="flex items-center px-4 py-3 bg-white/10 hover:bg-white/20 text-white rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
                        <FileEdit size={16} className="xl:mr-2" /> <span className="hidden xl:inline-block">Word</span>
                    </button>
                    <button onClick={handlePrint} className="flex items-center px-6 py-3 bg-teal-600 hover:bg-teal-500 text-white shadow-lg shadow-teal-500/30 rounded-xl text-[10px] font-black uppercase tracking-widest transition-all">
                        <Printer size={16} className="mr-2" /> <span>PDF / CETAK</span>
                    </button>
                </div>
            </div>

            <div className={`flex items-center space-x-6 text-white/40 mb-6 bg-black/20 px-6 py-2 rounded-full print:hidden ${mode === 'view' ? 'md:hidden' : ''}`}>
                <button onClick={() => setActivePreviewPage(1)} className={`hover:text-white transition-colors ${activePreviewPage === 1 ? 'text-white' : ''}`}>
                    <ChevronLeft size={24} />
                </button>
                <span className="text-xs font-black uppercase tracking-widest">Halaman {activePreviewPage} dari 2</span>
                <button onClick={() => setActivePreviewPage(2)} className={`hover:text-white transition-colors ${activePreviewPage === 2 ? 'text-white' : ''}`}>
                    <ChevronRight size={24} />
                </button>
            </div>

            <style type="text/css" media="print">
                {`
                @page { size: A4 portrait; margin: 15mm; }
                body { -webkit-print-color-adjust: exact; print-color-adjust: exact; background: white !important; }
                .page-container { page-break-after: always; break-after: page; }
                .page-container:last-child { page-break-after: auto; break-after: auto; }
              `}
            </style>

            <div className="relative group w-full flex justify-center overflow-x-auto pb-20 print:p-0 print:m-0 print:overflow-visible">
                <div
                    id="document-preview-content"
                    className="w-[210mm] bg-white shadow-2xl text-black flex flex-col relative transition-all duration-500 scale-[0.6] lg:scale-[0.7] xl:scale-[0.85] origin-top print:scale-100 print:shadow-none print:w-full print:max-w-none"
                    style={{ fontFamily: '"Times New Roman", Times, serif', fontSize: '12pt', lineHeight: '1.5' }}
                >
                    {!isSaved && mode === "edit" && (
                        <div className="absolute inset-0 pointer-events-none flex items-center justify-center overflow-hidden z-0 print:hidden">
                            <div className="text-[120px] font-black text-slate-200 -rotate-45 opacity-40 tracking-[0.2em] uppercase select-none">DRAFT</div>
                        </div>
                    )}

                    {/* Page 1 */}
                    <div key={`page-1-${activePreviewPage}`} className={`page-container p-[20mm] print:p-0 w-[210mm] min-h-[297mm] print:w-full print:min-h-0 print:h-auto ${activePreviewPage === 1 ? 'block animate-in fade-in slide-in-from-bottom-8 duration-700' : 'hidden'} print:block mx-auto relative z-10`}>
                        <div className="flex items-center justify-between mb-8 pt-2">
                            <div className="w-[120px] shrink-0">
                                <Image src="/assets/img/sabda-logo.png" alt="Logo" width={100} height={60} className="object-contain" style={{ width: 'auto', height: '60px' }} />
                            </div>
                            <div className="flex-1 flex justify-center">
                                <h1 className="text-[16pt] font-bold tracking-wide">PROFIL PELANGGAN</h1>
                            </div>
                            <div className="w-[120px] shrink-0"></div>
                        </div>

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
                                    <td className="align-top">Telephone</td>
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

                        {/* Nature of Business simplified rendering kept in parent view */}
                    </div>

                    {/* Page 2 simplified */}
                    <div key={`page-2-${activePreviewPage}`} className={`page-container p-[20mm] print:p-0 w-[210mm] min-h-[297mm] print:w-full print:min-h-0 print:h-auto ${activePreviewPage === 2 ? 'block animate-in fade-in slide-in-from-bottom-8 duration-700' : 'hidden'} print:block mx-auto relative z-10`}>
                        <div className="mb-6 h-[70px]">
                            <Image src="/assets/img/sabda-logo.png" alt="Logo" width={100} height={60} className="object-contain" />
                        </div>

                        <div className="space-y-6 text-[11pt]">
                            <div className="flex items-center">
                                <span className="w-[180px] font-bold">Perusahaan Induk</span>
                                <span className="w-[20px] font-bold">:</span>
                                <span className="flex-1 uppercase">{formData.parentCompany}</span>
                            </div>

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
                                    </tbody>
                                </table>
                            </div>
                        </div>
                    </div>
                </div>
            </div>
        </div>
    );
}
