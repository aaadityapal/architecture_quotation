// =====================================================
//  Drawing Schedule Tab — drawing_schedule.js
//  Auto-syncs floors from the Scope of Work (Tab 2) iframe.
//  Renders a full drawing list grouped by floor → category.
// =====================================================

// ─── Ordered list of all possible floors ──────────────────────────────────────
const DS_ALL_FLOORS = [
    'Basement 2',
    'Basement 1',
    'Stilt',
    'Ground Floor',
    'Floor 1',
    'Floor 2',
    'Floor 3',
    'Floor 4',
    'Floor 5',
    'Floor 6',
    'Floor 7',
    'Floor 8',
    'Floor 9',
    'Floor 10',
    'Mumty',
    'Terrace'
];

// ─── Category display order ────────────────────────────────────────────────────
const DS_ALL_CATEGORIES = [
    'Misc',
    'Structure',
    'Architecture',
    'Electrical',
    'Plumbing',
    'Water Supply',
    'Door & Window',
    '3D View'
];

// ─── Category accent colours ───────────────────────────────────────────────────
const DS_CATEGORY_COLORS = {
    'Misc': '#f59e0b',
    'Structure': '#ef4444',
    'Architecture': '#6366f1',
    'Electrical': '#eab308',
    'Plumbing': '#3b82f6',
    'Water Supply': '#06b6d4',
    'Door & Window': '#8b5cf6',
    '3D View': '#10b981'
};

// ─── State ─────────────────────────────────────────────────────────────────────
let dsSelectedFloors = new Set();
let dsSelectedCategories = new Set(DS_ALL_CATEGORIES); // all ON by default

// =====================================================
//  READ FLOORS FROM THE SCOPE-OF-WORK IFRAME (Tab 2)
// =====================================================
/**
 * Reads `.floor-select` dropdowns inside the plan iframe and returns
 * a unique array of non-empty floor values in the order they appear.
 * @returns {string[]}
 */
function dsGetFloorsFromIframe() {
    try {
        const iframe = document.getElementById('plan-iframe');
        if (!iframe || !iframe.contentDocument) return [];

        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        const selects = iframeDoc.querySelectorAll(
            '.floor-select, select[name^="detailed_floor"]'
        );

        const floors = [];
        selects.forEach(sel => {
            const val = sel.value;
            if (val && val.trim() !== '') {
                floors.push(val.trim());
            }
        });

        // Deduplicate while preserving insertion order
        return [...new Set(floors)];
    } catch (e) {
        console.warn('[DrawingSchedule] Could not read iframe floors:', e);
        return [];
    }
}

/**
 * Applies the floors found in the iframe as the current selection.
 * Shows a banner message if floors were found.
 */
function dsSyncFromIframe() {
    const iframeFloors = dsGetFloorsFromIframe();

    if (iframeFloors.length > 0) {
        dsSelectedFloors = new Set(iframeFloors);
        dsShowSyncBanner(iframeFloors);
    } else {
        // No plan loaded or no floors selected → keep whatever user had
        dsShowNoPlanBanner();
    }

    dsRenderFloorCheckboxes();
    dsRenderPreview();
    dsUpdateStats();
}

// ─── Banner helpers ────────────────────────────────────────────────────────────
function dsShowSyncBanner(floors) {
    const banner = document.getElementById('ds-sync-banner');
    if (!banner) return;
    banner.innerHTML = `
        <span style="font-size:1rem;">✅</span>
        <span>
            <strong>${floors.length} floor${floors.length > 1 ? 's' : ''}</strong>
            auto-loaded from Scope of Work:
            <em>${floors.join(', ')}</em>
        </span>`;
    banner.style.display = 'flex';
}

function dsShowNoPlanBanner() {
    const banner = document.getElementById('ds-sync-banner');
    if (!banner) return;
    banner.innerHTML = `
        <span style="font-size:1rem;">ℹ️</span>
        <span>No plan selected in <strong>Scope of Work</strong>. Select floors manually below.</span>`;
    banner.style.display = 'flex';
}

// =====================================================
//  INIT — runs once DOM is ready
// =====================================================
document.addEventListener('DOMContentLoaded', function () {
    dsRenderFloorCheckboxes();
    dsRenderCategoryCheckboxes();
    dsRenderPreview();
    dsSyncClientInfo();
});

// ─── Hook into switchTab so we auto-sync every time Tab 5 is opened ────────────
const _origSwitchTab = typeof switchTab === 'function' ? switchTab : null;
window.switchTab = function (tabId) {
    if (_origSwitchTab) _origSwitchTab(tabId);

    if (tabId === 'drawing-schedule') {
        // Small delay so the tab DOM is fully visible before we read iframe
        setTimeout(() => {
            dsSyncFromIframe();
            dsSyncClientInfo();
        }, 80);
    }
};

