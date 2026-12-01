export const tailwindColorMap: Record<string, { accent: string; soft: string }> = {
  blue: { accent: "bg-blue-500/10 text-blue-500", soft: "bg-blue-50 text-blue-600" },
  emerald: { accent: "bg-emerald-500/10 text-emerald-500", soft: "bg-emerald-50 text-emerald-600" },
  orange: { accent: "bg-orange-500/10 text-orange-500", soft: "bg-orange-50 text-orange-600" },
  amber: { accent: "bg-amber-500/10 text-amber-500", soft: "bg-amber-50 text-amber-600" },
  violet: { accent: "bg-violet-500/10 text-violet-500", soft: "bg-violet-50 text-violet-600" },
  purple: { accent: "bg-purple-500/10 text-purple-500", soft: "bg-purple-50 text-purple-600" },
  teal: { accent: "bg-teal-500/10 text-teal-500", soft: "bg-teal-50 text-teal-600" },
  rose: { accent: "bg-rose-500/10 text-rose-500", soft: "bg-rose-50 text-rose-600" },
  slate: { accent: "bg-slate-500/10 text-slate-500", soft: "bg-slate-50 text-slate-600" },
  indigo: { accent: "bg-indigo-500/10 text-indigo-500", soft: "bg-indigo-50 text-indigo-600" },
  cyan: { accent: "bg-cyan-500/10 text-cyan-500", soft: "bg-cyan-50 text-cyan-600" },
};

export function getAccentColorClasses(color: string) {
  return tailwindColorMap[color]?.accent ?? tailwindColorMap.blue.accent;
}

export function getSoftColorClasses(color: string) {
  return tailwindColorMap[color]?.soft ?? tailwindColorMap.blue.soft;
}
