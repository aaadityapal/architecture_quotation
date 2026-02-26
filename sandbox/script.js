// State Management
let currentService = 'Civil';
let workScopeCounter = 0;
let roomAreaCounter = 0; // Counter for room/area IDs
let workScopes = [];
let showFloorTotal = false;
let completedFloors = []; // Array to store completed floor data
let currentActiveFloor = ''; // Track the currently active floor for switching logic
let miscPercentage = 2.5; // Default percentage for Misc
let transportPercentage = 2.5; // Default percentage for Transportation
let selectedNotes = []; // Store selected note indices

// Standard Notes
const standardNotes = [
    "G.S.T Exclude shall be payable as per prevailing Govt. Norms",
    "Electricity & Water required for the work shall be provided by the client free of cost at site",
    "Any extra work not mentioned in the quotation will be charged additionally",
    "Payment terms: Advance payment as agreed, remaining as per work progress",
    "The rates mentioned are valid for 15 days from the date of quotation",
    "Secure storage space for materials to be provided by the client at site",
    "Work shall be executed as per standard engineering quality and practices"
];

// Default headings for the dropdown
const defaultHeadings = [
    'Excavation Work',
    'Foundation Work',
    'Brickwork',
    'Plastering Work',
    'Flooring Work',
    'Electrical Work',
    'Plumbing Work',
    'Painting Work',
    'Carpentry Work',
    'False Ceiling Work',
    'Tiling Work',
    'Waterproofing Work',
    'RCC Work'
];

// Active headings list (will be populated with defaults + database values)
let headings = [...defaultHeadings, 'Custom Work Scope'];
let customRoomOptions = []; // Store fetched custom room options

/**
 * Fetch and merge headings from database
 */
async function loadHeadings() {
    try {
        const response = await fetch('api/get_work_scope_headings.php');
        const result = await response.json();

        if (result.success && Array.isArray(result.headings)) {
            // Merge default and fetched headings
            const allHeadings = new Set([...defaultHeadings, ...result.headings]);

            // Remove 'Custom Work Scope' if it exists in the set to ensure it's added at the end
            if (allHeadings.has('Custom Work Scope')) {
                allHeadings.delete('Custom Work Scope');
            }

            // Sort alphabetically
            headings = Array.from(allHeadings).sort((a, b) => a.localeCompare(b));

            // Add Custom Work Scope at the end
            headings.push('Custom Work Scope');

            // Re-render if there are existing scopes to update dropdowns
            if (workScopes.length > 0) {
                renderWorkScopes();
            }
        }
    } catch (error) {
        console.error('Failed to load headings:', error);
        // Fallback is already set in initial definition
    }
}

// Sample units
const units = [
    'Sq.Ft',
    'Rft',
    'Cft',
    'Nos',
    'Kg',
    'Ton',
    'Ltr',
    'Bag',
    'Cum',
    'Sqm',
    'Rm'
];

/**
 * Navigate to a specific step in the multi-step form
 * @param {number} stepNumber - The step number to navigate to (1-4)
 */
function goToStep(stepNumber) {
    // Update Step Indicators
    document.querySelectorAll('.step').forEach((step, index) => {
        if (index + 1 < stepNumber) {
            step.classList.remove('active');
            step.classList.add('completed');
        } else if (index + 1 === stepNumber) {
            step.classList.add('active');
            step.classList.remove('completed');
        } else {
            step.classList.remove('active', 'completed');
        }
    });

    // Update Progress Line (Approximate for 5 steps)
    const progressFill = document.getElementById('progressFill');
    if (stepNumber === 1) progressFill.style.width = '0%';
    if (stepNumber === 2) progressFill.style.width = '25%';
    if (stepNumber === 3) progressFill.style.width = '50%';
    if (stepNumber === 4) progressFill.style.width = '75%';
    if (stepNumber === 5) progressFill.style.width = '100%';

    // Show Content
    document.querySelectorAll('.step-content').forEach(content => {
        content.classList.remove('active');
    });
    document.getElementById(`step${stepNumber}`).classList.add('active');

    // Render summary when going to step 3
    if (stepNumber === 3) {
        renderSummaryTable();
        renderNotesSelection();
    }

    // Generate preview when going to step 4
    if (stepNumber === 4) {
        generatePreview();
    }
}

/**
 * Select service type (Civil or Interior)
 * @param {string} service - The service type to select
 */
function selectService(service) {
    currentService = service;
    document.getElementById('optionCivil').classList.remove('active');
    document.getElementById('optionInterior').classList.remove('active');

    if (service === 'Civil') {
        document.getElementById('optionCivil').classList.add('active');
    } else {
        document.getElementById('optionInterior').classList.add('active');
    }
}

/**
 * Reset a form to its initial state
 * @param {string} formId - The ID of the form to reset
 */
function resetForm(formId) {
    document.getElementById(formId).reset();
    if (formId === 'formStep2') {
        selectService('Civil');
        document.getElementById('workScopeContainer').classList.remove('active');
        workScopes = [];
        workScopeCounter = 0;
        showFloorTotal = false;
        completedFloors = [];
        document.getElementById('workScopesList').innerHTML = '';
    }
}

/**
 * Add a new work scope to the quotation
 */
function addWorkScope() {
    workScopeCounter++;
    const scopeId = `scope_${workScopeCounter}`;

    const workScope = {
        id: scopeId,
        heading: '',
        isCustomHeadingMode: false,
        roomAreas: [] // Array of {id, roomArea, subParticulars[]}
    };

    workScopes.push(workScope);
    renderWorkScopes();

    // Add first room/area automatically
    setTimeout(() => addRoomArea(scopeId), 100);
}

/**
 * Remove a work scope from the quotation
 * @param {string} scopeId - The ID of the scope to remove
 */
function removeWorkScope(scopeId) {
    workScopes = workScopes.filter(scope => scope.id !== scopeId);
    renderWorkScopes();
}

/**
 * Add a room/area to a work scope
 * @param {string} scopeId - The ID of the scope to add the room/area to
 */
function addRoomArea(scopeId) {
    const scope = workScopes.find(s => s.id === scopeId);
    if (scope) {
        roomAreaCounter++;
        const roomId = `room_${scopeId}_${roomAreaCounter}`;
        scope.roomAreas.push({
            id: roomId,
            roomArea: '',
            isCustomMode: false,
            subParticulars: []
        });
        renderWorkScopes();

        // Add first sub-particular automatically
        setTimeout(() => addSubParticular(scopeId, roomId), 100);
    }
}

/**
 * Remove a room/area from a work scope
 * @param {string} scopeId - The ID of the scope
 * @param {string} roomId - The ID of the room/area to remove
 */
function removeRoomArea(scopeId, roomId) {
    const scope = workScopes.find(s => s.id === scopeId);
    if (scope) {
        scope.roomAreas = scope.roomAreas.filter(room => room.id !== roomId);
        renderWorkScopes();
    }
}

/**
 * Add a sub-particular to a room/area
 * @param {string} scopeId - The ID of the scope
 * @param {string} roomId - The ID of the room/area to add the sub-particular to
 */
function addSubParticular(scopeId, roomId) {
    const scope = workScopes.find(s => s.id === scopeId);
    if (scope) {
        const room = scope.roomAreas.find(r => r.id === roomId);
        if (room) {
            const subId = `sub_${roomId}_${room.subParticulars.length + 1}`;
            room.subParticulars.push({
                id: subId,
                description: '',
                unit: '',
                areaQty: 0,
                rate: 0,
                amount: 0,
                remarks: ''
            });
            renderWorkScopes();
        }
    }
}

/**
 * Remove a sub-particular from a room/area
 * @param {string} scopeId - The ID of the scope
 * @param {string} roomId - The ID of the room/area
 * @param {string} subId - The ID of the sub-particular to remove
 */
function removeSubParticular(scopeId, roomId, subId) {
    const scope = workScopes.find(s => s.id === scopeId);
    if (scope) {
        const room = scope.roomAreas.find(r => r.id === roomId);
        if (room) {
            room.subParticulars = room.subParticulars.filter(sub => sub.id !== subId);
            renderWorkScopes();
        }
    }
}

/**
 * Update a field in a sub-particular
 * @param {string} scopeId - The ID of the scope
 * @param {string} roomId - The ID of the room/area
 * @param {string} subId - The ID of the sub-particular
 * @param {string} field - The field name to update
 * @param {*} value - The new value
 */
function updateSubParticular(scopeId, roomId, subId, field, value) {
    const scope = workScopes.find(s => s.id === scopeId);
    if (scope) {
        const room = scope.roomAreas.find(r => r.id === roomId);
        if (room) {
            const sub = room.subParticulars.find(s => s.id === subId);
            if (sub) {
                sub[field] = value;

                // Auto-calculate amount
                if (field === 'areaQty' || field === 'rate') {
                    sub.amount = (parseFloat(sub.areaQty) || 0) * (parseFloat(sub.rate) || 0);
                    document.getElementById(`amount_${subId}`).value = sub.amount.toFixed(2);
                }
            }
        }
    }
}

/**
 * Handle selection change on the heading dropdown
 * @param {string} scopeId - The ID of the scope
 * @param {string} value - The selected value
 */
async function onHeadingSelectChange(scopeId, value) {
    if (value === 'Custom Work Scope') {
        const scope = workScopes.find(s => s.id === scopeId);
        if (scope) {
            scope.isCustomHeadingMode = true;
            scope.heading = ''; // Reset for custom input
            renderWorkScopes();
        }
    } else {
        updateHeading(scopeId, value);

        // Render immediately to reflect heading change in UI (e.g. Pre-defined options list)
        renderWorkScopes();

        // Fetch rate and unit from database
        try {
            const response = await fetch(`api/get_rate.php?heading=${encodeURIComponent(value)}&service_type=${encodeURIComponent(currentService)}`);
            const data = await response.json();

            if (data.success) {
                const scope = workScopes.find(s => s.id === scopeId);
                // Check if scope and roomAreas exist
                if (scope && scope.roomAreas) {
                    // Update all existing sub-particulars with the fetched rate and unit
                    scope.roomAreas.forEach(room => {
                        if (room.subParticulars) {
                            room.subParticulars.forEach(sub => {
                                // Pass roomId correctly
                                updateSubParticular(scopeId, room.id, sub.id, 'unit', data.unit);
                                updateSubParticular(scopeId, room.id, sub.id, 'rate', data.rate);
                            });
                        }
                    });
                    // Re-render again to show updated values (rate/unit)
                    renderWorkScopes();
                }
            }
        } catch (error) {
            console.error('Error fetching rate:', error);
        }
    }
}

/**
 * Exit custom heading mode and revert to dropdown
 * @param {string} scopeId - The ID of the scope
 */