// =====================================================
//  FLOOR CHECKBOXES
// =====================================================
function dsRenderFloorCheckboxes() {
    const container = document.getElementById('ds-floor-checkboxes');
    if (!container) return;

    container.innerHTML = DS_ALL_FLOORS.map(floor => {
        const floorData = masterDrawingList[floor];
        let count = 0;
        if (floorData) {
            Object.values(floorData).forEach(arr => { count += arr.length; });
        }

        // Is this floor imported from the iframe?
        const iframeFloors = dsGetFloorsFromIframe();
        const isFromIframe = iframeFloors.includes(floor);
        const isChecked = dsSelectedFloors.has(floor);
        const fromLabel = isFromIframe
            ? `<span style="font-size:0.65rem; background:#dcfce7; color:#16a34a;
                            border-radius:20px; padding:1px 7px; margin-left:4px;
                            font-weight:600;">from plan</span>`
            : '';

        return `
            <label class="ds-checkbox-row">
                <input type="checkbox" ${isChecked ? 'checked' : ''}
                    onchange="dsToggleFloor('${floor}', this.checked)">
                <span class="ds-label">
                    ${floor}${fromLabel}
                </span>
                <span class="ds-badge">${count}</span>
            </label>`;
    }).join('');
}

function dsToggleFloor(floor, checked) {
    if (checked) {
        dsSelectedFloors.add(floor);
    } else {
        dsSelectedFloors.delete(floor);
    }
    dsRenderPreview();
    dsUpdateStats();
}

function dsSelectAllFloors() {
    dsSelectedFloors = new Set(DS_ALL_FLOORS);
    dsRenderFloorCheckboxes();
    dsRenderPreview();
    dsUpdateStats();
}

function dsClearAllFloors() {
    dsSelectedFloors.clear();
    dsRenderFloorCheckboxes();
    dsRenderPreview();
    dsUpdateStats();
}

// =====================================================
//  CATEGORY CHECKBOXES
// =====================================================
function dsRenderCategoryCheckboxes() {
    const container = document.getElementById('ds-category-checkboxes');
    if (!container) return;

    container.innerHTML = DS_ALL_CATEGORIES.map(cat => {
        const color = DS_CATEGORY_COLORS[cat] || '#6366f1';
        const checked = dsSelectedCategories.has(cat) ? 'checked' : '';
        return `
            <label class="ds-checkbox-row">
                <input type="checkbox" ${checked}
                    onchange="dsToggleCategory('${cat}', this.checked)">
                <span class="ds-label" style="display:flex; align-items:center; gap:6px;">
                    <span style="display:inline-block; width:10px; height:10px;
                                 border-radius:2px; background:${color}; flex-shrink:0;"></span>
                    ${cat}
                </span>
            </label>`;
    }).join('');
}

function dsToggleCategory(cat, checked) {
    if (checked) {
        dsSelectedCategories.add(cat);
    } else {
        dsSelectedCategories.delete(cat);
    }
    dsRenderPreview();
}

// =====================================================
//  STATS
// =====================================================
function dsUpdateStats() {
    const floorsEl = document.getElementById('ds-total-floors');
    const drawingsEl = document.getElementById('ds-total-drawings');
    if (!floorsEl || !drawingsEl) return;

    floorsEl.textContent = dsSelectedFloors.size;

    let total = 0;
    dsSelectedFloors.forEach(floor => {
        const floorData = masterDrawingList[floor];
        if (!floorData) return;
        dsSelectedCategories.forEach(cat => {
            if (floorData[cat]) total += floorData[cat].length;
        });
    });
    drawingsEl.textContent = total;
}

