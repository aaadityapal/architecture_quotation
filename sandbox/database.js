/**
 * Upload generated file (PDF or Word) to server
 * @param {Blob} fileBlob - The file blob to upload
 * @param {string} fileType - 'pdf' or 'word'
 * @param {string} fileName - Original filename
 */
async function uploadFile(fileBlob, fileType, fileName) {
    try {
        // Check if quotation is saved
        if (!window.currentQuotationId) {
            // Try to save quotation first
            // Ensure saveQuotation from script.js is called
            if (typeof saveQuotation === 'function') {
                await saveQuotation();
            } else {
                throw new Error('Save function not available');
            }

            if (!window.currentQuotationId) {
                throw new Error('Please save the quotation first');
            }
        }

        console.log('Uploading file:', {
            quotation_id: window.currentQuotationId,
            fileType: fileType,
            fileName: fileName,
            fileSize: fileBlob.size
        });

        const formData = new FormData();
        formData.append('quotation_id', window.currentQuotationId);
        formData.append('file', fileBlob, fileName);

        const response = await fetch('api/upload_file.php', {
            method: 'POST',
            body: formData
        });

        // Log response status
        console.log('Upload response status:', response.status);

        // Get response text first to see what we got
        const responseText = await response.text();
        console.log('Upload response text:', responseText);

        // Try to parse as JSON
        let result;
        try {
            result = JSON.parse(responseText);
        } catch (e) {
            throw new Error('Server returned invalid JSON: ' + responseText.substring(0, 100));
        }

        if (result.success) {
            showNotification('Success', `${fileType.toUpperCase()} file uploaded successfully!`, 'success');
            return result;
        } else {
            throw new Error(result.message || 'Failed to upload file');
        }

    } catch (error) {
        console.error('Upload error:', error);
        showNotification('Error', error.message, 'error');
        throw error;
    }
}

/**
 * Show notification to user
 * @param {string} title - Notification title
 * @param {string} message - Notification message
 * @param {string} type - 'success', 'error', 'info', 'warning'
 */
function showNotification(title, message, type = 'info') {
    // Remove existing notifications
    const existing = document.querySelectorAll('.notification');
    existing.forEach(n => n.remove());

    // Create notification element
    const notification = document.createElement('div');
    notification.className = `notification notification-${type}`;

    const icons = {
        success: '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 12l2 2 4-4m6 2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>',
        error: '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M10 14l2-2m0 0l2-2m-2 2l-2-2m2 2l2 2m7-2a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>',
        info: '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M13 16h-1v-4h-1m1-4h.01M21 12a9 9 0 11-18 0 9 9 0 0118 0z" /></svg>',
        warning: '<svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor"><path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 9v2m0 4h.01m-6.938 4h13.856c1.54 0 2.502-1.667 1.732-3L13.732 4c-.77-1.333-2.694-1.333-3.464 0L3.34 16c-.77 1.333.192 3 1.732 3z" /></svg>'
    };

    notification.innerHTML = `
        <div class="notification-icon">${icons[type]}</div>
        <div class="notification-content">
            <div class="notification-title">${title}</div>
            <div class="notification-message">${message}</div>
        </div>
        <button class="notification-close" onclick="this.parentElement.remove()">
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
            </svg>
        </button>
    `;

    document.body.appendChild(notification);

    // Auto remove after 5 seconds
    setTimeout(() => {
        notification.style.animation = 'slideOut 0.3s ease-out forwards';
        setTimeout(() => notification.remove(), 300);
    }, 5000);
}

/**
 * Auto-save functionality (optional)
 * Saves quotation every 2 minutes if there are changes
 */
let autoSaveInterval = null;
let hasUnsavedChanges = false;

function enableAutoSave() {
    // Mark changes when user interacts with form
    document.querySelectorAll('input, textarea, select').forEach(element => {
        element.addEventListener('change', () => {
            hasUnsavedChanges = true;
        });
    });

    // Auto-save every 2 minutes
    autoSaveInterval = setInterval(async () => {
        if (hasUnsavedChanges) {
            if (typeof saveQuotation === 'function') {
                console.log('Auto-saving quotation...');
                await saveQuotation();
                hasUnsavedChanges = false;
            }
        }
    }, 120000); // 2 minutes
}

function disableAutoSave() {
    if (autoSaveInterval) {
        clearInterval(autoSaveInterval);
        autoSaveInterval = null;
    }
}

// Function to parse HTML to array of strings
function parseDescriptionHTML(html) {
    const tempDiv = document.createElement('div');
    tempDiv.innerHTML = html;
    const items = [];

    // Check for lists
    const lists = tempDiv.querySelectorAll('li');
    if (lists.length > 0) {
        lists.forEach(li => items.push(li.innerHTML));
        return items;
    }

    // Check for paragraphs
    const paragraphs = tempDiv.querySelectorAll('p');
    if (paragraphs.length > 0) {
        paragraphs.forEach(p => {
            const text = p.innerHTML;
            if (text && text !== '<br>') items.push(text);
        });
        return items;
    }

    // Fallback: just return the HTML string as one item if not empty
    if (html && html.trim()) {
        items.push(html);
    }

    return items;
}

/**
 * Auto-save work scope descriptions to database for future reuse
 */
async function autoSaveDescriptions() {
    const scopesToSave = [];

    if (typeof workScopes === 'undefined') return;

    workScopes.forEach(scope => {
        if (!scope.heading || scope.heading === 'Custom Work Scope') return;

        // Traverse Room Areas
        if (scope.roomAreas && Array.isArray(scope.roomAreas)) {
            scope.roomAreas.forEach(room => {
                if (room.subParticulars && Array.isArray(room.subParticulars)) {
                    room.subParticulars.forEach(sub => {
                        if (!sub.description || !sub.rate) return;

                        const descArray = parseDescriptionHTML(sub.description);
                        if (descArray.length === 0) return;

                        scopesToSave.push({
                            heading: scope.heading,
                            service_type: currentService, // Accessing global currentService
                            rate: parseFloat(sub.rate),
                            unit: sub.unit || 'Sq.Ft',
                            description_array: descArray
                        });
                    });
                }
            });
        }
    });

    if (scopesToSave.length === 0) return;

    try {
        const response = await fetch('api/auto_save_scope_descriptions.php', {
            method: 'POST',
            body: JSON.stringify({ scopes: scopesToSave }),
            headers: { 'Content-Type': 'application/json' }
        });
        const result = await response.json();
        if (result.success && result.saved_count > 0) {
            console.log(`Auto-saved ${result.saved_count} new descriptions.`);
            // Reload descriptions to update dropdowns immediately
            // Since loadWorkScopeDescriptions is in script.js and might not be globally exposed yet, check:
            if (window.loadWorkScopeDescriptions) {
                window.loadWorkScopeDescriptions(); // This is undefined in script.js scope currently
            } else if (typeof loadWorkScopeDescriptions === 'function') {
                loadWorkScopeDescriptions();
            }
        }
    } catch (e) {
        console.error('Auto-save descriptions failed:', e);
    }
}

// Add to window object for global access
// Removed saveQuotation from here to avoid conflict with script.js
window.uploadFile = uploadFile;
window.showNotification = showNotification;
window.enableAutoSave = enableAutoSave;
window.disableAutoSave = disableAutoSave;
window.autoSaveDescriptions = autoSaveDescriptions;