function exitCustomHeadingMode(scopeId) {
    const scope = workScopes.find(s => s.id === scopeId);
    if (scope) {
        scope.isCustomHeadingMode = false;
        scope.heading = ''; // Reset selection
        renderWorkScopes();
    }
}

/**
 * Update the heading of a work scope
 * @param {string} scopeId - The ID of the scope
 * @param {string} value - The new heading value
 */
function updateHeading(scopeId, value) {
    const scope = workScopes.find(s => s.id === scopeId);
    if (scope) {
        scope.heading = value;
    }
}

/**
 * Update the room/area of a work scope
 * @param {string} scopeId - The ID of the scope
 * @param {string} value - The selected room/area value
 */
/**
 * Update the room/area selection for a specific room
 * @param {string} scopeId - The ID of the scope
 * @param {string} roomId - The ID of the room/area
 * @param {string} value - The new room/area value
 */
function updateRoomArea(scopeId, roomId, value) {
    const scope = workScopes.find(s => s.id === scopeId);
    if (scope) {
        const room = scope.roomAreas.find(r => r.id === roomId);
        if (room) {
            room.roomArea = value;
        }
    }
}


/**
 * Complete current floor and prepare for next floor
 */
function toggleFloorTotal() {
    if (!showFloorTotal) {
        // First click - show the total
        showFloorTotal = true;
        renderWorkScopes();
    } else {
        // Second click - save floor and reset for new floor
        const floorSelect = document.getElementById('floorSelect');
        const selectedFloor = floorSelect ? floorSelect.value : '';

        if (selectedFloor && workScopes.length > 0) {
            // Save completed floor data
            const floorData = {
                floorName: selectedFloor,
                serviceType: currentService,
                workScopes: JSON.parse(JSON.stringify(workScopes)), // Deep copy
                total: calculateFloorTotal()
            };

            completedFloors.push(floorData);

            // Reset for new floor
            workScopes = [];
            workScopeCounter = 0;
            showFloorTotal = false;

            // Reset floor selector
            floorSelect.value = '';

            // Hide work scope container
            document.getElementById('workScopeContainer').classList.remove('active');
            document.getElementById('workScopesList').innerHTML = '';

            // Show notification
            alert(`${selectedFloor} completed! Total: ₹${floorData.total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}\n\nPlease select a new floor to continue.`);
        }
    }
}

/**
 * Calculate total amount for all work scopes
 */
function calculateFloorTotal() {
    let total = 0;
    workScopes.forEach(scope => {
        if (scope.roomAreas) {
            scope.roomAreas.forEach(room => {
                if (room.subParticulars) {
                    room.subParticulars.forEach(sub => {
                        total += parseFloat(sub.amount) || 0;
                    });
                }
            });
        }
    });
    return total;
}

// Work Scope Descriptions State
let workScopeDescriptions = [];

/**
 * Fetch work scope descriptions from database
 */
async function loadWorkScopeDescriptions() {
    try {
        const response = await fetch('api/get_scope_descriptions.php');
        const result = await response.json();
        console.log('Work Scope Descriptions API Response:', result);
        if (result.success) {
            workScopeDescriptions = result.data;
            console.log(`Loaded ${workScopeDescriptions.length} work scope descriptions:`, workScopeDescriptions);
            // Re-render if there are existing scopes to update dropdowns
            if (workScopes.length > 0) {
                renderWorkScopes();
            }
        } else {
            console.error('Failed to load work scope descriptions:', result.message);
        }
    } catch (error) {
        console.error('Failed to load descriptions:', error);
    }
}

/**
 * Helper to get all floors including current unfinished one
 */
function getAllFloorsWithTotal() {
    const allFloors = [...completedFloors];

    // Check if there are active work scopes (current non-completed floor)
    const floorSelect = document.getElementById('floorSelect');
    const selectedFloor = floorSelect ? floorSelect.value : '';
    // Only include if there are items
    if (selectedFloor && workScopes.length > 0) {
        const currentTotal = calculateFloorTotal();
        allFloors.push({
            floorName: selectedFloor,
            serviceType: currentService, // global
            workScopes: JSON.parse(JSON.stringify(workScopes)),
            total: currentTotal
        });
    }

    let grandTotal = 0;
    allFloors.forEach(f => grandTotal += f.total);

    return { allFloors, grandTotal };
}

/**
 * Render the summary table in Step 3
 */
function renderSummaryTable() {
    // Update percentage from input if user changed it
    const miscInput = document.getElementById('miscPercentage');
    if (miscInput) {
        miscPercentage = parseFloat(miscInput.value) || 0;
    }
    const transportInput = document.getElementById('transportPercentage');
    if (transportInput) {
        transportPercentage = parseFloat(transportInput.value) || 0;
    }

    const { allFloors, grandTotal } = getAllFloorsWithTotal();
    const container = document.getElementById('summaryTableContainer');

    if (allFloors.length === 0) {
        container.innerHTML = '<p class="text-center">No items added yet.</p>';
        return;
    }

    const subTotal = grandTotal;
    const miscCharges = subTotal * (miscPercentage / 100);
    const transportCharges = subTotal * (transportPercentage / 100);
    const finalGrandTotal = subTotal + miscCharges + transportCharges;

    // Build floor total rows
    let floorRows = '';
    allFloors.forEach(floor => {
        floorRows += `
            <tr style="background-color: #f8f9fa;">
                <td style="width: 30px; border: 1px solid #ddd; padding: 0.5rem;"></td>
                <td style="font-weight: bold; padding: 0.5rem; border: 1px solid #ddd;">Total for ${floor.floorName}</td>
                <td style="width: 40px; border: 1px solid #ddd;"></td>
                <td style="width: 60px; border: 1px solid #ddd;"></td>
                <td style="width: 60px; border: 1px solid #ddd;"></td>
                <td style="width: 130px; font-weight: bold; padding: 0.5rem; text-align: center; border: 1px solid #ddd; white-space: nowrap;">₹ ${floor.total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                <td style="width: 100px; border: 1px solid #ddd;"></td>
            </tr>
        `;
    });

    const tableHTML = `
        <table class="preview-table" style="width: 100%; margin-top: 1rem;">
            <thead>
                <tr>
                    <th style="width: 30px;" class="text-center">S.No</th>
                    <th>Particulars</th>
                    <th style="width: 40px;" class="text-center">Unit</th>
                    <th style="width: 60px;" class="text-center">Area</th>
                    <th style="width: 60px;" class="text-center">Rate</th>
                    <th style="width: 130px;" class="text-center">Amount</th>
                    <th style="width: 100px;">Remarks</th>
                </tr>
            </thead>
            <tbody>
                ${floorRows}
                <tr style="background-color: #f8f9fa;">
                    <td style="width: 30px;"></td>
                    <td class="text-center" style="font-weight: bold; font-size: 9.5pt;">Sub Total</td>
                    <td style="width: 40px;"></td>
                    <td style="width: 60px;"></td>
                    <td style="width: 60px;"></td>
                    <td class="text-center" style="width: 130px; font-weight: bold; font-size: 9.5pt; white-space: nowrap;">₹ ${subTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td style="width: 100px;"></td>
                </tr>
                <tr style="background-color: #f8f9fa;">
                    <td style="width: 30px;"></td>
                    <td class="text-center" style="font-weight: bold; font-size: 9.5pt;">Add Misc (${miscPercentage}%) & Transportation (${transportPercentage}%)</td>
                    <td style="width: 40px;"></td>
                    <td style="width: 60px;"></td>
                    <td style="width: 60px;"></td>
                    <td class="text-center" style="width: 130px; font-weight: bold; font-size: 9.5pt; white-space: nowrap;">₹ ${(miscCharges + transportCharges).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td style="width: 100px;"></td>
                </tr>
                <tr style="background-color: #f8f9fa;">
                    <td style="width: 30px;"></td>
                    <td class="text-center" style="font-weight: bold; font-size: 10pt;">Grand Total Amount</td>
                    <td style="width: 40px;"></td>
                    <td style="width: 60px;"></td>
                    <td style="width: 60px;"></td>
                    <td class="text-center" style="width: 130px; font-weight: bold; font-size: 10pt; white-space: nowrap;">₹ ${finalGrandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td style="width: 100px;"></td>
                </tr>
                <tr style="background-color: #e5e7eb;">
                    <td style="width: 30px;"></td>
                    <td class="text-center" style="font-weight: bold; font-size: 10pt;">Net Total Amount</td>
                    <td style="width: 40px;"></td>
                    <td style="width: 60px;"></td>
                    <td style="width: 60px;"></td>
                    <td class="text-center" style="width: 130px; font-weight: bold; font-size: 10pt; white-space: nowrap;">₹ ${finalGrandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td style="width: 100px;"></td>
                </tr>
            </tbody>
        </table>
    `;

    container.innerHTML = tableHTML;
}

// Initialize
document.addEventListener('DOMContentLoaded', () => {
    loadHeadings();
    loadWorkScopeDescriptions();
    loadRoomAreaOptions();
    checkURLParameters();
});

function getWorkScopeOptions(heading) {
    if (!heading) return [];
    // Filter by heading only, ignore service type to ensure options appear
    const filtered = workScopeDescriptions.filter(desc => desc.heading === heading);
    console.log(`Getting options for heading "${heading}":`, filtered);
    return filtered;
}

/**
 * Render HTML content for custom dropdown option (Segregated Points)
 */
function renderCustomOptionContent(option) {
    try {
        const descriptions = JSON.parse(option.descriptions);
        let itemsHtml = '';

        descriptions.forEach((desc, index) => {
            // Strip tags and whitespace
            let clean = desc.replace(/<[^>]*>?/gm, ' ').replace(/\s+/g, ' ').trim();
            if (!clean) return;

            // Remove any existing numbering (e.g., "1.", "2)", etc.)
            clean = clean.replace(/^\d+[.)]\s*/, '');

            // Don't add numbering in the dropdown - just show the clean text
            itemsHtml += `<span class="option-point">${clean}</span>`;
        });

        const price = parseFloat(option.price_per_sqft).toFixed(2);
        const unit = option.unit || 'Sq.Ft';

        return `
            <span class="option-price-tag">₹${price}/${unit}</span>
            ${itemsHtml}
        `;
    } catch (e) {
        const unit = option.unit || 'Sq.Ft';
        return `Option - ₹${parseFloat(option.price_per_sqft).toFixed(2)}/${unit}`;
    }
}

/**
 * Toggle custom select dropdown visibility
 */
function toggleCustomSelect(scopeId, subId, event) {
    if (event) event.stopPropagation();

    const wrapper = document.getElementById(`customSelect_${scopeId}_${subId}`);
    if (!wrapper) return;

    const select = wrapper.querySelector('.custom-select');

    // Close others
    document.querySelectorAll('.custom-select.open').forEach(el => {
        if (el !== select) el.classList.remove('open');
    });

    select.classList.toggle('open');
}

