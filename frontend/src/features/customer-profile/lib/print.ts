export function printElement(elementId: string) {
    const el = document.getElementById(elementId);
    if (!el) return;
    window.print();
}

export function exportToWord(elementId: string, filename: string, toast?: (msg: string, type?: string) => void) {
    const content = document.getElementById(elementId);
    if (!content) return;

    const clone = content.cloneNode(true) as HTMLElement;
    const pages = clone.querySelectorAll('.page-container');
    pages.forEach(p => p.classList.remove('hidden'));

    const tables = clone.querySelectorAll('table');
    tables.forEach(table => {
        table.setAttribute('border', '1');
        (table as HTMLElement).style.borderCollapse = 'collapse';
        (table as HTMLElement).style.width = '100%';
    });

    const cells = clone.querySelectorAll('td, th');
    cells.forEach(cell => {
        (cell as HTMLElement).style.padding = '4px';
    });

    const imgs = clone.querySelectorAll('img');
    imgs.forEach(img => {
        (img as HTMLImageElement).src = window.location.origin + '/assets/img/sabda-logo.png';
        (img as HTMLElement).style.width = '100px';
        (img as HTMLElement).style.height = '60px';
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
        fileDownload.download = filename;
        fileDownload.click();
        window.URL.revokeObjectURL(url);
        document.body.removeChild(fileDownload);
        if (toast) toast("Word export successful", "success");
    } catch (err) {
        console.error("Word export failed:", err);
        if (toast) toast("Word export failed", "error");
    }
}