// =====================================================
//  MAIN PREVIEW RENDERER
// =====================================================
function dsRenderPreview() {
    const container = document.getElementById('ds-drawing-content');
    const previewSection = document.querySelector('.preview-section');
    if (!container) return;

    if (dsSelectedFloors.size === 0) {
        container.innerHTML = `
            <div style="color:#999; font-style:italic; text-align:center; padding:30px 0;">
                No floors selected. Select a plan in
                <strong>Scope of Work</strong> or choose floors manually on the left.
            </div>`;
        // Hide the entire preview section when no floors selected
        if (previewSection) {
            previewSection.style.display = 'none';
        }
        dsUpdateStats();
        return;
    }

    // Show preview section when content exists
    if (previewSection) {
        previewSection.style.display = '';
    }

    let serialNo = 1;

    let tableHTML = `
        <table>
            <thead>
                <tr>
                    <th>S.No</th>
                    <th>Category</th>
                    <th>Drawing Name</th>
                </tr>
            </thead>
            <tbody>`;

    // Iterate floors in strict display order (preserves the masterDrawingList ordering)
    DS_ALL_FLOORS.forEach(floor => {
        if (!dsSelectedFloors.has(floor)) return;

        const floorData = masterDrawingList[floor];
        if (!floorData) return;

        // Check whether this floor has any drawings in selected categories
        let hasAny = false;
        DS_ALL_CATEGORIES.forEach(cat => {
            if (dsSelectedCategories.has(cat) && floorData[cat] && floorData[cat].length > 0) {
                hasAny = true;
            }
        });
        if (!hasAny) return;

        // Floor heading row
        tableHTML += `
            <tr class="ds-floor-heading-row">
                <td colspan="3" style="text-transform:uppercase; letter-spacing:0.5px;">
                    🏢 ${floor}
                </td>
            </tr>`;

        // Categories
        DS_ALL_CATEGORIES.forEach(cat => {
            if (!dsSelectedCategories.has(cat)) return;
            const drawings = floorData[cat];
            if (!drawings || drawings.length === 0) return;

            const color = DS_CATEGORY_COLORS[cat] || '#6366f1';

            // Category sub-heading
            tableHTML += `
                <tr class="ds-cat-heading-row">
                    <td colspan="3">
                        <span style="display:inline-block; width:8px; height:8px;
                                     border-radius:2px; background:${color};
                                     margin-right:6px; vertical-align:middle;"></span>
                        ${cat}
                    </td>
                </tr>`;

            // Drawings
            drawings.forEach(drawingName => {
                tableHTML += `
                    <tr>
                        <td>${serialNo++}</td>
                        <td style="color:#475569; font-size:9pt;">${cat}</td>
                        <td style="padding-left:24px;">${drawingName}</td>
                    </tr>`;
            });
        });
    });

    tableHTML += `</tbody></table>`;
    container.innerHTML = tableHTML;
    dsUpdateStats();
}

// =====================================================
//  CLIENT INFO SYNC (Tab 1 → DS preview)
// =====================================================
function dsSyncClientInfo() {
    // Reference No.
    const ref = document.getElementById('input-ref');
    const dsRef = document.getElementById('ds-prev-ref');
    if (ref && dsRef) dsRef.textContent = ref.value;

    // Date
    const dateInput = document.getElementById('input-date');
    const dsDate = document.getElementById('ds-prev-date');
    if (dateInput && dateInput.value && dsDate) {
        const d = new Date(dateInput.value);
        const day = d.getDate();
        const month = d.toLocaleString('default', { month: 'long' });
        const year = d.getFullYear();
        let suffix = 'th';
        if (day === 1 || day === 21 || day === 31) suffix = 'st';
        else if (day === 2 || day === 22) suffix = 'nd';
        else if (day === 3 || day === 23) suffix = 'rd';
        const dayStr = day < 10 ? '0' + day : day;
        dsDate.textContent = `${dayStr}${suffix} ${month}, ${year}`;
    }

    // Client Name
    const client = document.getElementById('input-client');
    const dsClient = document.getElementById('ds-prev-client');
    if (client && dsClient) dsClient.textContent = client.value;

    // Father / Rep
    const father = document.getElementById('input-father');
    const dsFather = document.getElementById('ds-prev-father');
    if (father && dsFather) dsFather.textContent = father.value;

    // Site Address
    const siteAddr = document.getElementById('input-site-addr');
    const dsSite = document.getElementById('ds-prev-site-addr');
    if (siteAddr && dsSite) dsSite.textContent = siteAddr.value;

    // Project
    const project = document.getElementById('input-project');
    const dsProject = document.getElementById('ds-prev-project');
    if (project && dsProject) dsProject.textContent = project.value;

    // Labels: Individual vs Company
    const indBtn = document.getElementById('type-individual');
    const dsLblClient = document.getElementById('ds-prev-lbl-client');
    const dsLblFather = document.getElementById('ds-prev-lbl-father');
    if (indBtn && dsLblClient && dsLblFather) {
        if (indBtn.classList.contains('active')) {
            dsLblClient.textContent = 'Client:';
            dsLblFather.textContent = "Father's Name:";
        } else {
            dsLblClient.textContent = 'Company Name:';
            dsLblFather.textContent = 'Auth. Representative:';
        }
    }
}

// ─── Chain DS client-sync into the existing preview update cascade ──────────────
const _origSyncToPaymentPreview = typeof syncToPaymentPreview === 'function'
    ? syncToPaymentPreview
    : null;

window.syncToPaymentPreview = function () {
    if (_origSyncToPaymentPreview) _origSyncToPaymentPreview();
    dsSyncClientInfo();
};
