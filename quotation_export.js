/**
 * quotation_export.js
 * Handles exporting the quotation to PDF format
 * Based on sandbox/export.js implementation
 */

/**
 * Export the quotation to PDF using html2pdf.js
 */
function exportQuotationToPDF() {
    // Get the element to export - the final preview container
    const element = document.getElementById('final-preview-container');
    const refNo = document.getElementById('input-ref')?.value || 'Quotation';

    if (!element) {
        alert('Please complete the payment stages section before exporting.');
        return;
    }

    // Configure PDF options
    const opt = {
        margin: 0,
        filename: `${refNo}.pdf`,
        image: { type: 'jpeg', quality: 0.98 },
        html2canvas: { scale: 2, useCORS: true },
        jsPDF: { unit: 'mm', format: 'a4', orientation: 'portrait' }
    };

    // Clone the element
    const clone = element.cloneNode(true);

    // Style the clone container
    clone.style.width = '794px'; // A4 width at 96 DPI
    clone.style.margin = '0 auto';
    clone.style.padding = '0';
    // Style the clone container
    clone.style.width = '794px'; // A4 width at 96 DPI
    clone.style.margin = '0 auto';
    clone.style.padding = '0';
    clone.style.background = 'white';

    // Append to body to perform layout calculations
    document.body.appendChild(clone);

    // --- CLEANUP & PAGINATION LOGIC ---

    // 1. Remove naturally empty pages (basic cleanup)
    const originalPages = clone.querySelectorAll('.unique-preview-paper');
    originalPages.forEach((page, index) => {
        // Reset styles for export
        page.style.boxShadow = 'none';
        page.style.margin = '0';
        page.style.width = '100%';
        page.style.border = 'none';
        page.style.height = 'auto'; // Allow height to be natural for calculation
        page.style.minHeight = '297mm';
        page.style.display = 'flex';
        page.style.flexDirection = 'column';

        // Check if empty
        const hasTables = page.querySelectorAll('table').length > 0;
        const hasInfoRows = page.querySelectorAll('.unique-info-row').length > 0;
        const bodyText = page.innerText.trim();

        // Use a heuristic: if no tables, no client info rows, and very little text, it's a blank page
        if (!hasTables && !hasInfoRows && bodyText.length < 50) {
            console.log(`Removing empty page ${index + 1}`);
            page.remove();
        }
    });

    // 2. Perform Pagination (Split Tables)
    const MAX_HEIGHT = 1123;
    let pages = clone.querySelectorAll('.unique-preview-paper');
    let pageIndex = 0;
    let loopSafety = 0; // Prevent infinite loops

    while (pageIndex < pages.length && loopSafety < 50) {
        loopSafety++;
        let currentPage = pages[pageIndex];

        // Calculate natural height
        const currentHeight = currentPage.offsetHeight;

        if (currentHeight > MAX_HEIGHT) {
            console.log(`Page ${pageIndex + 1} overflowed (${currentHeight}px). Attempting split...`);

            // Check if there is a payment table to split
            const table = currentPage.querySelector('#payment-stages-list table');
            if (table) {
                // Create a New Page
                const newPage = currentPage.cloneNode(true);

                // CLEANUP NEW PAGE
                const feesSec = newPage.querySelector('#fees-section');
                if (feesSec) feesSec.remove();

                const paymentContent = newPage.querySelector('#payment-schedule-section');

                // Update Title
                const titleNode = paymentContent ? paymentContent.querySelector('div[style*="text-decoration: underline"]') : null;
                if (titleNode) titleNode.textContent = "Payment Schedule (Contd.):";

                // Get New Table and clear it
                const newTable = newPage.querySelector('table');
                if (newTable) {
                    const newTbody = newTable.querySelector('tbody');
                    if (newTbody) newTbody.innerHTML = '';
                }

                // PREPARE CURRENT PAGE FOR SPLIT
                const tbody = table.querySelector('tbody');
                if (!tbody) continue;

                const rows = Array.from(tbody.querySelectorAll('tr'));
                tbody.innerHTML = ''; // Clear and re-add

                let splitIndex = -1;

                // Add rows back one by one to find breaking point
                for (let i = 0; i < rows.length; i++) {
                    tbody.appendChild(rows[i]);
                    // Check if overflow
                    if (currentPage.offsetHeight > MAX_HEIGHT - 40) {
                        tbody.removeChild(rows[i]);
                        splitIndex = i;
                        break;
                    }
                }

                // SAFEGUARD: If even the first row doesn't fit (splitIndex === 0)
                if (splitIndex === 0) {
                    const hasFees = currentPage.querySelector('#fees-section');
                    if (!hasFees) {
                        console.warn("Row 0 overflow on continuation page. Forcing progress by keeping Row 0.");
                        // Force keep Row 0 here (clipped) to avoid infinite loop
                        splitIndex = 1;
                        tbody.appendChild(rows[0]);
                    }
                }

                if (splitIndex !== -1 && newPage.querySelector('table')) {
                    const newTbody = newPage.querySelector('table tbody');
                    // Move remaining rows to new page
                    for (let i = splitIndex; i < rows.length; i++) {
                        if (newTbody) newTbody.appendChild(rows[i]);
                    }

                    // Insert New Page after Current
                    currentPage.parentNode.insertBefore(newPage, currentPage.nextSibling);

                    // Update Footer Page Numbers immediately
                    updatePageFooterNumbers(currentPage, pageIndex + 1);
                    updatePageFooterNumbers(newPage, pageIndex + 2);

                    // Refresh Pages List
                    pages = clone.querySelectorAll('.unique-preview-paper');

                } else {
                    // Could not split cleanly, continue
                    console.warn(`Could not split page ${pageIndex + 1} cleanly`);
                }

            }
        }
        pageIndex++;
    }

    // Final Footer Logic: Update all page numbers sequentially
    updateAllPageNumbers(clone);

    // CLEANUP: Remove any pages that are completely empty (created during pagination)
    let finalPages = clone.querySelectorAll('.unique-preview-paper');
    finalPages.forEach((page) => {
        const tables = page.querySelectorAll('table');
        const hasContent = page.innerText.trim().length > 0;

        // Remove page if it has no meaningful content and no tables with rows
        let hasTableRows = false;
        tables.forEach(table => {
            if (table.querySelectorAll('tbody tr').length > 0) {
                hasTableRows = true;
            }
        });

        if (!hasContent && !hasTableRows) {
            console.log('Removing blank page');
            page.remove();
        }
    });

    // Fix typography for PDF
    const allPages = clone.querySelectorAll('.unique-preview-paper');
    allPages.forEach((page, idx) => {
        page.style.fontFamily = "'Times New Roman', Times, serif";
        page.style.setProperty('font-size', '11pt', 'important');

        // Keep fixed height for proper footer positioning at bottom of page
        page.style.height = '297mm';
        page.style.display = 'flex';
        page.style.flexDirection = 'column';
        page.style.overflow = 'hidden';

        // Apply page break only between pages (not after the last one)
        if (idx < allPages.length - 1) {
            page.style.pageBreakAfter = 'always';
        }
    });


    // CRITICAL: Exclusive rendering mode check
    // Ensure styles capture correctly
    const clientInfoSections = clone.querySelectorAll('.unique-client-info');
    clientInfoSections.forEach(section => {
        // ... styling fixes ...
    });

    // Hide the main app to ensure html2canvas captures ONLY our target content
    const mainContainer = document.querySelector('.app-container');
    if (mainContainer) mainContainer.style.display = 'none';

    // Generate PDF
    html2pdf().set(opt).from(clone).save().then(() => {
        document.body.removeChild(clone);
        if (mainContainer) mainContainer.style.display = 'flex';
    }).catch(err => {
        console.error('PDF Export Error:', err);
        document.body.removeChild(clone);
        if (mainContainer) mainContainer.style.display = 'flex';
    });
}

// Helper to update page numbers
function updatePageFooterNumbers(pageElement, number) {
    const footerLeft = pageElement.querySelector('.unique-footer-left');
    if (footerLeft) {
        footerLeft.textContent = `P a g e | ${number}`;
    }
}

function updateAllPageNumbers(container) {
    const pages = container.querySelectorAll('.unique-preview-paper');
    pages.forEach((page, index) => {
        updatePageFooterNumbers(page, index + 1);
    });
}
