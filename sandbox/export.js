/**
 * export.js
 * Handles exporting the preview content to PDF and Word formats.
 */

/* 
 * Helper function to fetch external CSS content.
 * This ensures styling is preserved in the Word export.
 */
async function fetchStyles() {
    try {
        const response = await fetch('style.css');
        return await response.text();
    } catch (error) {
        console.error('Error loading styles:', error);
        return '';
    }
}

/**
 * Export the current preview to PDF using html2pdf.js
 */
function exportToPDF() {
    // Get the element to export
    const element = document.getElementById('previewContainer');
    const refNo = document.getElementById('reference').value || 'Quotation';

    // Configure PDF options - remove pagebreak mode to avoid conflicts
    const opt = {
        margin: 0,
        filename: `${refNo}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' } // A4 is 210mm x 297mm
    };

    // Clone the element
    const clone = element.cloneNode(true);

    // Style the clone to strictly match A4 dimensions at 96 DPI (approx 794px)
    // This prevents html2canvas from capturing a wide desktop view and scaling it down.
    clone.style.width = '794px';
    clone.style.margin = '0 auto';
    clone.style.padding = '0';
    clone.style.position = 'static'; // Default flow
    clone.style.display = 'block';
    clone.style.background = 'white';
    clone.style.fontFamily = "'Times New Roman', Times, serif"; // Force font for PDF
    clone.style.setProperty('font-size', '11pt', 'important');

    // Adjust internal page styles for export
    const pages = clone.querySelectorAll('.page');

    // Remove empty pages before export
    pages.forEach((page, index) => {
        const pageBody = page.querySelector('.page-body');

        // Check if page is truly empty by looking for meaningful content
        let isEmpty = false;
        if (pageBody) {
            const hasTables = pageBody.querySelectorAll('table').length > 0;
            const hasClientInfo = pageBody.querySelectorAll('.client-info-export-fix').length > 0;
            const hasHeader = pageBody.querySelectorAll('.preview-header').length > 0;
            const hasText = pageBody.textContent.trim().length > 0;

            // Page is empty if it has no tables, no client info, no header, and no text
            isEmpty = !hasTables && !hasClientInfo && !hasHeader && !hasText;

            console.log(`Page ${index + 1}: isEmpty=${isEmpty}, hasTables=${hasTables}, hasClientInfo=${hasClientInfo}, hasHeader=${hasHeader}, textLength=${pageBody.textContent.trim().length}`);
        }

        if (isEmpty) {
            console.log(`Removing empty page ${index + 1}`);
            page.remove();
            return; // Skip processing this page
        }

        page.style.boxShadow = 'none';
        page.style.margin = '0';
        page.style.width = '100%'; // Fill the 794px container
        // Reduce padding to minimize whitespace as requested
        page.style.padding = '13mm 15mm';
        page.style.border = 'none';

        // Keep the page structure but avoid duplicate breaks
        page.style.display = 'block';
        page.style.position = 'relative';

        // Restore fixed A4 height to maintain proper footer positioning
        page.style.height = '297mm';
        page.style.minHeight = '297mm';
        page.style.display = 'flex';
        page.style.flexDirection = 'column';
        page.style.justifyContent = 'flex-start'; // Ensure content starts at top

        page.style.fontFamily = "'Times New Roman', Times, serif"; // Ensure pages inherit
        page.style.setProperty('font-size', '11pt', 'important');
    });

    // Update pages list after removal - NO page breaks applied
    const remainingPages = clone.querySelectorAll('.page');
    console.log(`Total remaining pages after removal: ${remainingPages.length}`);
    console.log('Letting html2pdf handle pagination automatically');

    // Fix client info font size specifically for PDF export
    const clientInfoSections = clone.querySelectorAll('.client-info-export-fix');
    clientInfoSections.forEach(section => {
        const labels = section.querySelectorAll('.info-label');
        const values = section.querySelectorAll('.info-value');

        labels.forEach(label => {
            label.style.setProperty('font-size', '9.5pt', 'important');
            label.style.setProperty('font-family', "'Times New Roman', Times, serif", 'important');
        });

        values.forEach(value => {
            value.style.setProperty('font-size', '9.5pt', 'important');
            value.style.setProperty('font-family', "'Times New Roman', Times, serif", 'important');
        });
    });

    // CRITICAL: Exclusive rendering mode
    // Hide the main app to ensure html2canvas captures ONLY our target content in the standard flow.
    const mainContainer = document.querySelector('.container');
    if (mainContainer) mainContainer.style.display = 'none';

    document.body.appendChild(clone);

    // Generate PDF and then cleanup
    html2pdf().set(opt).from(clone).save().then(() => {
        document.body.removeChild(clone);
        if (mainContainer) mainContainer.style.display = 'block';
    }).catch(err => {
        console.error('PDF Export Error:', err);
        document.body.removeChild(clone);
        if (mainContainer) mainContainer.style.display = 'block';
    });
}

/**
 * Export the current preview to Word (.doc)
 */
async function exportToWord() {
    const refNo = document.getElementById('reference').value || 'Quotation';
    const element = document.getElementById('previewContainer');

    // Fetch styles to inline them
    const styles = await fetchStyles();

    // Create a complete HTML document structure
    // Word handles HTML better when it has a clear head/body and XML namespaces
    const preHtml = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head>
        <meta charset='utf-8'>
        <title>Export HTML to Word Document with JavaScript</title>
        <style>
            ${styles}
            /* Add additional Word-specific overrides */
            body { font-family: 'Times New Roman', serif; font-size: 11pt; }
            .page { 
                box-shadow: none; 
                margin: 0; 
                border: none;
                width: 100%;
                max-width: 100%;
                font-family: 'Times New Roman', serif;
            }
            .preview-container {
                background-color: white;
                padding: 0;
                font-family: 'Times New Roman', serif;
            }
            table { border-collapse: collapse; width: 100%; font-family: 'Times New Roman', serif; font-size: 11pt; }
            td, th { border: 1px solid #000; padding: 5px; }
            /* Ensure page breaks are respected in Word */
            .page { page-break-after: always; }
            .page:last-child { page-break-after: auto; }
        </style>
    </head><body>`;

    const postHtml = "</body></html>";

    // Get the HTML content
    // We clone and clean slightly to ensure it looks good
    const clone = element.cloneNode(true);
    const pages = clone.querySelectorAll('.page');
    pages.forEach(page => {
        page.style.boxShadow = 'none';
        page.style.marginBottom = '20px'; // spacing in web view, but page break handles it in word
    });

    const html = preHtml + clone.innerHTML + postHtml;

    // Create a Blob with the correct MIME type for Word
    const blob = new Blob(['\ufeff', html], {
        type: 'application/msword'
    });

    // Create download link
    const url = 'data:application/vnd.ms-word;charset=utf-8,' + encodeURIComponent(html);

    // Create a temporary link element to trigger download
    const downloadLink = document.createElement("a");
    document.body.appendChild(downloadLink);

    // Use navigator.msSaveOrOpenBlob for IE support if needed (unlikely for this user but good practice)
    // Otherwise standard download
    if (navigator.msSaveOrOpenBlob) {
        navigator.msSaveOrOpenBlob(blob, `${refNo}.doc`);
    } else {
        downloadLink.href = URL.createObjectURL(blob);
        downloadLink.download = `${refNo}.doc`;
        downloadLink.click();
    }

    document.body.removeChild(downloadLink);

    // Clean up
    URL.revokeObjectURL(downloadLink.href);
}

/**
 * GENERATE BLOB FUNCTIONS FOR BACKEND SAVING
 */

/**
 * Generates a PDF Blob of the preview container
 * @returns {Promise<Blob>}
 */
function generatePDFBlob() {
    return new Promise((resolve, reject) => {
        const element = document.getElementById('previewContainer');
        const refNo = document.getElementById('reference').value || 'Quotation';

        // Same options as exportToPDF
        const opt = {
            margin: 0,
            filename: `${refNo}.pdf`,
            image: { type: 'jpeg', quality: 0.98 },
            html2canvas: { scale: 2, useCORS: true },
            jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
        };

        const clone = element.cloneNode(true);
        // Apply same styling as exportToPDF
        clone.style.width = '794px';
        clone.style.margin = '0 auto';
        clone.style.padding = '0';
        clone.style.position = 'static';
        clone.style.display = 'block';
        clone.style.background = 'white';
        clone.style.fontFamily = "'Times New Roman', Times, serif";
        clone.style.setProperty('font-size', '11pt', 'important');

        const pages = clone.querySelectorAll('.page');
        pages.forEach((page, index) => {
            const pageBody = page.querySelector('.page-body');
            let isEmpty = false;
            if (pageBody) {
                const hasTables = pageBody.querySelectorAll('table').length > 0;
                const hasClientInfo = pageBody.querySelectorAll('.client-info-export-fix').length > 0;
                const hasHeader = pageBody.querySelectorAll('.preview-header').length > 0;
                const hasText = pageBody.textContent.trim().length > 0;
                isEmpty = !hasTables && !hasClientInfo && !hasHeader && !hasText;
            }

            if (isEmpty) {
                page.remove();
                return;
            }

            page.style.boxShadow = 'none';
            page.style.margin = '0';
            page.style.width = '100%';
            page.style.padding = '13mm 15mm';
            page.style.border = 'none';
            page.style.display = 'block';
            page.style.position = 'relative';
            page.style.height = '297mm';
            page.style.minHeight = '297mm';
            page.style.display = 'flex';
            page.style.flexDirection = 'column';
            page.style.justifyContent = 'flex-start';
            page.style.fontFamily = "'Times New Roman', Times, serif";
            page.style.setProperty('font-size', '11pt', 'important');
        });

        const clientInfoSections = clone.querySelectorAll('.client-info-export-fix');
        clientInfoSections.forEach(section => {
            const labels = section.querySelectorAll('.info-label');
            const values = section.querySelectorAll('.info-value');
            labels.forEach(l => { l.style.setProperty('font-size', '9.5pt', 'important'); l.style.fontFamily = "'Times New Roman', Times, serif"; });
            values.forEach(v => { v.style.setProperty('font-size', '9.5pt', 'important'); v.style.fontFamily = "'Times New Roman', Times, serif"; });
        });

        // Hide main app
        const mainContainer = document.querySelector('.container');
        if (mainContainer) mainContainer.style.display = 'none';
        document.body.appendChild(clone);

        html2pdf().set(opt).from(clone).outputPdf('blob').then((blob) => {
            document.body.removeChild(clone);
            if (mainContainer) mainContainer.style.display = 'block';
            resolve(blob);
        }).catch(err => {
            document.body.removeChild(clone);
            if (mainContainer) mainContainer.style.display = 'block';
            reject(err);
        });
    });
}

/**
 * Generates a Word Doc Blob
 * @returns {Promise<Blob>}
 */
async function generateWordBlob() {
    const element = document.getElementById('previewContainer');
    const styles = await fetchStyles();

    const preHtml = `<html xmlns:o='urn:schemas-microsoft-com:office:office' xmlns:w='urn:schemas-microsoft-com:office:word' xmlns='http://www.w3.org/TR/REC-html40'>
    <head><meta charset='utf-8'><title>Export</title>
    <style>
        ${styles}
        body { font-family: 'Times New Roman', serif; font-size: 11pt; }
        .page { box-shadow: none; margin: 0; border: none; width: 100%; max-width: 100%; font-family: 'Times New Roman', serif; }
        .preview-container { background-color: white; padding: 0; font-family: 'Times New Roman', serif; }
        table { border-collapse: collapse; width: 100%; font-family: 'Times New Roman', serif; font-size: 11pt; }
        td, th { border: 1px solid #000; padding: 5px; }
        .page { page-break-after: always; }
        .page:last-child { page-break-after: auto; }
    </style></head><body>`;
    const postHtml = "</body></html>";

    const clone = element.cloneNode(true);
    const pages = clone.querySelectorAll('.page');
    pages.forEach(page => {
        page.style.boxShadow = 'none';
        page.style.marginBottom = '20px';
    });

    const html = preHtml + clone.innerHTML + postHtml;

    return new Blob(['\ufeff', html], {
        type: 'application/msword'
    });
}