// Close dropdowns when clicking outside
window.addEventListener('click', function (e) {
    if (!e.target.closest('.custom-select-trigger')) {
        document.querySelectorAll('.custom-select.open').forEach(el => {
            el.classList.remove('open');
        });
    }
});

/**
 * Handle selection of a work scope description option
 */
function onScopeOptionSelect(scopeId, roomId, subId, optionId) {
    if (!optionId) return;

    const selectedOption = workScopeDescriptions.find(desc => desc.id == optionId);
    if (!selectedOption) return;

    const scope = workScopes.find(s => s.id === scopeId);
    if (!scope) return;

    const room = scope.roomAreas.find(r => r.id === roomId);
    if (!room) return;

    const sub = room.subParticulars.find(s => s.id === subId);
    if (!sub) return;

    // Parse descriptions JSON
    const descriptions = JSON.parse(selectedOption.descriptions);

    // Format descriptions as an ordered list for better readability
    // Each description item should be a list item
    let combinedDescription = '<ol>';
    descriptions.forEach((desc) => {
        // Clean up the description text (remove any existing HTML tags and numbering)
        let cleanDesc = desc.replace(/<[^>]*>/gm, '').trim();
        // Remove leading numbers/bullets if present
        cleanDesc = cleanDesc.replace(/^[\d]+[.)]\s*/, '');
        if (cleanDesc) {
            combinedDescription += `<li>${cleanDesc}</li>`;
        }
    });
    combinedDescription += '</ol>';

    // Update DOM directly to avoid re-rendering and losing other inputs
    // Update Sub Object
    sub.description = combinedDescription;
    sub.rate = parseFloat(selectedOption.price_per_sqft);
    sub.unit = selectedOption.unit || 'Sq.Ft';
    sub.amount = (parseFloat(sub.areaQty) || 0) * sub.rate;

    // Update DOM Elements
    // Description (Quill)
    const quill = Quill.find(document.getElementById(`editor_${sub.id}`));
    if (quill) {
        // We need to set HTML. clipboard.dangerouslyPasteHTML is typical way, or root.innerHTML
        quill.clipboard.dangerouslyPasteHTML(combinedDescription);
    } else {
        document.getElementById(`editor_${sub.id}`).innerHTML = combinedDescription;
    }

    // Rate
    // We need to find the rate input. It didn't have an ID before. 
    // I will add IDs in renderWorkScopes next. 
    // For now, I'll assume IDs `rate_${sub.id}` and `unit_${sub.id}`.
    const rateInput = document.getElementById(`rate_${sub.id}`);
    if (rateInput) rateInput.value = sub.rate;

    const unitSelect = document.getElementById(`unit_${sub.id}`);
    if (unitSelect) unitSelect.value = sub.unit;

    const amountInput = document.getElementById(`amount_${sub.id}`);
    if (amountInput) amountInput.value = sub.amount.toFixed(2);

    // Close dropdown
    const wrapper = document.getElementById(`customSelect_${scopeId}_${subId}`);
    if (wrapper) {
        wrapper.querySelector('.custom-select').classList.remove('open');
    }
}

/**
 * Fetch custom room area options from database
 */
async function loadRoomAreaOptions() {
    try {
        const response = await fetch('api/get_room_area_options.php');
        const result = await response.json();
        if (result.success) {
            customRoomOptions = result.options;
            renderWorkScopes();
        }
    } catch (error) {
        console.error('Failed to load room options:', error);
    }
}

/**
 * Handle Room Area dropdown change
 */
function onRoomAreaSelectChange(scopeId, roomId, value) {
    if (value === '__CUSTOM__') {
        const scope = workScopes.find(s => s.id === scopeId);
        if (scope) {
            const room = scope.roomAreas.find(r => r.id === roomId);
            if (room) {
                room.isCustomMode = true;
                room.roomArea = ''; // Clear for input
                renderWorkScopes();
            }
        }
    } else {
        updateRoomArea(scopeId, roomId, value);
    }
}

/**
 * Exit custom room mode
 */
function exitRoomCustomMode(scopeId, roomId) {
    const scope = workScopes.find(s => s.id === scopeId);
    if (scope) {
        const room = scope.roomAreas.find(r => r.id === roomId);
        if (room) {
            room.isCustomMode = false;
            room.roomArea = ''; // Reset
            renderWorkScopes();
        }
    }
}

/**
 * Save custom room option to database and select it
 */
async function saveCustomRoomOption(scopeId, roomId) {
    const input = document.getElementById(`roomAreaInput_${roomId}`);
    const name = input ? input.value.trim() : '';

    if (!name) {
        alert('Please enter a room name');
        return;
    }

    try {
        const response = await fetch('api/save_room_area_option.php', {
            method: 'POST',
            headers: { 'Content-Type': 'application/json' },
            body: JSON.stringify({ name: name, category: 'Custom' })
        });
        const result = await response.json();

        if (result.success) {
            // Reload options and set this value
            await loadRoomAreaOptions();

            // Update the room value and exit custom mode
            const scope = workScopes.find(s => s.id === scopeId);
            if (scope) {
                const room = scope.roomAreas.find(r => r.id === roomId);
                if (room) {
                    room.roomArea = name; // Retrieve from input or passed name
                    room.isCustomMode = false;
                    renderWorkScopes();
                }
            }
        } else {
            if (result.message === 'Option already exists') {
                // Even if it exists, we select it
                const scope = workScopes.find(s => s.id === scopeId);
                if (scope) {
                    const room = scope.roomAreas.find(r => r.id === roomId);
                    if (room) {
                        room.roomArea = name;
                        room.isCustomMode = false;
                        renderWorkScopes();
                    }
                }
            } else {
                alert('Failed to save option: ' + (result.message || 'Unknown error'));
            }
        }
    } catch (error) {
        console.error('Error saving room option:', error);
        alert('Error saving room option');
    }
}

/**
 * Render all work scopes to the DOM
 */
