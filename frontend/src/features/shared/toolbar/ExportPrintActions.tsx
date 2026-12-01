import { ArrowUpFromLine, Printer } from "lucide-react";

type Density = "compact" | "regular";

interface ExportPrintActionsProps {
  onExport: () => void;
  onPrint: () => void;
  exportTitle?: string;
  printTitle?: string;
  exportDisabled?: boolean;
  printDisabled?: boolean;
  disabled?: boolean;
  density?: Density;
  className?: string;
}

const densityStyles: Record<Density, { wrapper: string; button: string; iconSize: number }> = {
  regular: {
    wrapper: "p-1.5 rounded-2xl",
    button: "p-3 rounded-xl",
    iconSize: 18,
  },
  compact: {
    wrapper: "p-1 rounded-xl",
    button: "p-2 rounded-lg",
    iconSize: 16,
  },
};

export function ExportPrintActions({
  onExport,
  onPrint,
  exportTitle = "Export Excel",
  printTitle = "Print Document",
  exportDisabled = false,
  printDisabled = false,
  disabled = false,
  density = "regular",
  className = "",
}: ExportPrintActionsProps) {
  const styles = densityStyles[density];
  const isGroupDisabled = disabled;
  const isExportDisabled = isGroupDisabled || exportDisabled;
  const isPrintDisabled = isGroupDisabled || printDisabled;

  return (
    <div
      className={`flex items-center bg-white dark:bg-white/5 border border-slate-200 dark:border-white/5 shadow-sm ${styles.wrapper} ${isGroupDisabled ? "opacity-40 grayscale pointer-events-none" : ""} ${className}`.trim()}
    >
      <button
        type="button"
        onClick={onExport}
        disabled={isExportDisabled}
        title={exportTitle}
        aria-label={exportTitle}
        className={`text-emerald-600 hover:bg-emerald-50 dark:hover:bg-emerald-500/10 transition-all active:scale-90 border-r border-slate-100 dark:border-white/5 ${styles.button} ${isExportDisabled ? "opacity-50 pointer-events-none" : ""}`}
      >
        <ArrowUpFromLine size={styles.iconSize} />
      </button>
      <button
        type="button"
        onClick={onPrint}
        disabled={isPrintDisabled}
        title={printTitle}
        aria-label={printTitle}
        className={`text-slate-600 dark:text-slate-400 hover:bg-slate-100 dark:hover:bg-white/10 transition-all active:scale-90 border-l border-slate-100 dark:border-white/5 ${styles.button} ${isPrintDisabled ? "opacity-50 pointer-events-none" : ""}`}
      >
        <Printer size={styles.iconSize} />
      </button>
    </div>
  );
}