function renderWorkScopes() {
    const container = document.getElementById('workScopesList');
    container.innerHTML = '';

    workScopes.forEach((scope, index) => {
        const scopeCard = document.createElement('div');
        scopeCard.className = 'work-scope-card';
        scopeCard.innerHTML = `
            <div class="work-scope-header">
                <h3 class="work-scope-title">Work Scope #${index + 1}</h3>
                <button type="button" class="btn-remove" onclick="removeWorkScope('${scope.id}')">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M19 7l-.867 12.142A2 2 0 0116.138 21H7.862a2 2 0 01-1.995-1.858L5 7m5 4v6m4-6v6m1-10V4a1 1 0 00-1-1h-4a1 1 0 00-1 1v3M4 7h16" />
                    </svg>
                    Remove
                </button>
            </div>

            <div class="form-group full-width">
                <label>Heading <span class="required">*</span></label>
                ${scope.isCustomHeadingMode
                ? `<div style="display: flex; gap: 10px;">
                        <input type="text" 
                               value="${scope.heading}" 
                               placeholder="Enter Custom Heading"
                               onchange="updateHeading('${scope.id}', this.value)"
                               style="flex: 1;"
                        >
                        <button type="button" class="btn btn-secondary" onclick="exitCustomHeadingMode('${scope.id}')" style="width: auto; padding: 0 1.5rem;">
                            Back
                        </button>
                       </div>`
                : `<select onchange="onHeadingSelectChange('${scope.id}', this.value)">
                        <option value="" ${!scope.heading ? 'selected' : ''}>Select Heading</option>
                        ${headings.map(h => `<option value="${h}" ${scope.heading === h ? 'selected' : ''}>${h}</option>`).join('')}
                       </select>`
            }
            </div>

            <div id="roomAreas_${scope.id}">
                ${scope.roomAreas.map((room, roomIndex) => `
                    <div class="room-area-section" style="margin-top: 20px; border-top: 1px solid #eee; padding-top: 20px;">
                        <div class="form-group full-width" style="display: flex; align-items: flex-start; gap: 10px;">
                            <div style="margin-top: 32px;">
                                <span class="sub-particular-label" style="font-size: 0.95rem;">${index + 1}.${roomIndex + 1}</span>
                            </div>
                            <div style="flex: 1;">
                                <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 5px;">
                                    <label>Select Room/Area <span class="required">*</span></label>
                                    ${scope.roomAreas.length > 1 ? `
                                    <button type="button" class="btn-remove-sub" onclick="removeRoomArea('${scope.id}', '${room.id}')" title="Remove Room/Area" style="margin-left: 10px;">
                                        <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="width: 16px; height: 16px;">
                                            <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                                        </svg>
                                    </button>` : ''}
                                </div>
                                ${room.isCustomMode ? `
                                    <div style="display: flex; gap: 10px;">
                                        <input type="text" id="roomAreaInput_${room.id}" value="${room.roomArea}" placeholder="Enter Room Name" style="flex: 1;">
                                        <button type="button" class="btn btn-save" onclick="saveCustomRoomOption('${scope.id}', '${room.id}')" style="width: auto; padding: 0 1rem; font-size: 0.9rem;">
                                            Save
                                        </button>
                                        <button type="button" class="btn btn-secondary" onclick="exitRoomCustomMode('${scope.id}', '${room.id}')" style="width: auto; padding: 0 1rem; font-size: 0.9rem;">
                                            Back
                                        </button>
                                    </div>
                                ` : `
                                    <select id="roomArea_${room.id}" onchange="onRoomAreaSelectChange('${scope.id}', '${room.id}', this.value)">
                                        <option value="" ${!room.roomArea ? 'selected' : ''}>Select Room/Area</option>
                                        <option value="All Over Area" ${room.roomArea === 'All Over Area' ? 'selected' : ''}>🏠 All Over Area</option>
                                        <optgroup label="Living Spaces">
                                            <option value="Living Room" ${room.roomArea === 'Living Room' ? 'selected' : ''}>🛋️ Living Room</option>
                                            <option value="Drawing Room" ${room.roomArea === 'Drawing Room' ? 'selected' : ''}>🪑 Drawing Room</option>
                                            <option value="Family Room" ${room.roomArea === 'Family Room' ? 'selected' : ''}>👨‍👩‍👧‍👦 Family Room</option>
                                            <option value="Dining Room" ${room.roomArea === 'Dining Room' ? 'selected' : ''}>🍽️ Dining Room</option>
                                        </optgroup>
                                        <optgroup label="Bedrooms">
                                            <option value="Master Bedroom" ${room.roomArea === 'Master Bedroom' ? 'selected' : ''}>🛏️ Master Bedroom</option>
                                            <option value="Bedroom 1" ${room.roomArea === 'Bedroom 1' ? 'selected' : ''}>🛏️ Bedroom 1</option>
                                            <option value="Bedroom 2" ${room.roomArea === 'Bedroom 2' ? 'selected' : ''}>🛏️ Bedroom 2</option>
                                            <option value="Bedroom 3" ${room.roomArea === 'Bedroom 3' ? 'selected' : ''}>🛏️ Bedroom 3</option>
                                            <option value="Guest Room" ${room.roomArea === 'Guest Room' ? 'selected' : ''}>🚪 Guest Room</option>
                                            <option value="Kids Room" ${room.roomArea === 'Kids Room' ? 'selected' : ''}>🧸 Kids Room</option>
                                        </optgroup>
                                        <optgroup label="Kitchen & Utility">
                                            <option value="Kitchen" ${room.roomArea === 'Kitchen' ? 'selected' : ''}>🍳 Kitchen</option>
                                            <option value="Modular Kitchen" ${room.roomArea === 'Modular Kitchen' ? 'selected' : ''}>🔪 Modular Kitchen</option>
                                            <option value="Pantry" ${room.roomArea === 'Pantry' ? 'selected' : ''}>🥫 Pantry</option>
                                            <option value="Utility Room" ${room.roomArea === 'Utility Room' ? 'selected' : ''}>🧹 Utility Room</option>
                                            <option value="Store Room" ${room.roomArea === 'Store Room' ? 'selected' : ''}>📦 Store Room</option>
                                        </optgroup>
                                        <optgroup label="Bathrooms">
                                            <option value="Master Bathroom" ${room.roomArea === 'Master Bathroom' ? 'selected' : ''}>🚿 Master Bathroom</option>
                                            <option value="Bathroom 1" ${room.roomArea === 'Bathroom 1' ? 'selected' : ''}>🚿 Bathroom 1</option>
                                            <option value="Bathroom 2" ${room.roomArea === 'Bathroom 2' ? 'selected' : ''}>🚿 Bathroom 2</option>
                                            <option value="Powder Room" ${room.roomArea === 'Powder Room' ? 'selected' : ''}>🚽 Powder Room</option>
                                            <option value="Common Toilet" ${room.roomArea === 'Common Toilet' ? 'selected' : ''}>🚻 Common Toilet</option>
                                        </optgroup>
                                        <optgroup label="Tiling Areas">
                                            <option value="Toilet Floor Tile" ${room.roomArea === 'Toilet Floor Tile' ? 'selected' : ''}>🚽 Toilet Floor Tile</option>
                                            <option value="Toilet Wall Tile" ${room.roomArea === 'Toilet Wall Tile' ? 'selected' : ''}>🚿 Toilet Wall Tile</option>
                                            <option value="Floor Tile" ${room.roomArea === 'Floor Tile' ? 'selected' : ''}>🧱 Floor Tile</option>
                                            <option value="Kitchen Wall Tile" ${room.roomArea === 'Kitchen Wall Tile' ? 'selected' : ''}>🍳 Kitchen Wall Tile</option>
                                        </optgroup>
                                        <optgroup label="Other Areas">
                                            <option value="Balcony" ${room.roomArea === 'Balcony' ? 'selected' : ''}>🌿 Balcony</option>
                                            <option value="Terrace" ${room.roomArea === 'Terrace' ? 'selected' : ''}>☀️ Terrace</option>
                                            <option value="Pooja Room" ${room.roomArea === 'Pooja Room' ? 'selected' : ''}>🙏 Pooja Room</option>
                                            <option value="Study Room" ${room.roomArea === 'Study Room' ? 'selected' : ''}>📚 Study Room</option>
                                            <option value="Home Office" ${room.roomArea === 'Home Office' ? 'selected' : ''}>💼 Home Office</option>
                                            <option value="Home Theater" ${room.roomArea === 'Home Theater' ? 'selected' : ''}>🎬 Home Theater</option>
                                            <option value="Gym" ${room.roomArea === 'Gym' ? 'selected' : ''}>💪 Gym</option>
                                            <option value="Corridor" ${room.roomArea === 'Corridor' ? 'selected' : ''}>🚶 Corridor</option>
                                            <option value="Entrance/Foyer" ${room.roomArea === 'Entrance/Foyer' ? 'selected' : ''}>🚪 Entrance/Foyer</option>
                                            <option value="Staircase" ${room.roomArea === 'Staircase' ? 'selected' : ''}>🪜 Staircase</option>
                                        </optgroup>
                                        ${customRoomOptions.length > 0 ? `
                                        <optgroup label="Custom Options">
                                            ${customRoomOptions.map(opt => `<option value="${opt.name}" ${room.roomArea === opt.name ? 'selected' : ''}>${opt.name}</option>`).join('')}
                                        </optgroup>
                                        ` : ''}
                                        <option value="__CUSTOM__" style="font-weight: bold; color: #4F46E5;">+ Add Custom Option</option>
                                    </select>
                                `}
                            </div>
                        </div>

                        <div class="sub-particulars-section">
                            <span class="sub-particulars-label">Sub Particulars</span>
                            <div id="subParticulars_${room.id}">
                                ${room.subParticulars.map((sub, subIndex) => `
                                    <div class="sub-particular-item">
                                        <div class="sub-particular-header">
                                            <span class="sub-particular-label">${index + 1}.${roomIndex + 1}.${subIndex + 1}</span>
                                            <button type="button" class="btn-remove-sub" onclick="removeSubParticular('${scope.id}', '${room.id}', '${sub.id}')">
                                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M6 18L18 6M6 6l12 12" />
                                                </svg>
                                            </button>
                                        </div>
                                        <div class="sub-particular-grid">
                                            <div class="form-group full-width">
                                                <label>Select Pre-defined Option (Optional)</label>
                                                <div class="custom-select-wrapper" id="customSelect_${scope.id}_${sub.id}">
                                                    <div class="custom-select">
                                                        <div class="custom-select-trigger" onclick="toggleCustomSelect('${scope.id}', '${sub.id}', event)">
                                                            <span>-- Select an option or enter manually --</span>
                                                            <div class="arrow"></div>
                                                        </div>
                                                        <div class="custom-options">
                                                            ${(() => {
                    const options = getWorkScopeOptions(scope.heading);
                    if (options.length === 0) {
                        return `<div class="custom-option" style="color: #9ca3af; font-style: italic; cursor: default;">No pre-defined options available for "${scope.heading || 'Custom Scope'}". Please enter manually.</div>`;
                    }
                    return options.map((option) => `
                                                                    <div class="custom-option" onclick="onScopeOptionSelect('${scope.id}', '${room.id}', '${sub.id}', '${option.id}')">
                                                                        ${renderCustomOptionContent(option)}
                                                                    </div>
                                                                `).join('');
                })()}
                                                        </div>
                                                    </div>
                                                </div>
                                            </div>
                                            <div class="form-group full-width">
                                                <label>Description <span class="required">*</span></label>
                                                <div id="editor_${sub.id}" style="height: 150px; background: white;">${sub.description}</div>
                                            </div>
                                            <div class="form-group">
                                                <label>Unit <span class="required">*</span></label>
                                                <select id="unit_${sub.id}" onchange="updateSubParticular('${scope.id}', '${room.id}', '${sub.id}', 'unit', this.value)">
                                                    <option value="" ${!sub.unit ? 'selected' : ''}>Select Unit</option>
                                                    ${units.map(u => `<option value="${u}" ${sub.unit === u ? 'selected' : ''}>${u}</option>`).join('')}
                                                </select>
                                            </div>
                                            <div class="form-group">
                                                <label>Area/Qty <span class="required">*</span></label>
                                                <input id="area_${sub.id}" type="number" step="0.01" placeholder="0.00" value="${sub.areaQty || ''}" 
                                                    onchange="updateSubParticular('${scope.id}', '${room.id}', '${sub.id}', 'areaQty', this.value)">
                                            </div>
                                            <div class="form-group">
                                                <label>Rate <span class="required">*</span></label>
                                                <input id="rate_${sub.id}" type="number" step="0.01" placeholder="0.00" value="${sub.rate || ''}" 
                                                    onchange="updateSubParticular('${scope.id}', '${room.id}', '${sub.id}', 'rate', this.value)">
                                            </div>
                                            <div class="form-group">
                                                <label>Amount</label>
                                                <input type="number" step="0.01" placeholder="0.00" id="amount_${sub.id}" value="${sub.amount.toFixed(2)}" readonly>
                                            </div>
                                            <div class="form-group full-width">
                                                <label>Remarks</label>
                                                <textarea placeholder="Any additional remarks" rows="2"
                                                    onchange="updateSubParticular('${scope.id}', '${room.id}', '${sub.id}', 'remarks', this.value)">${sub.remarks}</textarea>
                                            </div>
                                        </div>
                                    </div>
                                `).join('')}
                            </div>
                            <button type="button" class="btn-add" onclick="addSubParticular('${scope.id}', '${room.id}')">
                                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                                </svg>
                                Add Sub Particulars
                            </button>
                        </div>
                    </div>
                `).join('')}
            </div>
            
            <div style="margin-top: 20px; text-align: right;">
                <button type="button" class="btn-add" style="background-color: #6c757d;" onclick="addRoomArea('${scope.id}')">
                    <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor" style="width: 20px; height: 20px;">
                        <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
                    </svg>
                    Add Another Room/Area
                </button>
            </div>
        `;
        container.appendChild(scopeCard);
    });

    // Add "Add Work Scope" button at the end
    if (workScopes.length > 0) {
        const addButton = document.createElement('button');
        addButton.type = 'button';
        addButton.className = 'btn-add';
        addButton.style.marginTop = '1rem';
        addButton.innerHTML = `
            <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M12 4v16m8-8H4" />
            </svg>
            Add Work Scope
        `;
        addButton.onclick = addWorkScope;
        container.appendChild(addButton);

        // Add Floor Total Button
        const floorSelect = document.getElementById('floorSelect');
        const selectedFloor = floorSelect ? floorSelect.value : '';

        if (selectedFloor) {
            const floorTotalButton = document.createElement('button');
            floorTotalButton.type = 'button';
            floorTotalButton.className = 'btn-floor-total';
            floorTotalButton.style.marginTop = '1rem';

            // Change button text and style based on state
            const buttonText = showFloorTotal
                ? `✓ Complete ${selectedFloor} & Add New Floor`
                : `${selectedFloor} Total`;

            if (showFloorTotal) {
                floorTotalButton.style.backgroundColor = '#059669';
                floorTotalButton.style.color = 'white';
                floorTotalButton.style.borderColor = '#059669';
            }

            floorTotalButton.innerHTML = `
                <svg xmlns="http://www.w3.org/2000/svg" fill="none" viewBox="0 0 24 24" stroke="currentColor">
                    <path stroke-linecap="round" stroke-linejoin="round" stroke-width="2" d="M9 7h6m0 10v-3m-3 3h.01M9 17h.01M9 14h.01M12 14h.01M15 11h.01M12 11h.01M9 11h.01M7 21h10a2 2 0 002-2V5a2 2 0 00-2-2H7a2 2 0 00-2 2v14a2 2 0 002 2z" />
                </svg>
                ${buttonText}
            `;
            floorTotalButton.onclick = toggleFloorTotal;
            container.appendChild(floorTotalButton);

            // Add Floor Total Table (if shown)
            if (showFloorTotal) {
                const totalAmount = calculateFloorTotal();
                const totalTable = document.createElement('div');
                totalTable.className = 'floor-total-table';
                totalTable.style.marginTop = '1rem';
                totalTable.innerHTML = `
                    <table style="width: 100%; border-collapse: collapse; border: 1px solid #ddd;">
                        <tbody>
                            <tr style="background-color: #f8f9fa;">
                                <td style="padding: 12px; border: 1px solid #ddd; font-weight: bold; text-align: center;">
                                    Total for ${selectedFloor}
                                </td>
                                <td style="padding: 12px; border: 1px solid #ddd; text-align: center; width: 200px;"></td>
                                <td style="padding: 12px; border: 1px solid #ddd; text-align: center; width: 100px;"></td>
                                <td style="padding: 12px; border: 1px solid #ddd; text-align: center; width: 100px;"></td>
                                <td style="padding: 12px; border: 1px solid #ddd; text-align: center; font-weight: bold; width: 150px;">
                                    ${totalAmount.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}
                                </td>
                                <td style="padding: 12px; border: 1px solid #ddd; text-align: center; width: 100px;"></td>
                            </tr>
                        </tbody>
                    </table>
                `;
                container.appendChild(totalTable);
            }
        }
    }

    initializeQuillEditors();
}

/**
 * Initialize Quill editors for all sub-particulars
 */
/**
 * Initialize Quill editors for all sub-particulars
 */
function initializeQuillEditors() {
    workScopes.forEach(scope => {
        scope.roomAreas.forEach(room => {
            room.subParticulars.forEach(sub => {
                const editorId = `editor_${sub.id}`;
                const element = document.getElementById(editorId);
                if (element && !element.classList.contains('ql-container')) {
                    const quill = new Quill(`#${editorId}`, {
                        theme: 'snow',
                        modules: {
                            toolbar: [
                                ['bold', 'italic', 'underline'],
                                [{ 'list': 'ordered' }, { 'list': 'bullet' }],
                                [{ 'color': [] }, { 'background': [] }],
                                ['clean']
                            ]
                        }
                    });

                    // Set initial content if exists (Quill initializes with innerHTML, but let's be safe)
                    // update: internal HTML is already set in template literal above.

                    // Save content on change
                    quill.on('text-change', function () {
                        updateSubParticular(scope.id, room.id, sub.id, 'description', quill.root.innerHTML);
                    });
                }
            });
        });
    });
}

/**
 * Generate the preview of the quotation with dynamic pagination
 */
function generatePreview() {
    const container = document.getElementById('previewContainer');
    container.innerHTML = ''; // Clear previous preview

    // Get form data
    const formData = {
        refNo: document.getElementById('reference').value,
        date: document.getElementById('date').value,
        clientName: document.getElementById('client_name').value,
        fatherName: document.getElementById('father_name').value,
        mobile: document.getElementById('mobile').value,
        email: document.getElementById('email').value,
        permanentAddress: document.getElementById('permanent_address').value,
        siteAddress: document.getElementById('site_address').value,
        selectedFloor: document.getElementById('floorSelect').value || '',
        subject: document.getElementById('subject').value,
        project: document.getElementById('project').value,
        formattedDate: new Date(document.getElementById('date').value).toLocaleDateString('en-GB', {
            day: 'numeric',
            month: 'long',
            year: 'numeric'
        })
    };

    // Prepare all floors to process (completed + current)
    const allFloorsToProcess = [];

    // Add completed floors
    completedFloors.forEach(floorData => {
        allFloorsToProcess.push({
            floorName: floorData.floorName,
            serviceType: floorData.serviceType,
            workScopes: floorData.workScopes,
            total: floorData.total,
            isCompleted: true
        });
    });

    // Add current floor if it has work scopes
    if (workScopes.length > 0 && formData.selectedFloor) {
        allFloorsToProcess.push({
            floorName: formData.selectedFloor,
            serviceType: currentService,
            workScopes: workScopes,
            total: calculateFloorTotal(),
            isCompleted: false
        });
    }

    // Calculate grand total from all floors
    let grandTotal = 0;
    allFloorsToProcess.forEach(floor => {
        grandTotal += floor.total;
    });

    // --- Pagination Logic ---
    let pageNumber = 1;
    let currentPage = createNewPage(pageNumber);
    container.appendChild(currentPage);

    let contentBody = currentPage.querySelector('.page-body');

    // 1. Add Header (Reference Number and Date - logo is now in createNewPage)
    const headerHTML = `
        <div class="client-info-export-fix">
            <div class="info-label">Ref. No.:</div>
            <div class="info-value">${formData.refNo}</div>
            <div class="info-label">Date:</div>
            <div class="info-value">${formData.formattedDate}</div>
        </div>
    `;
    appendContent(contentBody, headerHTML);

    // 2. Add Client Info
    const clientInfoHTML = `
        <div class="client-info-export-fix" style="margin-top: 1.5rem;">
            <div class="info-label">Client:</div>
            <div class="info-value">${formData.clientName}</div>
            <div class="info-label">Father's Name:</div>
            <div class="info-value">${formData.fatherName || 'N/A'}</div>
            <div class="info-label">Permanent Address:</div>
            <div class="info-value">${formData.permanentAddress || 'N/A'}</div>
            <div class="info-label">Site Address:</div>
            <div class="info-value">${formData.siteAddress}</div>
            <div class="info-label">Mobile No.:</div>
            <div class="info-value">${formData.mobile}</div>
            <div class="info-label">Email id:</div>
            <div class="info-value">${formData.email}</div>
        </div>
        <div class="client-info-export-fix" style="margin-top: 1.5rem;">
            <div class="info-label">Subject:</div>
            <div class="info-value">${formData.subject}</div>
            <div class="info-label">Project:</div>
            <div class="info-value">${formData.project}</div>
        </div>
        <div class="preview-section-title" style="margin-top: 2rem;">Scope of work:</div>
    `;
    // We assume header + client info always fits on the first page
    appendContent(contentBody, clientInfoHTML);

    // 3. Work Scopes Table - Process ALL floors
    if (allFloorsToProcess.length > 0) {
        // Create initial table structure
        let currentTable = createTableElement();
        contentBody.appendChild(currentTable);
        let tbody = currentTable.querySelector('tbody');

        // Process each floor
        allFloorsToProcess.forEach((floorData, floorIndex) => {
            // Add Service Type Row (only for first floor or if service type changes)
            if (floorIndex === 0 || allFloorsToProcess[floorIndex - 1].serviceType !== floorData.serviceType) {
                const serviceRow = document.createElement('tr');
                serviceRow.innerHTML = `<td colspan="7" class="text-center" style="font-weight: bold;">${floorData.serviceType} Work</td>`;
                tbody.appendChild(serviceRow);
            }

            // Add Floor Name Row
            const floorRow = document.createElement('tr');
            floorRow.innerHTML = `<td colspan="7" class="text-center" style="font-weight: bold;">${floorData.floorName}</td>`;
            tbody.appendChild(floorRow);

            floorData.workScopes.forEach((scope, scopeIndex) => {
                if (scope.heading) {
                    // --- Add Scope Heading Row ---
                    const headingRow = document.createElement('tr');
                    headingRow.className = 'main-scope-row';
                    headingRow.innerHTML = `
                    <td class="text-center"><strong>${scopeIndex + 1}</strong></td>
                    <td><strong>${scope.heading}</strong></td>
                    <td></td><td></td><td></td><td></td><td></td>
                `;
                    tbody.appendChild(headingRow);

                    // Check overflow after adding heading
                    if (checkOverflow(currentPage)) {
                        // Move heading to next page
                        tbody.removeChild(headingRow); // Remove from current

                        // New Page
                        pageNumber++;
                        currentPage = createNewPage(pageNumber);
                        container.appendChild(currentPage);
                        contentBody = currentPage.querySelector('.page-body');

                        // New Table on new page
                        currentTable = createTableElement();
                        contentBody.appendChild(currentTable);
                        tbody = currentTable.querySelector('tbody');

                        // Re-add heading
                        tbody.appendChild(headingRow);
                    }
                }

                // Iterate through Room Areas
                scope.roomAreas.forEach((room, roomIndex) => {
                    // --- Add Room/Area Row ---
                    if (room.roomArea) {
                        const roomAreaRow = document.createElement('tr');
                        roomAreaRow.className = 'sub-scope-row';
                        roomAreaRow.style.backgroundColor = '#f9fafb';
                        roomAreaRow.innerHTML = `
                            <td class="text-center"><strong>${scopeIndex + 1}.${roomIndex + 1}</strong></td>
                            <td><strong>${room.roomArea}</strong></td>
                            <td></td><td></td><td></td><td></td><td></td>
                        `;
                        tbody.appendChild(roomAreaRow);

                        // Check overflow after adding room/area
                        if (checkOverflow(currentPage)) {
                            // Move room/area to next page
                            tbody.removeChild(roomAreaRow);

                            // New Page
                            pageNumber++;
                            currentPage = createNewPage(pageNumber);
                            container.appendChild(currentPage);
                            contentBody = currentPage.querySelector('.page-body');

                            // New Table on new page
                            currentTable = createTableElement();
                            contentBody.appendChild(currentTable);
                            tbody = currentTable.querySelector('tbody');

                            // Re-add room/area row
                            tbody.appendChild(roomAreaRow);
                        }
                    }

                    // --- Add Sub Particulars ---
                    room.subParticulars.forEach((sub, subIndex) => {
                        if (sub.description) {
                            // Check if remarks exist.
                            const hasRemarks = sub.remarks && sub.remarks.trim() !== '';

                            if (hasRemarks) {
                                // --- RENDER AS SINGLE BLOCK ---
                                const subRow = document.createElement('tr');
                                subRow.className = 'sub-scope-row';
                                subRow.innerHTML = `
                                <td class="text-center">${scopeIndex + 1}.${roomIndex + 1}.${subIndex + 1}</td>
                                <td>${sub.description}</td>
                                <td class="text-center">${sub.unit || ''}</td>
                                <td class="text-center">${sub.areaQty ? parseFloat(sub.areaQty).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                                <td class="text-center">${sub.rate ? parseFloat(sub.rate).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                                <td class="text-center">${sub.amount ? parseFloat(sub.amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                                <td>${sub.remarks.replace(/\n/g, '<br>')}</td>
                            `;

                                tbody.appendChild(subRow);

                                // Check overflow
                                if (checkOverflow(currentPage)) {
                                    tbody.removeChild(subRow);

                                    // New Page
                                    pageNumber++;
                                    currentPage = createNewPage(pageNumber);
                                    container.appendChild(currentPage);
                                    contentBody = currentPage.querySelector('.page-body');

                                    currentTable = createTableElement();
                                    contentBody.appendChild(currentTable);
                                    tbody = currentTable.querySelector('tbody');

                                    // Re-add row
                                    tbody.appendChild(subRow);
                                }

                            } else {
                                // --- RENDER AS SPLIT ROWS (Existing Logic) ---

                                // Parse HTML description to find "lines"
                                const tempDiv = document.createElement('div');
                                tempDiv.innerHTML = sub.description;

                                let lines = [];

                                // Extract children
                                if (tempDiv.children.length > 0) {
                                    Array.from(tempDiv.children).forEach(child => {
                                        if (child.tagName === 'OL') {
                                            // Ordered list - use alphabetical numbering (a, b, c...)
                                            Array.from(child.children).forEach((li, index) => {
                                                const letter = String.fromCharCode(97 + index); // 97 is 'a' in ASCII
                                                lines.push(`<div style="margin-left: -5px;">${letter}. ${li.innerHTML}</div>`);
                                            });
                                        } else if (child.tagName === 'UL') {
                                            // Unordered list - use bullets
                                            Array.from(child.children).forEach(li => {
                                                lines.push(`<div style="padding-left: 10px;">• ${li.innerHTML}</div>`);
                                            });
                                        } else {
                                            lines.push(child.outerHTML);
                                        }
                                    });
                                } else {
                                    lines = sub.description.split('<br>').filter(l => l.trim());
                                    if (lines.length === 0 && sub.description.trim()) lines.push(sub.description);
                                }

                                // Filter empty lines
                                lines = lines.filter(l => l !== '<p><br></p>' && l.trim() !== '');
                                if (lines.length === 0) return;

                                lines.forEach((line, lineIndex) => {
                                    const isFirst = lineIndex === 0;
                                    const isLast = lineIndex === lines.length - 1;
                                    const isOnly = lines.length === 1;

                                    const subRow = document.createElement('tr');
                                    subRow.className = 'sub-scope-row';

                                    // Add classes for border control if multiple lines
                                    if (!isOnly) {
                                        if (isFirst) subRow.classList.add('row-start');
                                        else if (isLast) subRow.classList.add('row-end');
                                        else subRow.classList.add('row-middle');
                                    }

                                    if (isFirst) {
                                        // First line contains all the data columns
                                        subRow.innerHTML = `
                                        <td class="text-center">${scopeIndex + 1}.${roomIndex + 1}.${subIndex + 1}</td>
                                        <td>${line}</td>
                                        <td class="text-center">${sub.unit || ''}</td>
                                        <td class="text-center">${sub.areaQty ? parseFloat(sub.areaQty).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                                        <td class="text-center">${sub.rate ? parseFloat(sub.rate).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                                        <td class="text-center">${sub.amount ? parseFloat(sub.amount).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) : ''}</td>
                                        <td></td>
                                    `;
                                    } else {
                                        // Subsequent lines only contain the description text
                                        subRow.innerHTML = `
                                        <td class="text-center"></td>
                                        <td>${line}</td>
                                        <td class="text-center"></td>
                                        <td class="text-center"></td>
                                        <td class="text-center"></td>
                                        <td class="text-center"></td>
                                        <td></td>
                                    `;
                                    }

                                    tbody.appendChild(subRow);

                                    // Check overflow
                                    if (checkOverflow(currentPage)) {
                                        tbody.removeChild(subRow);

                                        // New Page
                                        pageNumber++;
                                        currentPage = createNewPage(pageNumber);
                                        container.appendChild(currentPage);
                                        contentBody = currentPage.querySelector('.page-body');

                                        currentTable = createTableElement();
                                        contentBody.appendChild(currentTable);
                                        tbody = currentTable.querySelector('tbody');

                                        // Re-add row
                                        tbody.appendChild(subRow);
                                    }
                                });
                            }
                        }
                    });
                });
            });


            // Add Floor Total Row (for completed floors)
            if (floorData.isCompleted || allFloorsToProcess.length > 1) {
                const floorTotalRow = document.createElement('tr');
                floorTotalRow.style.backgroundColor = '#f8f9fa';
                floorTotalRow.innerHTML = `
                    <td colspan="5" class="text-center" style="font-weight: bold; padding: 0.3rem; font-size: 9.5pt;">Total for ${floorData.floorName}</td>
                    <td class="text-center" style="font-weight: bold; padding: 0.3rem; font-size: 9.5pt;">₹ ${floorData.total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                    <td></td>
                `;
                tbody.appendChild(floorTotalRow);

                // Check overflow
                if (checkOverflow(currentPage)) {
                    tbody.removeChild(floorTotalRow);
                    pageNumber++;
                    currentPage = createNewPage(pageNumber);
                    container.appendChild(currentPage);
                    contentBody = currentPage.querySelector('.page-body');
                    currentTable = createTableElement();
                    contentBody.appendChild(currentTable);
                    tbody = currentTable.querySelector('tbody');
                    tbody.appendChild(floorTotalRow);
                }
            }
        });

        // 4. Total Summary Section (only if multiple floors)
        const allData = getAllFloorsWithTotal();
        const allFloors = allData.allFloors;
        const subTotal = allData.grandTotal;
        const miscCharges = subTotal * (miscPercentage / 100);
        const transportCharges = subTotal * (transportPercentage / 100);
        const finalGrandTotal = subTotal + miscCharges + transportCharges;

        if (allFloors.length > 0) {
            // Build floor total rows
            let floorTotalRows = '';
            if (allFloors.length > 1) {
                allFloors.forEach(floor => {
                    floorTotalRows += `
                        <tr style="background-color: #f8f9fa;">
                            <td style="width: 30px;"></td>
                            <td class="text-center" style="font-weight: bold; padding: 0.3rem; font-size: 9.5pt;">Total for ${floor.floorName}</td>
                            <td style="width: 40px;"></td>
                            <td style="width: 60px;"></td>
                            <td style="width: 60px;"></td>
                            <td class="text-center" style="width: 130px; font-weight: bold; padding: 0.3rem; font-size: 9.5pt; white-space: nowrap;">₹ ${floor.total.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                            <td style="width: 100px;"></td>
                        </tr>
                    `;
                });
            }

            const totalRowHTML = `
            <table class="preview-table" style="margin-top: 1.5rem;">
                <tbody>
                    ${floorTotalRows}
                    <tr style="background-color: #f8f9fa;">
                        <td style="width: 30px;"></td>
                        <td class="text-center" style="font-weight: bold; padding: 0.3rem; font-size: 9.5pt;">Sub Total</td>
                        <td style="width: 40px;"></td>
                        <td style="width: 60px;"></td>
                        <td style="width: 60px;"></td>
                        <td class="text-center" style="width: 130px; font-weight: bold; padding: 0.3rem; font-size: 9.5pt; white-space: nowrap;">₹ ${subTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style="width: 100px;"></td>
                    </tr>
                    <tr style="background-color: #f8f9fa;">
                        <td style="width: 30px;"></td>
                        <td class="text-center" style="font-weight: bold; padding: 0.3rem; font-size: 9.5pt;">Add Misc & Transportation (${parseFloat((miscPercentage + transportPercentage).toFixed(2))}%)</td>
                        <td style="width: 40px;"></td>
                        <td style="width: 60px;"></td>
                        <td style="width: 60px;"></td>
                        <td class="text-center" style="width: 130px; font-weight: bold; padding: 0.3rem; font-size: 9.5pt; white-space: nowrap;">₹ ${(miscCharges + transportCharges).toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style="width: 100px;"></td>
                    </tr>
                    <tr style="background-color: #f8f9fa;">
                        <td style="width: 30px;"></td>
                        <td class="text-center" style="font-weight: bold; padding: 0.3rem; font-size: 10pt;">Grand Total Amount</td>
                        <td style="width: 40px;"></td>
                        <td style="width: 60px;"></td>
                        <td style="width: 60px;"></td>
                        <td class="text-center" style="width: 130px; font-weight: bold; padding: 0.3rem; font-size: 10pt; white-space: nowrap;">₹ ${finalGrandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style="width: 100px;"></td>
                    </tr>
                    <tr style="background-color: #e5e7eb;">
                        <td style="width: 30px;"></td>
                        <td class="text-center" style="font-weight: bold; padding: 0.3rem; font-size: 10pt;">Net Total Amount</td>
                        <td style="width: 40px;"></td>
                        <td style="width: 60px;"></td>
                        <td style="width: 60px;"></td>
                        <td class="text-center" style="width: 130px; font-weight: bold; padding: 0.3rem; font-size: 10pt; white-space: nowrap;">₹ ${finalGrandTotal.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 })}</td>
                        <td style="width: 100px;"></td>
                    </tr>
                </tbody>
            </table>
        `;

            const totalContainer = document.createElement('div');
            totalContainer.innerHTML = totalRowHTML;
            contentBody.appendChild(totalContainer);

            // Check if total container fits
            if (checkOverflow(currentPage)) {
                contentBody.removeChild(totalContainer);
                pageNumber++;
                currentPage = createNewPage(pageNumber);
                container.appendChild(currentPage);
                contentBody = currentPage.querySelector('.page-body');
                contentBody.appendChild(totalContainer);
            }

            // 5. Add Notes Section
            const notes = getSelectedNotes();
            if (notes.length > 0) {
                let notesItems = '';
                notes.forEach((note, index) => {
                    notesItems += `<li style="margin-bottom: 0.3rem;">${note}</li>`;
                });

                const notesHTML = `
                    <div class="preview-notes" style="margin-top: 2rem; font-family: 'Times New Roman', Times, serif; font-size: 11pt;">
                        <div style="font-weight: bold; margin-bottom: 0.5rem; text-decoration: underline;">Note:</div>
                        <ol style="padding-left: 1.5rem; margin: 0;">
                            ${notesItems}
                        </ol>
                    </div>
                `;

                const notesDiv = document.createElement('div');
                notesDiv.innerHTML = notesHTML;

                contentBody.appendChild(notesDiv);

                if (checkOverflow(currentPage)) {
                    contentBody.removeChild(notesDiv);
                    pageNumber++;
                    currentPage = createNewPage(pageNumber);
                    container.appendChild(currentPage);
                    contentBody = currentPage.querySelector('.page-body');
                    contentBody.appendChild(notesDiv);
                }
            }

            // 6. Add Footer Section
            const footerHTML = `
                <div class="preview-footer" style="margin-top: 3rem; font-family: 'Times New Roman', Times, serif; font-size: 11pt; page-break-inside: avoid;">
                    <p style="margin-bottom: 2rem;">We ensure for the best services for your project.</p>
                    
                    <p style="font-weight: bold; margin-bottom: 4rem;">For M/S ArchitectsHive</p>
                    
                    <p style="font-weight: bold; margin-bottom: 0; font-size: 11pt;">Mr. Prabhat Arya</p>
                    <p style="font-weight: bold; margin-top: 0.2rem; font-size: 11pt;">(Principal Architect)</p>
                </div>
            `;

            const footerDiv = document.createElement('div');
            footerDiv.innerHTML = footerHTML;

            contentBody.appendChild(footerDiv);

            if (checkOverflow(currentPage)) {
                contentBody.removeChild(footerDiv);
                pageNumber++;
                currentPage = createNewPage(pageNumber);
                container.appendChild(currentPage);
                contentBody = currentPage.querySelector('.page-body');
                contentBody.appendChild(footerDiv);
            }
        }
    }
}

/**
 * Render Notes Selection Checkboxes in Step 3
 */
function renderNotesSelection() {
    const container = document.getElementById('notesSelectionContainer');
    if (!container || container.innerHTML.trim() !== '' && container.children.length > 0) return; // pop once

    let html = '';
    standardNotes.forEach((note, index) => {
        // Default select all or specific? Let's select all by default as they are standard
        const isChecked = true;
        html += `
            <div class="form-group" style="flex-direction: row; align-items: center; gap: 0.5rem; margin-bottom: 0;">
                <input type="checkbox" id="note_${index}" value="${index}" ${isChecked ? 'checked' : ''} style="width: auto; margin: 0;">
                <label for="note_${index}" style="margin: 0; font-weight: 400; cursor: pointer;">${note}</label>
            </div>
        `;
    });

    // Add custom note option? (Maybe later)
    container.innerHTML = html;
}

/**
 * Get selected notes for preview
 */
function getSelectedNotes() {
    const selected = [];
    standardNotes.forEach((note, index) => {
        const checkbox = document.getElementById(`note_${index}`);
        if (checkbox && checkbox.checked) {
            selected.push(note);
        }
    });
    return selected;
}

/**
 * Creates a new A4 Page DOM element
 */
function createNewPage(pageNumber) {
    const page = document.createElement('div');
    page.className = 'page';
    page.innerHTML = `
        <div class="page-content">
            <div class="page-body">
                <div class="preview-header">
                    <div></div>
                    <img src="../images/ahive-logo.png" alt="ArchitectsHive Logo" class="preview-logo">
                </div>
            </div>
        </div>
        <hr style="border: none; border-top: 2px solid #b0b0b0; margin: 0.05rem 0 0.15rem 0;">
        <div class="page-footer">
            <div class="page-footer-left">
                P a g e | ${pageNumber}
            </div>
            <div class="page-footer-right">
                F-52, First Floor, Near Gurudwara, Madhu Vihar,<br>
                I. P. Extension, Delhi-110092 Phone: 9958600397, 7503477154<br>
                E-Mail: <a href="mailto:contact@architectshive.com">contact@architectshive.com</a> Website: <a href="https://www.architectshive.com" target="_blank">www.architectshive.com</a>
            </div>
        </div>
    `;
    return page;
}

/**
 * Helper to append HTML string to an element
 */
function appendContent(container, html) {
    const div = document.createElement('div');
    div.innerHTML = html;
    container.appendChild(div);
}

/**
 * Helper to create the table structure
 */
function createTableElement() {
    const table = document.createElement('table');
    table.className = 'preview-table';
    table.innerHTML = `
        <thead>
            <tr>
                <th style="width: 30px;" class="text-center">S. No.</th>
                <th>Particulars</th>
                <th style="width: 40px;" class="text-center">Unit</th>
                <th style="width: 60px;" class="text-center">Area</th>
                <th style="width: 60px;" class="text-center">Rate</th>
                <th style="width: 130px;" class="text-center">Amount</th>
                <th style="width: 100px;">Remarks</th>
            </tr>
        </thead>
        <tbody></tbody>
    `;
    return table;
}

/**
 * Checks if the content in the page overflows the A4 printable area
 * A4 Height = 297mm approx 1122px
 * Padding top/bottom = 30mm total + footer height
 * We check if scrollHeight > clientHeight
 */
function checkOverflow(pageElement) {
    // 297mm in pixels is approx 1122px
    // But we are using CSS size interaction.
    // If scrollHeight exceeds clientHeight, we have overflow.
    // We buffer to avoid precision errors and allow more content per page.
    return pageElement.scrollHeight > (pageElement.clientHeight + 50);
}

/**
 * Initialize the application when DOM is ready
 */
document.addEventListener('DOMContentLoaded', function () {

    // Load dynamic headings
    loadHeadings();

    // Set current date
    const dateInput = document.getElementById('date');
    if (dateInput) {
        const today = new Date().toISOString().split('T')[0];
        dateInput.value = today;
    }

    // Check if we're loading an existing quotation
    checkURLParameters();

    // Only fetch new reference number if not editing
    const urlParams = new URLSearchParams(window.location.search);
    if (!urlParams.get('edit') && !urlParams.get('view')) {
        fetchNextReferenceNumber();
    }


    // Floor selection handler
    const floorSelect = document.getElementById('floorSelect');

    // Store initial value on focus to track changes
    floorSelect.addEventListener('focus', function () {
        // Only set if not already set (to avoid overwriting if user cancels)
        if (!this.getAttribute('data-previous')) {
            this.setAttribute('data-previous', this.value);
        }
    });

    floorSelect.addEventListener('change', function () {
        const newFloor = this.value;
        const oldFloor = this.getAttribute('data-previous') || currentActiveFloor;

        if (newFloor) {
            document.getElementById('workScopeContainer').classList.add('active');
            handleFloorChange(newFloor, oldFloor);

            // Update previous value for next change
            this.setAttribute('data-previous', newFloor);
            currentActiveFloor = newFloor;
        }
    });
});

/**
 * Handle switching between floors
 * Saves the current active floor state and loads the new floor state
 */
function handleFloorChange(newFloor, oldFloor) {
    console.log(`Switching floor from "${oldFloor}" to "${newFloor}"`);

    // 1. Save data for the old floor (if it was valid and had data)
    if (oldFloor && oldFloor !== newFloor && workScopes.length > 0) {
        // Check if old floor is already in completedFloors
        const existingIndex = completedFloors.findIndex(f => f.floorName === oldFloor);

        const floorData = {
            floorName: oldFloor,
            serviceType: currentService, // Assuming global for now.
            workScopes: JSON.parse(JSON.stringify(workScopes)), // Deep copy
            total: calculateFloorTotal()
        };

        if (existingIndex >= 0) {
            // Update existing
            completedFloors[existingIndex] = floorData;
        } else {
            // Add new
            completedFloors.push(floorData);
        }
    }

    // 2. Load data for the new floor
    // Check if new floor exists in completedFloors
    const savedFloorIndex = completedFloors.findIndex(f => f.floorName === newFloor);

    if (savedFloorIndex >= 0) {
        // Floor exists, load it
        const savedFloor = completedFloors[savedFloorIndex];
        workScopes = JSON.parse(JSON.stringify(savedFloor.workScopes)); // Deep copy back to active

        // Remove from completedFloors (since it's now active)
        completedFloors.splice(savedFloorIndex, 1);

        console.log(`Loaded existing data for ${newFloor}`);
    } else {
        // New floor, reset
        workScopes = [];
        addWorkScope(); // Add one empty scope
        console.log(`Initialized new data for ${newFloor}`);
    }

    // 3. Reset UI State
    showFloorTotal = false; // Reset the "Show Total" toggle
    renderWorkScopes();
    updateCopyOptionUI();
}

/**
 * Update the UI for copying floor data based on available completed floors
 */
function updateCopyOptionUI() {
    const container = document.getElementById('copyFloorContainer');
    if (!container) return;

    if (completedFloors.length === 0) {
        container.style.display = 'none';
        return;
    }

    container.style.display = 'block';

    // If only one previous floor, show simple checkbox
    if (completedFloors.length === 1) {
        const lastFloor = completedFloors[0];
        container.innerHTML = `
            <label style="display: flex; align-items: center; gap: 0.5rem; cursor: pointer;">
                <input type="checkbox" id="copyFloorCheckbox" onchange="handleCopyFloor(this, '${lastFloor.floorName}')" style="width: auto; margin: 0;">
                <span style="font-weight: 500; font-size: 0.95rem;">Same as <span style="font-weight: 700;">${lastFloor.floorName}</span>?</span>
            </label>
        `;
    } else {
        // Multiple floors, show dropdown
        let options = `<option value="">-- Select Floor to Copy From --</option>`;
        completedFloors.forEach((f, idx) => {
            options += `<option value="${idx}">${f.floorName}</option>`;
        });

        container.innerHTML = `
            <div style="display: flex; align-items: center; gap: 1rem;">
                <label style="font-weight: 500; font-size: 0.95rem; white-space: nowrap;">Copy from:</label>
                <select onchange="handleCopyFloorSelect(this)" style="width: auto; flex: 1;">
                    ${options}
                </select>
            </div>
        `;
    }
}

/**
 * Handle copy via Checkbox (Single previous floor)
 */
function handleCopyFloor(checkbox, floorName) {
    if (checkbox.checked) {
        const sourceFloor = completedFloors.find(f => f.floorName === floorName);
        if (sourceFloor) {
            copyFloorData(sourceFloor);
        }
    } else {
        // Optional: Clear if unchecked? 
        // For safety, let's not clear automatically to avoid data loss. 
        // User can manually clear or reset.
    }
}

/**
 * Handle copy via Select (Multiple previous floors)
 */
function handleCopyFloorSelect(select) {
    const idx = select.value;
    if (idx !== "") {
        const sourceFloor = completedFloors[parseInt(idx)];
        if (sourceFloor) {
            copyFloorData(sourceFloor);
        }
    }
}

/**
 * Execute the data copy
 */
function copyFloorData(sourceFloor) {
    if (!sourceFloor || !sourceFloor.workScopes) return;

    if (workScopes.length > 0 && workScopes.some(s => s.heading || (s.roomAreas && s.roomAreas.some(r => r.subParticulars.length > 0)))) {
        if (!confirm('This will overwrite your current work scopes. Continue?')) {
            // Revert UI if needed, but for now just return
            const cb = document.getElementById('copyFloorCheckbox');
            if (cb) cb.checked = false;
            return;
        }
    }

    // Deep copy the work scopes
    workScopes = JSON.parse(JSON.stringify(sourceFloor.workScopes));

    // Regenerate IDs to ensure uniqueness
    workScopes.forEach((scope, sIdx) => {
        workScopeCounter++;
        const newScopeId = `scope_${workScopeCounter}`;
        scope.id = newScopeId;

        if (scope.roomAreas) {
            scope.roomAreas.forEach((room, rIdx) => {
                roomAreaCounter++;
                const newRoomId = `room_${newScopeId}_${roomAreaCounter}`;
                room.id = newRoomId;

                if (room.subParticulars) {
                    room.subParticulars.forEach((sub, subIdx) => {
                        sub.id = `sub_${newRoomId}_${subIdx + 1}`;
                    });
                }
            });
        }
    });

    renderWorkScopes();
}

/**
 * Fetch the next available reference number from the server
 */
async function fetchNextReferenceNumber() {
    try {
        const response = await fetch('api/get_next_reference.php');
        const result = await response.json();

        if (result.success) {
            const referenceInput = document.getElementById('reference');
            if (referenceInput) {
                referenceInput.value = result.reference_number;
            }
        } else {
            console.error('Failed to fetch reference number:', result.message);
        }
    } catch (error) {
        console.error('Error fetching reference number:', error);
    }
}

/**
 * Load quotation data for editing
 */
/**
 * Load quotation data for editing
 */
async function loadQuotationForEdit(quotationId) {
    try {
        const response = await fetch(`api/get_quotation.php?id=${quotationId}`);
        const result = await response.json();

        if (!result.success) {
            throw new Error(result.message || 'Failed to load quotation');
        }

        const quotation = result.data;

        // Set the current quotation ID for updates
        window.currentQuotationId = quotation.id;

        // Populate personal information
        document.getElementById('reference').value = quotation.reference_number;
        document.getElementById('date').value = quotation.date;
        document.getElementById('client_name').value = quotation.client_name;
        document.getElementById('father_name').value = quotation.father_name || '';
        document.getElementById('mobile').value = quotation.mobile;
        document.getElementById('email').value = quotation.email;
        document.getElementById('permanent_address').value = quotation.permanent_address || '';
        document.getElementById('site_address').value = quotation.site_address;
        document.getElementById('subject').value = quotation.subject || '';
        document.getElementById('project').value = quotation.project || '';

        // Populate Misc & Transport
        if (quotation.misc_percentage !== undefined) {
            miscPercentage = parseFloat(quotation.misc_percentage);
            if (document.getElementById('miscPercentage')) document.getElementById('miscPercentage').value = miscPercentage;
        }
        if (quotation.transport_percentage !== undefined) {
            transportPercentage = parseFloat(quotation.transport_percentage);
            if (document.getElementById('transportPercentage')) document.getElementById('transportPercentage').value = transportPercentage;
        }

        // Set service type
        if (quotation.service_type) {
            selectService(quotation.service_type);
        }

        // Clear existing state
        workScopes = [];
        completedFloors = [];
        workScopeCounter = 0;
        roomAreaCounter = 0;

        // Hide container initially
        document.getElementById('workScopeContainer').classList.remove('active');

        // Load floors and work scopes
        if (quotation.floors && quotation.floors.length > 0) {

            // Iterate all floors
            quotation.floors.forEach((floor, fIndex) => {
                const isLastFloor = (fIndex === quotation.floors.length - 1);

                // Reconstruct work scopes for this floor
                const floorWorkScopes = [];

                if (floor.workScopes) {
                    floor.workScopes.forEach((ws) => {
                        workScopeCounter++;
                        const scopeId = `scope_${workScopeCounter}`;

                        const newWorkScope = {
                            id: scopeId,
                            heading: ws.name,
                            isCustomHeadingMode: false,
                            roomAreas: []
                        };

                        // Check for Room Areas (New Structure)
                        if (ws.roomAreas && ws.roomAreas.length > 0) {
                            ws.roomAreas.forEach((ra) => {
                                roomAreaCounter++;
                                const roomId = `room_${scopeId}_${roomAreaCounter}`;

                                const newRoom = {
                                    id: roomId,
                                    roomArea: ra.roomArea,
                                    isCustomMode: ra.isCustomMode,
                                    subParticulars: []
                                };

                                if (ra.subItems) {
                                    ra.subItems.forEach((subItem, subIdx) => {
                                        newRoom.subParticulars.push({
                                            id: `sub_${roomId}_${subIdx + 1}`,
                                            description: subItem.name || subItem.description,
                                            areaQty: subItem.quantity,
                                            unit: subItem.unit,
                                            rate: subItem.rate,
                                            amount: subItem.amount,
                                            remarks: subItem.remarks || ''
                                        });
                                    });
                                }
                                newWorkScope.roomAreas.push(newRoom);
                            });
                        }
                        // Fallback for Legacy Structure (Direct subItems in WorkScope)
                        else if (ws.subItems && ws.subItems.length > 0) {
                            roomAreaCounter++;
                            const roomId = `room_${scopeId}_${roomAreaCounter}`;
                            const newRoom = {
                                id: roomId,
                                roomArea: 'All Over Area',
                                subParticulars: []
                            };

                            ws.subItems.forEach((subItem, subIdx) => {
                                newRoom.subParticulars.push({
                                    id: `sub_${roomId}_${subIdx + 1}`,
                                    description: subItem.name,
                                    areaQty: subItem.quantity, // map quantity to areaQty
                                    unit: subItem.unit,
                                    rate: subItem.rate,
                                    amount: subItem.amount,
                                    remarks: ''
                                });
                            });
                            newWorkScope.roomAreas.push(newRoom);
                        }

                        floorWorkScopes.push(newWorkScope);
                    });
                }

                // If it is the last floor, set it as ACTIVE
                if (isLastFloor) {
                    workScopes = floorWorkScopes;
                    document.getElementById('floorSelect').value = floor.name;
                    document.getElementById('floorSelect').setAttribute('data-previous', floor.name);
                    currentActiveFloor = floor.name;
                    document.getElementById('workScopeContainer').classList.add('active');
                    renderWorkScopes();
                } else {
                    // Else calculate total and push to completedFloors
                    let floorTotal = 0;
                    floorWorkScopes.forEach(scope => {
                        scope.roomAreas.forEach(room => {
                            room.subParticulars.forEach(sub => {
                                floorTotal += parseFloat(sub.amount) || 0;
                            });
                        });
                    });

                    completedFloors.push({
                        floorName: floor.name,
                        serviceType: quotation.service_type,
                        workScopes: floorWorkScopes,
                        total: floorTotal
                    });
                }
            });
        }

        // Show success notification
        if (window.showNotification) {
            showNotification('Success', 'Quotation loaded for editing', 'success');
        }

        console.log('Quotation loaded successfully:', quotation);

    } catch (error) {
        console.error('Error loading quotation:', error);
        if (window.showNotification) {
            showNotification('Error', error.message, 'error');
        }
        alert('Failed to load quotation: ' + error.message);
    }
}


async function saveAndUploadPDF() {
    try {
        if (window.showNotification) showNotification('Info', 'Generating and uploading PDF...', 'info');
        const blob = await generatePDFBlob();
        const refNo = document.getElementById('reference').value || 'Quotation';
        await uploadFile(blob, 'pdf', `${refNo}.pdf`);
    } catch (e) {
        console.error(e);
        if (window.showNotification) showNotification('Error', 'Failed to upload PDF: ' + e.message, 'error');
    }
}

async function saveAndUploadWord() {
    try {
        if (window.showNotification) showNotification('Info', 'Generating and uploading Word doc...', 'info');
        const blob = await generateWordBlob();
        const refNo = document.getElementById('reference').value || 'Quotation';
        await uploadFile(blob, 'word', `${refNo}.doc`);
    } catch (e) {
        console.error(e);
        if (window.showNotification) showNotification('Error', 'Failed to upload Word doc: ' + e.message, 'error');
    }
}

/**
 * Check URL parameters on page load
 */
function checkURLParameters() {
    const urlParams = new URLSearchParams(window.location.search);
    const editId = urlParams.get('edit');
    const viewId = urlParams.get('view');

    if (editId) {
        // Load quotation for editing
        loadQuotationForEdit(editId);
    } else if (viewId) {
        // Load quotation for viewing
        loadQuotationForEdit(viewId);
    }
}

// Expose functions to window
window.loadWorkScopeDescriptions = loadWorkScopeDescriptions;
window.saveAndUploadPDF = saveAndUploadPDF;
window.saveAndUploadWord = saveAndUploadWord;

/**
 * Save the entire quotation to the database
 */
async function saveQuotation() {
    const saveBtn = document.getElementById('saveQuotationBtn');
    const originalText = saveBtn ? saveBtn.innerHTML : '';

    try {
        if (saveBtn) {
            saveBtn.disabled = true;
            saveBtn.innerHTML = '<span class="spinner-border spinner-border-sm" role="status" aria-hidden="true"></span> Saving...';
        }

        // 1. Collect Personal Info
        const refNo = document.getElementById('reference').value;
        if (!refNo) {
            alert('Reference Number is required');
            return;
        }

        const payload = {
            reference_number: refNo,
            date: document.getElementById('date').value,
            client_name: document.getElementById('client_name').value,
            father_name: document.getElementById('father_name').value,
            mobile: document.getElementById('mobile').value,
            email: document.getElementById('email').value,
            permanent_address: document.getElementById('permanent_address').value,
            site_address: document.getElementById('site_address').value,
            subject: document.getElementById('subject').value,
            project: document.getElementById('project').value,
            service_type: currentService, // Global variable
            misc_percentage: miscPercentage,
            transport_percentage: transportPercentage,
            floors: []
        };

        // 2. Collect Floors
        // Include completed floors
        const allData = getAllFloorsWithTotal(); // This includes completed + current active
        payload.floors = allData.allFloors;

        // 3. Send Request
        const response = await fetch('api/save_quotation.php', {
            method: 'POST',
            headers: {
                'Content-Type': 'application/json'
            },
            body: JSON.stringify(payload)
        });

        const result = await response.json();

        if (result.success) {
            alert('Quotation saved successfully!');
            // Optional: Update window.currentQuotationId if needed
            window.currentQuotationId = result.quotation_id;

            // Auto-save any new descriptions for future use
            if (typeof autoSaveDescriptions === 'function') {
                await autoSaveDescriptions();
            }
        } else {
            alert('Failed to save quotation: ' + result.message);
        }

    } catch (error) {
        console.error('Error saving quotation:', error);
        alert('An error occurred while saving the quotation.');
    } finally {
        if (saveBtn) {
            saveBtn.disabled = false;
            saveBtn.innerHTML = originalText;
        }
    }
}
