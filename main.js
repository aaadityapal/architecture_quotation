document.addEventListener('DOMContentLoaded', function () {
    fetch('sidebar.html')
        .then(response => response.text())
        .then(data => {
            document.getElementById('sidebar-container').innerHTML = data;
        })
        .catch(error => {
            console.error('Error loading sidebar:', error);
            document.getElementById('sidebar-container').innerHTML = '<p>Error loading sidebar</p>';
        });

    // Set today's date
    const dateInput = document.querySelector('input[type="date"]');
    if (dateInput) {
        dateInput.valueAsDate = new Date();
        // Trigger preview update after setting date
        updatePreview();
    }
});

// Tab Switching Logic
function switchTab(tabId) {
    // Remove active class from all contents
    document.querySelectorAll('.tab-content').forEach(el => el.classList.remove('active'));
    // Add active class to target
    document.getElementById(tabId).classList.add('active');

    // Update buttons
    document.querySelectorAll('.tab-btn').forEach(btn => btn.classList.remove('active'));
    // Find button that calls this function (approximate)
    const btns = document.querySelectorAll('.tab-btn');
    if (tabId === 'personal-info') btns[0].classList.add('active');
    if (tabId === 'scope-work') btns[1].classList.add('active');
    if (tabId === 'consultancy-fees') btns[2].classList.add('active');
    if (tabId === 'payment-stages') {
        btns[3].classList.add('active');
        syncToPaymentPreview();

        // Auto-generate stages based on current price
        let total = 0;
        const discountCheckbox = document.getElementById('apply-discount');
        const finalFeeInput = document.getElementById('final-fee');

        if (discountCheckbox && discountCheckbox.checked && finalFeeInput && finalFeeInput.value) {
            // Use the discounted final fee
            total = parseFloat(finalFeeInput.value.replace(/,/g, '')) || 0;
        } else {
            // Use original total
            const totalText = document.getElementById('summary-total').textContent;
            total = parseFloat(totalText.replace(/[₹, ]/g, '')) || 0;
        }

        if (typeof autoGenerateStages === 'function') {
            autoGenerateStages(total);
        }
    }
}

// Client Type Logic
function setClientType(type) {
    const clientLabel = document.getElementById('client-label');
    const secondaryLabel = document.getElementById('secondary-label');
    const indBtn = document.getElementById('type-individual');
    const comBtn = document.getElementById('type-company');
    const gstGroup = document.getElementById('gst-group');

    if (type === 'individual') {
        clientLabel.textContent = "Client Name";
        secondaryLabel.textContent = "Father's Name";
        secondaryLabel.parentElement.style.display = 'flex'; // Ensure it's shown
        if (gstGroup) gstGroup.style.display = 'none';

        indBtn.classList.add('active');
        comBtn.classList.remove('active');
    } else {
        clientLabel.textContent = "Company Name";
        // For company, maybe we don't need Father's Name, or we change it to "Representative"
        secondaryLabel.textContent = "Auth. Representative";
        if (gstGroup) gstGroup.style.display = 'block';

        comBtn.classList.add('active');
        indBtn.classList.remove('active');
    }
}

// Plan Selection Logic
const planSelect = document.getElementById('plan-select');
const planLinkInput = document.getElementById('plan-link-input');
const planContainer = document.getElementById('plan-viewer-container');
const planIframe = document.getElementById('plan-iframe');

// Store pre-selected options from URL to apply after iframe load
let pendingOptions = null;

planSelect.addEventListener('change', function () {
    const selectedFile = this.value;
    loadPlan(selectedFile);
});

planLinkInput.addEventListener('input', function () {
    const urlString = this.value.trim();
    if (!urlString) return;

    try {
        const url = new URL(urlString);
        // Extract filename from path (e.g. .../plans/filename.php)
        const pathParts = url.pathname.split('/');
        const filename = pathParts[pathParts.length - 1]; // e.g., architectural_plan_upto_500_sqft.php or without .php

        // Check if filename exists in dropdown (handle both with and without extension if needed)
        // Our dropdown values have .php
        let matchedValue = '';
        for (let i = 0; i < planSelect.options.length; i++) {
            const optVal = planSelect.options[i].value;
            if (optVal === filename || optVal === filename + '.php') {
                matchedValue = optVal;
                break;
            }
        }

        if (matchedValue) {
            planSelect.value = matchedValue;

            // Capture params
            pendingOptions = {};
            url.searchParams.forEach((value, key) => {
                pendingOptions[key] = value;
            });

            // Trigger load
            loadPlan(matchedValue);
        }
    } catch (e) {
        // Invalid URL, ignore
        console.log('Invalid URL pasted');
    }
});

function loadPlan(filename) {
    if (filename) {
        planContainer.style.display = 'block';
        // Load iframe
        planIframe.src = 'plans/' + filename;
    } else {
        planContainer.style.display = 'none';
        planIframe.src = '';
        document.getElementById('summary-items').innerHTML = '';
        document.getElementById('summary-total').textContent = '₹0.00';
    }
}

// Listen for Iframe Load
planIframe.onload = function () {
    try {
        const iframeDoc = planIframe.contentDocument || planIframe.contentWindow.document;

        // Attach change listeners to all inputs in the iframe
        // We initially wait a moment for any scripts in iframe to run
        setTimeout(() => {
            attachIframeListeners(iframeDoc);

            // If we have pending options from a pasted URL, apply them now
            if (pendingOptions) {
                applyPendingOptions(iframeDoc, pendingOptions);
                pendingOptions = null; // Clear after applying
            }

            generateSummary(iframeDoc);
            updateServicesSection(iframeDoc);
            updatePricingTable(iframeDoc);
        }, 500);

    } catch (e) {
        console.error('Cannot access iframe content (likely CORS or cross-origin restrictions if not on localhost)', e);
    }
};

function applyPendingOptions(doc, options) {
    // Options is object like { floor: "3", elevation: "Rear", vastu: "Scientific Vastu", ... }

    for (const [key, value] of Object.entries(options)) {
        // Handle multiple values (e.g. comma separated or repeated params if logic allowed, but URLSearchParams normally 1:1 or 1:many. The user example showed visits=20+Site+Visits)
        // The URL example: floor=3&elevation=Rear&vastu=Scientific+Vastu

        // Identify input type. 
        // Radio buttons (floor, vastu, visits) usually have name="floor", value="3"
        // Checkboxes (customization) might be customization[] or customization

        // Special handling for values with spaces (URL decoded automatically by URLSearchParams)

        // Try finding input by name and value
        // Selector needs to handle value matching.

        // 1. Exact match on value
        let input = doc.querySelector(`input[name="${key}"][value="${value}"]`);

        // 2. Contains match (if needed, e.g. customization=without-plumbing vs value="without-plumbing-electrical")
        // User example: customization=without-plumbing-electrical

        if (!input) {
            // Try finding by mapping if values differ (e.g. URL has 'without-plumbing' but value is different)
            // But assume URL params match value attributes for now based on typical form behavior

            // Try looking for input where value *contains* the param strings
            // If multiple items (comma separated in URL?) - User example doesn't show comma, but if it did:
            if (value.includes(',')) {
                const vals = value.split(',');
                vals.forEach(v => {
                    const subInput = doc.querySelector(`input[name="${key}"][value="${v.trim()}"]`);
                    if (subInput) {
                        subInput.checked = true;
                        subInput.dispatchEvent(new Event('change', { bubbles: true }));
                    }
                });
                continue;
            }
        }

        if (input) {
            input.checked = true;
            // Trigger change event so iframe internal logic (price update) runs
            input.dispatchEvent(new Event('change', { bubbles: true }));
        } else {
            // Log for debugging
            // console.log(`Could not find input for ${key}=${value}`);
        }
    }
}

function attachIframeListeners(iframeDoc) {
    // Find inputs named floor, elevation, vastu, visits, customization AND Selects
    const inputs = iframeDoc.querySelectorAll('input[type="radio"], input[type="checkbox"], select');
    inputs.forEach(input => {
        input.addEventListener('change', () => {
            // Give slight delay for iframe's own logic to update pricing if needed
            setTimeout(() => {
                generateSummary(iframeDoc);
                updateServicesSection(iframeDoc);
                updatePricingTable(iframeDoc);
            }, 100);
        });
    });
}

function updateServicesSection(iframeDoc) {
    const servicesSection = document.getElementById('services-section-scope');
    const servicesList = document.getElementById('services-list-scope');

    if (!servicesSection || !servicesList) return;

    // Get selected plan
    const planSelect = document.getElementById('plan-select');
    if (!planSelect || !planSelect.value) {
        servicesSection.style.display = 'none';
        return;
    }

    const selectedPlan = planSelect.value;

    // Extract area range from plan filename
    const planAreaMap = {
        'architectural_plan_upto_500_sqft.php': { max: 500, name: 'Upto 500' },
        'architectural_plan_between_501_to_1000_sqft.php': { max: 1000, name: '501 to 1000' },
        'architectural_plan_between_1001_to_1500_sqft.php': { max: 1500, name: '1001 to 1500' },
        'architectural_plan_between_1501_to_2000_sqft.php': { max: 2000, name: '1501 to 2000' },
        'architectural_plan_between_2001_to_2500_sqft.php': { max: 2500, name: '2001 to 2500' },
        'architectural_plan_between_2501_to_3000_sqft.php': { max: 3000, name: '2501 to 3000' },
        'architectural_plan_between_3001_to_3500_sqft.php': { max: 3500, name: '3001 to 3500' },
        'architectural_plan_between_3501_to_4000_sqft.php': { max: 4000, name: '3501 to 4000' },
        'architectural_plan_between_4001_to_4500_sqft.php': { max: 4500, name: '4001 to 4500' },
        'architectural_plan_between_4501_to_5000_sqft.php': { max: 5000, name: '4501 to 5000' }
    };

    const planInfo = planAreaMap[selectedPlan];
    if (!planInfo) {
        servicesSection.style.display = 'none';
        return;
    }

    // Get selected floors from detailed dropdowns or radio buttons
    const detailedFloors = iframeDoc.querySelectorAll('select[name^="detailed_floor_"]');
    let selectedFloorNames = [];

    detailedFloors.forEach(select => {
        if (select.value && select.value !== '') {
            selectedFloorNames.push(select.value);
        }
    });

    // Fallback to radio button if no detailed floors selected
    if (selectedFloorNames.length === 0) {
        const floorInput = iframeDoc.querySelector('input[name="floor"]:checked');
        if (floorInput) {
            const floorMap = {
                'None': ['Ground Floor'],
                '1': ['Ground Floor', 'First Floor'],
                '2': ['Ground Floor', 'First Floor', 'Second Floor'],
                '3': ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor'],
                '4': ['Ground Floor', 'First Floor', 'Second Floor', 'Third Floor', 'Fourth Floor']
            };
            selectedFloorNames = floorMap[floorInput.value] || [];
        }
    }

    if (selectedFloorNames.length === 0) {
        servicesSection.style.display = 'none';
        return;
    }

    // Format floor names for display
    let floorText = '';
    if (selectedFloorNames.length === 1) {
        floorText = selectedFloorNames[0];
    } else if (selectedFloorNames.length === 2) {
        floorText = selectedFloorNames.join(' and ');
    } else {
        const last = selectedFloorNames[selectedFloorNames.length - 1];
        const rest = selectedFloorNames.slice(0, -1);
        floorText = rest.join(', ') + ' and ' + last;
    }

    // Get customization options
    const customizationCheckboxes = iframeDoc.querySelectorAll('input[name="customization"]:checked');
    const customizations = Array.from(customizationCheckboxes).map(cb => cb.value);

    // Build service line 2 based on customizations
    let serviceLine2 = 'Providing Architectural Drawings';

    // Check what to exclude
    const excludePlumbingElectrical = customizations.includes('without-plumbing-electrical');
    const excludeDoorWindowStructure = customizations.includes('without-door-window-schedule');

    if (!excludeDoorWindowStructure) {
        serviceLine2 += ', Structural Drawings';
    }

    if (!excludePlumbingElectrical) {
        serviceLine2 += ', Electrical Drawings, Plumbing Drawings, Water Supply Drawings';
    }

    // Always include Staircase Details
    serviceLine2 += ', Staircase Details';

    if (!excludeDoorWindowStructure) {
        serviceLine2 += ', Door Window Details';
    }

    serviceLine2 += ' and Finishing Schedule';

    // Check for Elevation selections
    const elevationCheckboxes = iframeDoc.querySelectorAll('input[name="elevation"]:checked');
    const selectedElevations = Array.from(elevationCheckboxes).map(cb => cb.value);

    // Expose drawing state for Payment Stages Logic
    window.quoteDrawingState = {
        hasStructure: !excludeDoorWindowStructure,
        hasMEP: !excludePlumbingElectrical,
        hasElevation: selectedElevations.length > 0
    };

    // Calculate site visits (Line 3)
    // Determine included visits based on plan
    let includedVisits = 0;
    const group1 = [
        'architectural_plan_upto_500_sqft.php',
        'architectural_plan_between_501_to_1000_sqft.php',
        'architectural_plan_between_1001_to_1500_sqft.php',
        'architectural_plan_between_1501_to_2000_sqft.php',
        'architectural_plan_between_2001_to_2500_sqft.php'
    ];
    const group2 = [
        'architectural_plan_between_2501_to_3000_sqft.php',
        'architectural_plan_between_3001_to_3500_sqft.php'
    ];
    const group3 = [
        'architectural_plan_between_3501_to_4000_sqft.php',
        'architectural_plan_between_4001_to_4500_sqft.php',
        'architectural_plan_between_4501_to_5000_sqft.php'
    ];

    if (group1.includes(selectedPlan)) includedVisits = 3;
    else if (group2.includes(selectedPlan)) includedVisits = 5;
    else if (group3.includes(selectedPlan)) includedVisits = 6;

    // Check if user selected extra visits
    const visitsInput = iframeDoc.querySelector('input[name="visits"]:checked');
    let extraVisits = 0;
    let serviceLine3 = '';

    if (visitsInput && visitsInput.value !== 'None') {
        // Extract the number from the label (e.g., "5 Site Visits" -> 5)
        const visitsContainer = visitsInput.closest('.option-label');
        if (visitsContainer) {
            const visitsLabel = visitsContainer.querySelector('.option-name');
            if (visitsLabel) {
                const match = visitsLabel.textContent.match(/(\d+)\s+Site\s+Visits/i);
                if (match) {
                    extraVisits = parseInt(match[1]);
                }
            }
        }
    }

    // Build Line 3 based on visits
    if (extraVisits > 0) {
        const totalVisits = includedVisits + extraVisits;
        serviceLine3 = `Total ${String(totalVisits).padStart(2, '0')} Nos.(${String(includedVisits).padStart(2, '0')} Complimentary & ${extraVisits} Paid) Site Visits shall be provided. For More Extra Site Visits please visit on <a href="https://www.architectshive.com" target="_blank">www.architectshive.com</a> and book site visits <a href="https://architectshive.com/#quick-services" target="_blank">architectshive.com/#quick-services</a> with Architect / Structure Designer / Interior Designer.`;
    } else {
        serviceLine3 = `Total ${String(includedVisits).padStart(2, '0')} Nos. Complimentary Site Visits shall be provided. For More Extra Site Visits please visit on <a href="https://www.architectshive.com" target="_blank">www.architectshive.com</a> and book site visits at <a href="https://www.architectshive.com/#quick-services" target="_blank">www.architectshive.com/#quick-services</a> with Architect / Structure Designer / Interior Designer.`;
    }

    // Check for Elevation selections (Already retrieved above)
    // elevationCheckboxes and selectedElevations are already defined earlier for window.quoteDrawingState logic
    let elevationLine = '';

    if (selectedElevations.length > 0) {
        let elevationText = '';
        if (selectedElevations.length === 1) {
            elevationText = selectedElevations[0];
        } else if (selectedElevations.length === 2) {
            elevationText = selectedElevations.join(' & ');
        } else {
            const last = selectedElevations[selectedElevations.length - 1];
            const rest = selectedElevations.slice(0, -1);
            elevationText = rest.join(', ') + ' & ' + last;
        }
        elevationLine = `Providing 3D elevation views covering the ${elevationText}, including comprehensive elevation details.`;
    }

    // Check for Vastu selection
    const vastuInput = iframeDoc.querySelector('input[name="vastu"]:checked');
    let vastuLine = '';

    if (vastuInput && vastuInput.value !== 'Not Required') {
        if (vastuInput.value === 'Vastu') {
            vastuLine = 'Including Vastu incorporation in the design.';
        } else if (vastuInput.value === 'Scientific Vastu') {
            vastuLine = 'Including Scientific Vastu incorporation in the design.';
        }
    }

    // Build the services HTML with dynamic numbering
    let serviceNumber = 1;
    let servicesHTML = '';

    // Line 1: Architecture and Designing
    // Line 1: Architecture and Designing
    servicesHTML += `
                <div style="display: flex; margin-bottom: 0px;">
                    <strong style="min-width: 25px; flex-shrink: 0; font-size: 12.5pt;">${serviceNumber}.</strong>
                    <span style="text-align: justify; font-size: 12.5pt;">Architecture and Designing of Residential Space on ${floorText} having an area of less than or equal to ${planInfo.max} Sq.Ft.</span>
                </div>
            `;
    serviceNumber++;

    // Line 2: Drawings
    servicesHTML += `
                <div style="display: flex; margin-bottom: 0px;">
                    <strong style="min-width: 25px; flex-shrink: 0; font-size: 12.5pt;">${serviceNumber}.</strong>
                    <span style="text-align: justify; font-size: 12.5pt;">${serviceLine2}</span>
                </div>
            `;
    serviceNumber++;

    // Line 3 (conditional): Elevation
    if (elevationLine) {
        servicesHTML += `
                    <div style="display: flex; margin-bottom: 0px;">
                        <strong style="min-width: 25px; flex-shrink: 0; font-size: 12.5pt;">${serviceNumber}.</strong>
                        <span style="text-align: justify; font-size: 12.5pt;">${elevationLine}</span>
                    </div>
                `;
        serviceNumber++;
    }

    // Line 4 (conditional): Vastu
    if (vastuLine) {
        servicesHTML += `
                    <div style="display: flex; margin-bottom: 0px;">
                        <strong style="min-width: 25px; flex-shrink: 0; font-size: 12.5pt;">${serviceNumber}.</strong>
                        <span style="text-align: justify; font-size: 12.5pt;">${vastuLine}</span>
                    </div>
                `;
        serviceNumber++;
    }

    // Line: Site Visits
    servicesHTML += `
                <div style="display: flex; margin-bottom: 0px;">
                    <strong style="min-width: 25px; flex-shrink: 0; font-size: 12.5pt;">${serviceNumber}.</strong>
                    <span style="text-align: justify; font-size: 12.5pt;">${serviceLine3}</span>
                </div>
            `;
    serviceNumber++;

    // Line: Vendor Management
    servicesHTML += `
                <div style="display: flex; margin-bottom: 0px;">
                    <strong style="min-width: 25px; flex-shrink: 0; font-size: 12.5pt;">${serviceNumber}.</strong>
                    <span style="text-align: justify; font-size: 12.5pt;">Vendor Management, Material suggestions and budget specific suggestions to execute the design as per the client's requirement.</span>
                </div>
            `;
    serviceNumber++;

    // Line: Audio/Video Support
    servicesHTML += `
                <div style="display: flex; margin-bottom: 0px;">
                    <strong style="min-width: 25px; flex-shrink: 0; font-size: 12.5pt;">${serviceNumber}.</strong>
                    <span style="text-align: justify; font-size: 12.5pt;">Audio and video call assistance throughout the duration of the project.</span>
                </div>
            `;

    // Update Tab 2 services list
    servicesList.innerHTML = servicesHTML;
    servicesSection.style.display = 'block';

    // Also update Tab 3 services list
    const servicesListFees = document.getElementById('services-list-fees');
    const scopeSectionFees = document.getElementById('scope-section-fees');
    if (servicesListFees && scopeSectionFees) {
        servicesListFees.innerHTML = servicesHTML;
        scopeSectionFees.style.display = 'block';
    }
}

function updatePricingTable(iframeDoc) {
    const pricingTableBody = document.getElementById('pricing-table-body');
    if (!pricingTableBody) return;

    // Get the selected plan from the main page dropdown
    const planSelect = document.getElementById('plan-select');
    if (!planSelect || !planSelect.value) {
        pricingTableBody.innerHTML = `
                    <tr>
                        <td colspan="3" style="padding: 20px; text-align: center; color: var(--text-secondary);">
                            Select a plan to view pricing details
                        </td>
                    </tr>
                `;
        return;
    }

    const selectedPlan = planSelect.value;
    const selectedOption = planSelect.options[planSelect.selectedIndex];
    const planName = selectedOption.textContent.trim();

    // Get the total from the summary table
    const summaryTotal = document.getElementById('summary-total');
    const totalAmount = summaryTotal ? summaryTotal.textContent.trim() : '₹0.00';

    // Extract area from plan name
    const areaMatch = planName.match(/(\d+(?:,\d+)?)\s*(?:to\s*(\d+(?:,\d+)?))?\s*Sq\.Ft/i);
    let areaText = '';

    if (areaMatch) {
        if (areaMatch[2]) {
            // Range: "501 to 1000"
            areaText = `${areaMatch[1]} - ${areaMatch[2]}`;
        } else {
            // Single value: "Upto 500"
            areaText = `Upto ${areaMatch[1]}`;
        }
    }

    // Build the table row
    pricingTableBody.innerHTML = `
                <tr style="border-bottom: 1px solid var(--border-color);">
                    <td style="padding: 12px; color: var(--text-primary);">${planName}</td>
                    <td style="padding: 12px; text-align: right; color: var(--text-primary);">${areaText}</td>
                    <td style="padding: 12px; text-align: right; font-weight: 600; color: var(--primary-color);">${totalAmount}</td>
                </tr>
            `;
}

function generateSummary(iframeDoc) {
    const summaryTableBody = document.getElementById('summary-items');
    summaryTableBody.innerHTML = '';

    // Define Categories (Order matters for display)
    const categories = {
        'floor': { title: 'Floors', items: [] },
        'elevation': { title: 'Elevation', items: [] },
        'customization': { title: 'Customization', items: [] },
        'vastu': { title: 'Vastu', items: [] },
        'visits': { title: 'Site Visits', items: [] }
    };

    const checkedInputs = iframeDoc.querySelectorAll('input:checked');

    // Store floor price temporarily
    let floorPrice = '';

    checkedInputs.forEach(input => {
        const inputName = input.name;

        // Handle 'floor' explicitly to capture price only
        if (inputName === 'floor') {
            const container = input.closest('.option-label');
            if (container) {
                const priceEl = container.querySelector('.option-price');
                if (priceEl) floorPrice = priceEl.textContent.trim();
            }
            return;
        }

        // Only process known categories
        if (categories[inputName]) {
            // Try finding closest container to extract text
            const container = input.closest('.option-label') || input.closest('.checkbox-item');

            if (container) {
                let name = '';
                let price = '';

                const nameEl = container.querySelector('.option-name, label');
                const priceEl = container.querySelector('.option-price');

                if (nameEl) name = nameEl.textContent.trim();
                if (priceEl) price = priceEl.textContent.trim();

                if (name) {
                    categories[inputName].items.push({ name, price });
                }
            }
        }
    });

    // --- Logic for Detailed Floors (Dropdowns) ---
    const detailedFloors = iframeDoc.querySelectorAll('select[name^="detailed_floor_"]');
    let selectedFloorNames = [];

    detailedFloors.forEach(select => {
        if (select.value && select.value !== '') {
            selectedFloorNames.push(select.value);
        }
    });

    if (selectedFloorNames.length > 0) {
        let combinedName = '';
        if (selectedFloorNames.length === 1) {
            combinedName = selectedFloorNames[0];
        } else if (selectedFloorNames.length === 2) {
            combinedName = selectedFloorNames.join(' & ');
        } else {
            const last = selectedFloorNames.pop();
            combinedName = selectedFloorNames.join(', ') + ' & ' + last;
        }

        categories['floor'].items = [{ name: combinedName, price: floorPrice }];
    } else {
        // FALLBACK
        const floorInput = iframeDoc.querySelector('input[name="floor"]:checked');
        if (floorInput) {
            const floorMap = {
                'None': 'Ground Floor',
                '1': 'Ground & First Floor',
                '2': 'Ground, First & Second Floor',
                '3': 'Ground, First, Second & Third Floor',
                '4': 'Ground, First, Second, Third & Fourth Floor'
            };
            if (floorMap[floorInput.value]) {
                categories['floor'].items.push({ name: floorMap[floorInput.value], price: floorPrice });
            }
        }
    }


    // Post-process Elevation to combine items
    if (categories['elevation'].items.length > 0) {
        const elevItems = categories['elevation'].items;
        const names = elevItems.map(i => i.name);
        let combinedName = '';

        // Manual formatting: A, B and C
        if (names.length === 1) {
            combinedName = names[0];
        } else if (names.length === 2) {
            combinedName = names.join(' and ');
        } else {
            combinedName = names.slice(0, -1).join(', ') + ' and ' + names[names.length - 1];
        }

        // Combine prices
        let totalElevPrice = 0;
        let hasPrice = false;

        elevItems.forEach(i => {
            if (i.price) {
                // Extract number from price string e.g., "(+₹5,500.00)"
                const clean = i.price.replace(/[^\d.]/g, '');
                const val = parseFloat(clean);
                if (!isNaN(val)) {
                    totalElevPrice += val;
                    hasPrice = true;
                }
            }
        });

        let combinedPrice = '';
        if (hasPrice && totalElevPrice > 0) {
            combinedPrice = '(+₹' + totalElevPrice.toLocaleString('en-IN', { minimumFractionDigits: 2, maximumFractionDigits: 2 }) + ')';
        }
        // Replace items with single combined item
        categories['elevation'].items = [{ name: combinedName, price: combinedPrice }];
    }

    // Render Categories
    for (const [key, category] of Object.entries(categories)) {

        // Special Logic for Site Visits - Process this BEFORE checking category.items.length for rendering
        if (key === 'visits') {
            // Get current plan file
            const currentPlanElement = document.getElementById('plan-select');
            const currentPlan = currentPlanElement ? currentPlanElement.value : '';
            let includedVisits = 0;

            // Define rules based on filename
            const group1 = [
                'architectural_plan_upto_500_sqft.php',
                'architectural_plan_between_501_to_1000_sqft.php',
                'architectural_plan_between_1001_to_1500_sqft.php',
                'architectural_plan_between_1501_to_2000_sqft.php',
                'architectural_plan_between_2001_to_2500_sqft.php'
            ];

            const group2 = [
                'architectural_plan_between_2501_to_3000_sqft.php',
                'architectural_plan_between_3001_to_3500_sqft.php'
            ];

            const group3 = [
                'architectural_plan_between_3501_to_4000_sqft.php',
                'architectural_plan_between_4001_to_4500_sqft.php',
                'architectural_plan_between_4501_to_5000_sqft.php'
            ];

            if (group1.includes(currentPlan)) includedVisits = 3;
            else if (group2.includes(currentPlan)) includedVisits = 5;
            else if (group3.includes(currentPlan)) includedVisits = 6;

            // If items is empty (user selected "None" or nothing selected yet), we must add the default entry
            if (category.items.length === 0) {
                // Only add if there are actual included visits for this plan
                if (includedVisits > 0) {
                    category.items.push({
                        name: `${includedVisits} Site Visits (Included)`,
                        price: '' // Included means no extra price to show here usually, or "Included"
                    });
                }
            } else {
                // Modify the item name if user selected additional visits
                category.items.forEach(item => {
                    // First check if it's the "None" option (e.g. "None Site Visits")
                    // We look for keyword "None" since the label is "None Site Visits"
                    if (item.name.includes('None')) {
                        item.name = `${includedVisits} Site Visits (Included)`;
                    } else {
                        // Extract number from "5 Site Visits" etc.
                        // Be careful not to double-add if we re-run logic on already modified string
                        if (!item.name.includes('Included')) {
                            const match = item.name.match(/\d+/);
                            if (match) {
                                const additional = parseInt(match[0]);
                                const total = includedVisits + additional;
                                item.name = `${total} Site Visits (${includedVisits} Included + ${additional} Additional)`;
                            }
                        }
                    }
                });
            }
        }

        // Now, check if there are items to render (after potential modification for 'visits')
        if (category.items.length > 0) {
            // Category Header
            const headerRow = document.createElement('tr');
            const headerCell = document.createElement('td');
            headerCell.colSpan = 2;
            headerCell.style.padding = '15px 10px 5px 10px';
            headerCell.style.fontWeight = '700';
            headerCell.style.color = 'var(--text-primary)';
            headerCell.style.fontSize = '0.9rem';
            headerCell.style.textTransform = 'uppercase';
            headerCell.style.letterSpacing = '0.5px';
            headerCell.style.borderBottom = '1px solid var(--border-color)';
            headerCell.style.backgroundColor = '#f8fafc'; // Light grey bg for header
            headerCell.textContent = category.title;
            headerRow.appendChild(headerCell);
            summaryTableBody.appendChild(headerRow);

            // Category Items
            category.items.forEach(item => {
                const row = document.createElement('tr');
                row.style.borderBottom = '1px solid #f1f5f9';

                const nameCell = document.createElement('td');
                nameCell.style.padding = '8px 10px 8px 25px'; // Indented
                nameCell.style.color = 'var(--text-secondary)';
                nameCell.textContent = item.name;

                const priceCell = document.createElement('td');
                priceCell.style.padding = '8px 10px';
                priceCell.style.textAlign = 'right';
                priceCell.style.fontSize = '0.9rem';
                priceCell.style.whiteSpace = 'nowrap';
                priceCell.textContent = item.price;

                row.appendChild(nameCell);
                row.appendChild(priceCell);
                summaryTableBody.appendChild(row);
            });
        }
    }

    // Get Final Total from Iframe
    const totalEl = iframeDoc.getElementById('dynamicPrice');
    if (totalEl) {
        document.getElementById('summary-total').textContent = totalEl.textContent;
        // Update Fees Preview whenever total updates
        updateFeesPreview();
    }
}


// ================= PREVIEW LOGIC =================
function updatePreview() {
    // Mapping fields
    const ref = document.getElementById('input-ref');
    if (ref) document.getElementById('prev-ref').textContent = ref.value;

    // Date formatting
    const dateInput = document.getElementById('input-date');
    if (dateInput && dateInput.value) {
        const d = new Date(dateInput.value);
        const day = d.getDate();
        const month = d.toLocaleString('default', { month: 'long' });
        const year = d.getFullYear();

        let suffix = 'th';
        if (day === 1 || day === 21 || day === 31) suffix = 'st';
        else if (day === 2 || day === 22) suffix = 'nd';
        else if (day === 3 || day === 23) suffix = 'rd';

        const dayStr = day < 10 ? '0' + day : day;

        document.getElementById('prev-date').textContent = `${dayStr}${suffix} ${month}, ${year}`;
    } else {
        document.getElementById('prev-date').textContent = '';
    }

    if (document.getElementById('input-client')) document.getElementById('prev-client').textContent = document.getElementById('input-client').value;
    if (document.getElementById('input-father')) document.getElementById('prev-father').textContent = document.getElementById('input-father').value;
    if (document.getElementById('input-gst') && document.getElementById('prev-gst')) {
        document.getElementById('prev-gst').textContent = document.getElementById('input-gst').value;
    }
    if (document.getElementById('input-mobile')) {
        const val = document.getElementById('input-mobile').value;
        document.getElementById('prev-mobile').textContent = val ? `+91 ${val}` : '';
    }
    if (document.getElementById('input-email')) document.getElementById('prev-email').textContent = document.getElementById('input-email').value;
    if (document.getElementById('input-perm-addr')) document.getElementById('prev-perm-addr').textContent = document.getElementById('input-perm-addr').value;
    if (document.getElementById('input-site-addr')) document.getElementById('prev-site-addr').textContent = document.getElementById('input-site-addr').value;

    if (document.getElementById('input-subject')) {
        const subj = document.getElementById('input-subject').value;
        document.getElementById('prev-subject').textContent = subj ? subj : 'Quotation for Architectural Services';
        // Update Tab 2 preview
        if (document.getElementById('prev-subject-scope')) {
            document.getElementById('prev-subject-scope').textContent = subj ? subj : 'Quotation for Architectural Services';
        }
    }

    if (document.getElementById('input-project')) {
        document.getElementById('prev-project').textContent = document.getElementById('input-project').value;
        // Update Tab 2 preview
        if (document.getElementById('prev-project-scope')) {
            document.getElementById('prev-project-scope').textContent = document.getElementById('input-project').value;
        }
    }

    if (document.getElementById('input-scope')) {
        document.getElementById('prev-scope').textContent = document.getElementById('input-scope').value;
        // Update Tab 2 preview
        if (document.getElementById('prev-scope-scope')) {
            document.getElementById('prev-scope-scope').textContent = document.getElementById('input-scope').value;
        }
    }

    // Sync all data to Tab 2 preview
    syncToScopePreview();
}

// ================= ADDRESS COPY LOGIC =================
function copyPermanentAddress() {
    const checkbox = document.getElementById('copy-addr-checkbox');
    const permAddr = document.getElementById('input-perm-addr');
    const siteAddr = document.getElementById('input-site-addr');

    if (checkbox && permAddr && siteAddr) {
        if (checkbox.checked) {
            siteAddr.value = permAddr.value;
            // Optional: Make it read-only if you want to enforce it
            // siteAddr.readOnly = true; 
            updatePreview();
        } else {
            // Start editing manually, maybe clear or keep current value
            // siteAddr.readOnly = false;
            siteAddr.value = '';
            updatePreview();
        }
    }
}

// Add listener for real-time sync when checkbox is checked
document.addEventListener('DOMContentLoaded', function () {
    const permAddr = document.getElementById('input-perm-addr');
    if (permAddr) {
        permAddr.addEventListener('input', function () {
            const checkbox = document.getElementById('copy-addr-checkbox');
            if (checkbox && checkbox.checked) {
                const siteAddr = document.getElementById('input-site-addr');
                if (siteAddr) {
                    siteAddr.value = this.value;
                    updatePreview();
                }
            }
        });
    }
});

function syncToScopePreview() {
    // Sync all fields from Tab 1 to Tab 2 preview
    const ref = document.getElementById('input-ref');
    if (ref && document.getElementById('prev-ref-scope')) {
        document.getElementById('prev-ref-scope').textContent = ref.value;
    }

    // Date
    const dateInput = document.getElementById('input-date');
    if (dateInput && dateInput.value && document.getElementById('prev-date-scope')) {
        const d = new Date(dateInput.value);
        const day = d.getDate();
        const month = d.toLocaleString('default', { month: 'long' });
        const year = d.getFullYear();

        let suffix = 'th';
        if (day === 1 || day === 21 || day === 31) suffix = 'st';
        else if (day === 2 || day === 22) suffix = 'nd';
        else if (day === 3 || day === 23) suffix = 'rd';

        const dayStr = day < 10 ? '0' + day : day;
        document.getElementById('prev-date-scope').textContent = `${dayStr}${suffix} ${month}, ${year}`;
    }

    // Client info
    if (document.getElementById('input-client') && document.getElementById('prev-client-scope')) {
        document.getElementById('prev-client-scope').textContent = document.getElementById('input-client').value;
    }
    if (document.getElementById('input-father') && document.getElementById('prev-father-scope')) {
        document.getElementById('prev-father-scope').textContent = document.getElementById('input-father').value;
    }
    if (document.getElementById('input-gst') && document.getElementById('prev-gst-scope')) {
        document.getElementById('prev-gst-scope').textContent = document.getElementById('input-gst').value;
    }
    if (document.getElementById('input-mobile') && document.getElementById('prev-mobile-scope')) {
        const val = document.getElementById('input-mobile').value;
        document.getElementById('prev-mobile-scope').textContent = val ? `+91 ${val}` : '';
    }
    if (document.getElementById('input-email') && document.getElementById('prev-email-scope')) {
        document.getElementById('prev-email-scope').textContent = document.getElementById('input-email').value;
    }
    if (document.getElementById('input-perm-addr') && document.getElementById('prev-perm-addr-scope')) {
        document.getElementById('prev-perm-addr-scope').textContent = document.getElementById('input-perm-addr').value;
    }
    if (document.getElementById('input-site-addr') && document.getElementById('prev-site-addr-scope')) {
        document.getElementById('prev-site-addr-scope').textContent = document.getElementById('input-site-addr').value;
    }

    // Also sync to Tab 3 (Fees)
    syncToFeesPreview();
    syncToPaymentPreview();
}

function syncToFeesPreview() {
    // Sync all fields from Tab 1 to Tab 3 preview
    const ref = document.getElementById('input-ref');
    if (ref && document.getElementById('prev-ref-fees')) {
        document.getElementById('prev-ref-fees').textContent = ref.value;
    }

    // Date
    const dateInput = document.getElementById('input-date');
    if (dateInput && dateInput.value && document.getElementById('prev-date-fees')) {
        const d = new Date(dateInput.value);
        const day = d.getDate();
        const month = d.toLocaleString('default', { month: 'long' });
        const year = d.getFullYear();

        let suffix = 'th';
        if (day === 1 || day === 21 || day === 31) suffix = 'st';
        else if (day === 2 || day === 22) suffix = 'nd';
        else if (day === 3 || day === 23) suffix = 'rd';

        const dayStr = day < 10 ? '0' + day : day;
        document.getElementById('prev-date-fees').textContent = `${dayStr}${suffix} ${month}, ${year}`;
    }

    // Client info
    if (document.getElementById('input-client') && document.getElementById('prev-client-fees')) {
        document.getElementById('prev-client-fees').textContent = document.getElementById('input-client').value;
    }
    if (document.getElementById('input-father') && document.getElementById('prev-father-fees')) {
        document.getElementById('prev-father-fees').textContent = document.getElementById('input-father').value;
    }
    if (document.getElementById('input-gst') && document.getElementById('prev-gst-fees')) {
        document.getElementById('prev-gst-fees').textContent = document.getElementById('input-gst').value;
    }
    if (document.getElementById('input-mobile') && document.getElementById('prev-mobile-fees')) {
        const val = document.getElementById('input-mobile').value;
        document.getElementById('prev-mobile-fees').textContent = val ? `+91 ${val}` : '';
    }
    if (document.getElementById('input-email') && document.getElementById('prev-email-fees')) {
        document.getElementById('prev-email-fees').textContent = document.getElementById('input-email').value;
    }
    if (document.getElementById('input-perm-addr') && document.getElementById('prev-perm-addr-fees')) {
        document.getElementById('prev-perm-addr-fees').textContent = document.getElementById('input-perm-addr').value;
    }
    if (document.getElementById('input-site-addr') && document.getElementById('prev-site-addr-fees')) {
        document.getElementById('prev-site-addr-fees').textContent = document.getElementById('input-site-addr').value;
    }
    if (document.getElementById('input-subject') && document.getElementById('prev-subject-fees')) {
        const subj = document.getElementById('input-subject').value;
        document.getElementById('prev-subject-fees').textContent = subj ? subj : 'Quotation for Architectural Services';
    }
    if (document.getElementById('input-project') && document.getElementById('prev-project-fees')) {
        document.getElementById('prev-project-fees').textContent = document.getElementById('input-project').value;
    }
    if (document.getElementById('input-scope') && document.getElementById('prev-scope-fees')) {
        document.getElementById('prev-scope-fees').textContent = document.getElementById('input-scope').value;
    }
}



function syncToPaymentPreview() {
    // Sync all fields from Tab 1 to Tab 4 preview
    const ref = document.getElementById('input-ref');
    if (ref && document.getElementById('prev-ref-payment')) {
        document.getElementById('prev-ref-payment').textContent = ref.value;
    }

    // Date
    const dateInput = document.getElementById('input-date');
    if (dateInput && dateInput.value && document.getElementById('prev-date-payment')) {
        const d = new Date(dateInput.value);
        const day = d.getDate();
        const month = d.toLocaleString('default', { month: 'long' });
        const year = d.getFullYear();

        let suffix = 'th';
        if (day === 1 || day === 21 || day === 31) suffix = 'st';
        else if (day === 2 || day === 22) suffix = 'nd';
        else if (day === 3 || day === 23) suffix = 'rd';

        const dayStr = day < 10 ? '0' + day : day;
        document.getElementById('prev-date-payment').textContent = `${dayStr}${suffix} ${month}, ${year}`;
    }

    // Client info
    if (document.getElementById('input-client') && document.getElementById('prev-client-payment')) {
        document.getElementById('prev-client-payment').textContent = document.getElementById('input-client').value;
    }
    if (document.getElementById('input-father') && document.getElementById('prev-father-payment')) {
        document.getElementById('prev-father-payment').textContent = document.getElementById('input-father').value;
    }
    if (document.getElementById('input-gst') && document.getElementById('prev-gst-payment')) {
        document.getElementById('prev-gst-payment').textContent = document.getElementById('input-gst').value;
    }
    if (document.getElementById('input-mobile') && document.getElementById('prev-mobile-payment')) {
        const val = document.getElementById('input-mobile').value;
        document.getElementById('prev-mobile-payment').textContent = val ? `+91 ${val}` : '';
    }
    if (document.getElementById('input-email') && document.getElementById('prev-email-payment')) {
        document.getElementById('prev-email-payment').textContent = document.getElementById('input-email').value;
    }
    if (document.getElementById('input-perm-addr') && document.getElementById('prev-perm-addr-payment')) {
        document.getElementById('prev-perm-addr-payment').textContent = document.getElementById('input-perm-addr').value;
    }
    if (document.getElementById('input-site-addr') && document.getElementById('prev-site-addr-payment')) {
        document.getElementById('prev-site-addr-payment').textContent = document.getElementById('input-site-addr').value;
    }
    if (document.getElementById('input-subject') && document.getElementById('prev-subject-payment')) {
        const subj = document.getElementById('input-subject').value;
        document.getElementById('prev-subject-payment').textContent = subj ? subj : 'Quotation for Architectural Services';
    }
    if (document.getElementById('input-project') && document.getElementById('prev-project-payment')) {
        document.getElementById('prev-project-payment').textContent = document.getElementById('input-project').value;
    }
    if (document.getElementById('input-scope') && document.getElementById('prev-scope-payment')) {
        document.getElementById('prev-scope-payment').textContent = document.getElementById('input-scope').value;
    }

    // Copy Services from Tab 2 to Tab 4
    const servicesList = document.getElementById('services-list-scope');
    const servicesListPayment = document.getElementById('services-list-payment');
    const scopeSectionPayment = document.getElementById('scope-section-payment');

    if (servicesList && servicesListPayment && scopeSectionPayment) {
        servicesListPayment.innerHTML = servicesList.innerHTML;
        // Show/hide based on whether there's content
        if (servicesList.innerHTML.trim()) {
            scopeSectionPayment.style.display = 'block';
        } else {
            scopeSectionPayment.style.display = 'none';
        }
    }

    // Copy Fees content from Tab 3 to Tab 4
    const feesContent = document.getElementById('fees-content');
    const feesContentPayment = document.getElementById('fees-content-payment');

    if (feesContent && feesContentPayment) {
        feesContentPayment.innerHTML = feesContent.innerHTML;
    }

    // Copy Notes from Tab 3 to Tab 4
    const notesList = document.getElementById('preview-notes-list');
    const notesListPayment = document.getElementById('preview-notes-list-payment');
    const notesSectionPayment = document.getElementById('preview-notes-section-payment');

    if (notesList && notesListPayment && notesSectionPayment) {
        notesListPayment.innerHTML = notesList.innerHTML;
        // Show/hide based on whether there's content
        if (notesList.innerHTML.trim()) {
            notesSectionPayment.style.display = 'block';
        } else {
            notesSectionPayment.style.display = 'none';
        }
    }
}

function updatePreviewLabels() {
    const indBtn = document.getElementById('type-individual');
    if (!indBtn) return;

    // Check which is active. 
    // Note: setClientType toggles classes. Since we call this AFTER setClientType in onclick, we can trust the class.
    const isIndividual = indBtn.classList.contains('active');

    if (isIndividual) {
        document.getElementById('prev-lbl-client').textContent = 'Client:';
        document.getElementById('prev-lbl-father').textContent = "Father's Name:";
        // Update Tab 2 labels
        if (document.getElementById('prev-lbl-client-scope')) {
            document.getElementById('prev-lbl-client-scope').textContent = 'Client:';
        }
        if (document.getElementById('prev-lbl-father-scope')) {
            document.getElementById('prev-lbl-father-scope').textContent = "Father's Name:";
        }
        // Update Tab 3 labels
        if (document.getElementById('prev-lbl-client-fees')) {
            document.getElementById('prev-lbl-client-fees').textContent = 'Client:';
        }
        if (document.getElementById('prev-lbl-father-fees')) {
            document.getElementById('prev-lbl-father-fees').textContent = "Father's Name:";
        }
        // Update Tab 4 labels
        if (document.getElementById('prev-lbl-client-payment')) {
            document.getElementById('prev-lbl-client-payment').textContent = 'Client:';
        }
        if (document.getElementById('prev-lbl-father-payment')) {
            document.getElementById('prev-lbl-father-payment').textContent = "Father's Name:";
        }

        // Hide GST rows
        if (document.getElementById('prev-gst-row')) document.getElementById('prev-gst-row').style.display = 'none';
        if (document.getElementById('prev-gst-scope-row')) document.getElementById('prev-gst-scope-row').style.display = 'none';
        if (document.getElementById('prev-gst-fees-row')) document.getElementById('prev-gst-fees-row').style.display = 'none';
        if (document.getElementById('prev-gst-payment-row')) document.getElementById('prev-gst-payment-row').style.display = 'none';
    } else {
        document.getElementById('prev-lbl-client').textContent = 'Company Name:';
        document.getElementById('prev-lbl-father').textContent = "Auth. Representative:";
        // Update Tab 2 labels
        if (document.getElementById('prev-lbl-client-scope')) {
            document.getElementById('prev-lbl-client-scope').textContent = 'Company Name:';
        }
        if (document.getElementById('prev-lbl-father-scope')) {
            document.getElementById('prev-lbl-father-scope').textContent = "Auth. Representative:";
        }
        // Update Tab 3 labels
        if (document.getElementById('prev-lbl-client-fees')) {
            document.getElementById('prev-lbl-client-fees').textContent = 'Company Name:';
        }
        if (document.getElementById('prev-lbl-father-fees')) {
            document.getElementById('prev-lbl-father-fees').textContent = "Auth. Representative:";
        }
        // Update Tab 4 labels
        if (document.getElementById('prev-lbl-client-payment')) {
            document.getElementById('prev-lbl-client-payment').textContent = 'Company Name:';
        }
        if (document.getElementById('prev-lbl-father-payment')) {
            document.getElementById('prev-lbl-father-payment').textContent = "Auth. Representative:";
        }

        // Show GST rows
        if (document.getElementById('prev-gst-row')) document.getElementById('prev-gst-row').style.display = 'flex';
        if (document.getElementById('prev-gst-scope-row')) document.getElementById('prev-gst-scope-row').style.display = 'flex';
        if (document.getElementById('prev-gst-fees-row')) document.getElementById('prev-gst-fees-row').style.display = 'flex';
        if (document.getElementById('prev-gst-payment-row')) document.getElementById('prev-gst-payment-row').style.display = 'flex';
    }
}

// Initialize
(function () {
    const today = new Date().toISOString().split('T')[0];
    const dateInput = document.getElementById('input-date');
    if (dateInput) {
        dateInput.value = today;
        updatePreview();
    }
})();
// --- Notes Functionality ---
// ================= HELPER FUNCTIONS FOR FEES =================
function numberToWords(n) {
    if (n < 0) return false;
    const single_digit = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
    const double_digit = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
    const below_hundred = ['Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

    if (n === 0) return 'Zero';

    function translate(n) {
        let word = "";
        if (n < 10) {
            word = single_digit[n] + ' ';
        } else if (n < 20) {
            word = double_digit[n - 10] + ' ';
        } else if (n < 100) {
            let rem = translate(n % 10);
            word = below_hundred[(n - n % 10) / 10 - 2] + ' ' + rem;
        } else if (n < 1000) {
            word = single_digit[Math.trunc(n / 100)] + ' Hundred ' + translate(n % 100);
        } else if (n < 1000000) {
            word = translate(parseInt(n / 1000)).trim() + ' Thousand ' + translate(n % 1000);
        } else {
            word = translate(parseInt(n / 1000000)).trim() + ' Million ' + translate(n % 1000000);
        }
        return word;
    }
    return translate(n).trim();
}

function numberToWordsIndian(n) {
    if (n < 0) return false;

    function twoDigits(num) {
        const single = ['', 'One', 'Two', 'Three', 'Four', 'Five', 'Six', 'Seven', 'Eight', 'Nine'];
        const double = ['Ten', 'Eleven', 'Twelve', 'Thirteen', 'Fourteen', 'Fifteen', 'Sixteen', 'Seventeen', 'Eighteen', 'Nineteen'];
        const tens = ['', '', 'Twenty', 'Thirty', 'Forty', 'Fifty', 'Sixty', 'Seventy', 'Eighty', 'Ninety'];

        if (num < 10) return single[num];
        if (num < 20) return double[num - 10];
        return tens[Math.floor(num / 10)] + (num % 10 !== 0 ? ' ' + single[num % 10] : '');
    }

    function threeDigits(num) {
        if (num < 100) return twoDigits(num);
        return twoDigits(Math.floor(num / 100)) + ' Hundred' + (num % 100 !== 0 ? ' ' + twoDigits(num % 100) : '');
    }

    if (n === 0) return 'Zero';

    let words = '';

    if (Math.floor(n / 10000000) > 0) {
        words += threeDigits(Math.floor(n / 10000000)) + ' Crore ';
        n %= 10000000;
    }
    if (Math.floor(n / 100000) > 0) {
        words += threeDigits(Math.floor(n / 100000)) + ' Lakh ';
        n %= 100000;
    }
    if (Math.floor(n / 1000) > 0) {
        words += threeDigits(Math.floor(n / 1000)) + ' Thousand ';
        n %= 1000;
    }
    if (n > 0) {
        words += threeDigits(n);
    }

    return words.trim();
}

function updateFeesPreview() {
    const totalText = document.getElementById('summary-total').textContent || '0';
    let cleanString = totalText.replace(/[^0-9.]/g, '');
    let priceNum = Math.floor(parseFloat(cleanString));
    if (isNaN(priceNum)) priceNum = 0;
    const priceFormatted = priceNum.toLocaleString('en-IN');
    const priceWords = numberToWordsIndian(priceNum);

    const planSelect = document.getElementById('plan-select');
    let planName = "2500";

    if (planSelect && planSelect.selectedIndex >= 0) {
        const selectedText = planSelect.options[planSelect.selectedIndex].text;
        const lowerText = selectedText.toLowerCase();

        if (lowerText.includes("upto")) {
            const match = lowerText.match(/upto\s+(\d+)/);
            if (match) {
                planName = `${match[1]}`;
            }
        } else if (lowerText.includes("between")) {
            const match = selectedText.match(/Between\s+(.+)/i);
            // Extract the upper limit from "X to Y sqft"
            if (match) {
                const rangePart = match[1].replace(/sqft/i, '').trim();
                // Check if it has "to"
                if (rangePart.includes('to')) {
                    const parts = rangePart.split('to');
                    if (parts.length > 1) {
                        planName = parts[1].trim();
                    } else {
                        planName = rangePart;
                    }
                } else {
                    planName = rangePart;
                }
            }
        }
    }

    const accountTypeEl = document.getElementById('accountTypeInput');
    const accountType = accountTypeEl ? accountTypeEl.value : 'saving';

    let accountHtml = '';
    if (accountType === 'saving') {
        accountHtml = `
                    <table style="border: none; width: auto;">
                        <tr><td style="padding: 2px 10px 2px 0; font-weight: 700;">Account Holder Name:</td><td>Prabhat Arya</td></tr>
                        <tr><td style="padding: 2px 10px 2px 0; font-weight: 700;">Account Number:</td><td>03101614505</td></tr>
                        <tr><td style="padding: 2px 10px 2px 0; font-weight: 700;">IFSC Code:</td><td>ICIC0000031</td></tr>
                        <tr><td style="padding: 2px 10px 2px 0; font-weight: 700;">Bank Name:</td><td>ICICI Bank, Sector 18 Noida, Branch.</td></tr>
                        <tr><td style="padding: 2px 10px 2px 0; font-weight: 700;">GPay Number:</td><td>9958600397</td></tr>
                    </table>
                `;
    } else {
        accountHtml = `
                    <table style="border: none; width: auto;">
                        <tr><td style="padding: 2px 10px 2px 0; font-weight: 700;">Account Name:</td><td>M/S Arya Enterprises</td></tr>
                        <tr><td style="padding: 2px 10px 2px 0; font-weight: 700;">Account Number:</td><td>013663400003010</td></tr>
                        <tr><td style="padding: 2px 10px 2px 0; font-weight: 700;">IFSC Code:</td><td>YESB0000136</td></tr>
                        <tr><td style="padding: 2px 10px 2px 0; font-weight: 700;">Branch:</td><td>Cannaught Place, Delhi</td></tr>
                    </table>
                `;
    }

    const feesContent = document.getElementById('fees-content');

    // Discount Logic
    const applyDiscountEl = document.getElementById('apply-discount');
    const discountInputsEl = document.getElementById('discount-inputs');
    const discountPriceEl = document.getElementById('discount-price');
    const finalFeeEl = document.getElementById('final-fee');

    let discountHtml = '';
    let finalFeeFormatted = '';
    let finalFeeWords = '';

    if (applyDiscountEl && applyDiscountEl.checked) {
        if (discountInputsEl) discountInputsEl.style.display = 'grid';

        const discountVal = parseFloat(discountPriceEl.value) || 0;
        let finalFeeNum = priceNum - discountVal;
        if (finalFeeNum < 0) finalFeeNum = 0;

        // Auto-update Final Fee input if not currently being edited by user
        if (document.activeElement !== finalFeeEl) {
            finalFeeEl.value = finalFeeNum;
        } else {
            // Use manual value if user is typing in the Final Fee box
            finalFeeNum = parseFloat(finalFeeEl.value) || 0;
        }

        const discountFormatted = discountVal.toLocaleString('en-IN');
        finalFeeFormatted = finalFeeNum.toLocaleString('en-IN');
        finalFeeWords = numberToWordsIndian(finalFeeNum);

        // Start of table structure with headers
        const tableHeader = `
                    <div style="margin-top: 10px; margin-bottom: 5px; margin-left: 25px;">
                        <table style="width: 100%; border-collapse: collapse; border: 1px solid #777;">
                            <thead>
                                <tr style="border-bottom: 1px solid #777;">
                                    <th style="text-align: left; padding: 5px 10px; font-weight: 700;">Particulars</th>
                                    <th style="text-align: right; padding: 5px 10px; font-weight: 700;">Amount (₹)</th>
                                </tr>
                            </thead>
                            <tbody>
                `;

        // Row 1: Architectural Consultancy Fees
        const row1 = `
                                <tr style="border-bottom: 1px solid #eee;">
                                    <td style="padding: 5px 10px; font-weight: 600;">Architectural Consultancy Fees</td>
                                    <td style="text-align: right; padding: 5px 10px; font-weight: 600;">${priceFormatted}/-</td>
                                </tr>
                `;

        // Row 2: Less: Discount
        const row2 = `
                                <tr style="border-bottom: 1px solid #777;">
                                    <td style="padding: 5px 10px; font-weight: 600;">Less: Discount</td>
                                    <td style="text-align: right; padding: 5px 10px; font-weight: 600;">${discountFormatted}/-</td>
                                </tr>
                `;

        // Row 3: Grand Total Consultancy Fees
        const row3 = `
                                <tr>
                                    <td style="padding: 5px 10px; font-weight: 700;">Grand Total Consultancy Fees</td>
                                    <td style="text-align: right; padding: 5px 10px; font-weight: 700;">${finalFeeFormatted}/-</td>
                                </tr>
                            </tbody>
                        </table>
                `;

        // Amount in Words below table
        const amountInWords = `
                        <div style="margin-top: 5px; font-weight: 700; font-style: italic;">
                            Amount in Words: Rupees ${finalFeeWords} Only
                        </div>
                    </div>
                `;

        discountHtml = tableHeader + row1 + row2 + row3 + amountInWords;

    } else {
        if (discountInputsEl) discountInputsEl.style.display = 'none';
    }

    if (feesContent) {
        if (applyDiscountEl && applyDiscountEl.checked) {
            // Table layout when discount is applied
            feesContent.innerHTML = `
                        <div style="margin-bottom: 2px; text-align: justify; display: flex;">
                            <div style="min-width: 25px;">1.</div>
                            <div style="font-weight: 700;">Consultancy fees shall be charged over the above-mentioned design area equal to or less than ${planName} Sq.ft @ Rs. ${finalFeeFormatted}/- (Rupees ${finalFeeWords} Only).</div>
                        </div>
                        ${discountHtml}
                        <div style="margin-bottom: 2px; text-align: justify; display: flex;">
                            <div style="min-width: 25px;">2.</div>
                            <div>GST shall be applicable as per Govt. Norms excluded in Consultancy Fees.</div>
                        </div>
                        <div style="margin-bottom: 2px; text-align: justify; display: flex;">
                            <div style="min-width: 25px;">3.</div>
                            <div>Kindly Refer to the Accounts Detail:-</div>
                        </div>
                        <div style="margin-left: 25px; margin-top: 4px;">
                            ${accountHtml}
                        </div>
                    `;
        } else {
            // Original layout when no discount
            feesContent.innerHTML = `
                        <div style="margin-bottom: 2px; text-align: justify; display: flex;">
                            <div style="min-width: 25px;">1.</div>
                            <div style="font-weight: 700;">Consultancy fees shall be charged over the above-mentioned design area equal to or less than ${planName} Sq.ft @ Rs. ${priceFormatted}/- (Rupees ${priceWords} Only).</div>
                        </div>
                        <div style="margin-bottom: 2px; text-align: justify; display: flex;">
                            <div style="min-width: 25px;">2.</div>
                            <div>GST shall be applicable as per Govt. Norms excluded in Consultancy Fees.</div>
                        </div>
                        <div style="margin-bottom: 2px; text-align: justify; display: flex;">
                            <div style="min-width: 25px;">3.</div>
                            <div>Kindly Refer to the Accounts Detail:-</div>
                        </div>
                        <div style="margin-left: 25px; margin-top: 4px;">
                            ${accountHtml}
                        </div>
                    `;
        }
    }
}

// Add Logic to call this on Plan Change
const planSelectEl = document.getElementById('plan-select');
if (planSelectEl) {
    planSelectEl.addEventListener('change', function () {
        // Wait for iframe to update logic then update fees
        setTimeout(updateFeesPreview, 500);
    });
}

function setupNotesLogic() {
    const noteGroups = document.querySelectorAll('.note-group');
    const previewSection = document.getElementById('preview-notes-section');
    const previewList = document.getElementById('preview-notes-list');

    function updateNotesPreview() {
        let selectedNotesHTML = '';
        let count = 1;
        let hasSelection = false;

        noteGroups.forEach(group => {
            const checkbox = group.querySelector('.note-checkbox');
            const textarea = group.querySelector('.note-text');

            if (checkbox && checkbox.checked && textarea) {
                hasSelection = true;
                selectedNotesHTML += `
                        <div style="display: flex; margin-bottom: 0px;">
                            <strong style="min-width: 25px; flex-shrink: 0; font-size: 11.5pt;">${count}.</strong>
                            <span style="text-align: justify; font-size: 11.5pt; font-style: italic;">${textarea.value}</span>
                        </div>
                    `;
                count++;
            }
        });

        if (hasSelection) {
            previewList.innerHTML = selectedNotesHTML;
            previewSection.style.display = 'block';
        } else {
            previewSection.style.display = 'none';
        }
    }

    // Add event listeners to all checkboxes and textareas
    noteGroups.forEach(group => {
        const checkbox = group.querySelector('.note-checkbox');
        const textarea = group.querySelector('.note-text');

        if (checkbox) {
            checkbox.addEventListener('change', updateNotesPreview);
            // Initialize check
            if (checkbox.checked) updateNotesPreview();
        }
        if (textarea) {
            textarea.addEventListener('input', updateNotesPreview);
        }
    });

    // Initial Call to render default checked notes
    updateNotesPreview();
}

// Initialize Notes Logic
setupNotesLogic();

// Account Selection Logic (Left Panel Display)
function setAccountType(type) {
    const savingBtn = document.getElementById('acc-saving');
    const currentBtn = document.getElementById('acc-current');
    const input = document.getElementById('accountTypeInput');

    if (type === 'saving') {
        savingBtn.classList.add('active');
        currentBtn.classList.remove('active');
        input.value = 'saving';
    } else {
        currentBtn.classList.add('active');
        savingBtn.classList.remove('active');
        input.value = 'current';
    }
    updateAccountDetailsLeft();
    updateFeesPreview(); // Sync with preview
}

function updateAccountDetailsLeft() {
    const accountType = document.getElementById('accountTypeInput').value;
    const displayContainer = document.getElementById('account-details-left');

    let content = '';

    if (accountType === 'saving') {
        content = `
                    <div style="display:grid; grid-template-columns: 140px 1fr; gap: 5px;">
                        <span style="font-weight:600;">Account Holder Name:</span> <span>Prabhat Arya</span>
                        <span style="font-weight:600;">Account Number:</span> <span>03101614505</span>
                        <span style="font-weight:600;">IFSC Code:</span> <span>ICIC0000031</span>
                        <span style="font-weight:600;">Bank Name:</span> <span>ICICI Bank, Sector 18 Noida, Branch.</span>
                        <span style="font-weight:600;">GPay Number:</span> <span>9958600397</span>
                    </div>
                `;
    } else {
        content = `
                    <div style="display:grid; grid-template-columns: 140px 1fr; gap: 5px;">
                        <span style="font-weight:600;">Account Name:</span> <span>M/S Arya Enterprises</span>
                        <span style="font-weight:600;">Account Number:</span> <span>013663400003010</span>
                        <span style="font-weight:600;">IFSC Code:</span> <span>YESB0000136</span>
                        <span style="font-weight:600;">Branch:</span> <span>Cannaught Place, Delhi</span>
                    </div>
                `;
    }

    displayContainer.innerHTML = content;
}

// Initialize Account Details
updateAccountDetailsLeft();

// ================= RESIZABLE COLUMNS LOGIC =================

(function initializeColumnResize() {
    const container = document.getElementById('payment-stages-container');
    const leftCol = document.getElementById('payment-left-col');
    const middleCol = document.getElementById('payment-middle-col');
    const previewCol = document.getElementById('payment-preview-col');
    const divider1 = document.getElementById('divider-1');
    const divider2 = document.getElementById('divider-2');

    if (!container || !divider1 || !divider2) return;

    // Load saved column widths from localStorage
    const savedLeftWidth = localStorage.getItem('paymentLeftColWidth');
    const savedMiddleWidth = localStorage.getItem('paymentMiddleColWidth');
    const savedPreviewWidth = localStorage.getItem('paymentPreviewColWidth');

    if (savedLeftWidth) leftCol.style.flex = savedLeftWidth;
    if (savedMiddleWidth) middleCol.style.flex = savedMiddleWidth;
    if (savedPreviewWidth) previewCol.style.flex = savedPreviewWidth;

    let isResizing = false;
    let currentDivider = null;
    let startX = 0;
    let startLeftFlex = 1;
    let startRightFlex = 1;

    function getFlexValue(element) {
        const flex = window.getComputedStyle(element).flex;
        if (flex === 'none') return 1;
        const match = flex.match(/^(\d+(\.\d+)?)\s+/);
        return match ? parseFloat(match[1]) : 1;
    }

    function startResize(e, divider, isFirst) {
        isResizing = true;
        currentDivider = divider;
        startX = e.clientX;

        if (isFirst) {
            startLeftFlex = getFlexValue(leftCol);
            startRightFlex = getFlexValue(middleCol);
        } else {
            startLeftFlex = getFlexValue(middleCol);
            startRightFlex = getFlexValue(previewCol);
        }

        divider.classList.add('dragging');
        document.body.style.cursor = 'col-resize';
        document.body.style.userSelect = 'none';
    }

    function doResize(e) {
        if (!isResizing || !currentDivider) return;

        const delta = e.clientX - startX;
        const containerWidth = container.offsetWidth;
        const deltaFlex = (delta / containerWidth) * 4; // Adjust sensitivity

        if (currentDivider === divider1) {
            const newLeftFlex = Math.max(0.5, startLeftFlex + deltaFlex);
            const newMiddleFlex = Math.max(0.5, startRightFlex - deltaFlex);
            leftCol.style.flex = newLeftFlex;
            middleCol.style.flex = newMiddleFlex;
        } else {
            const newMiddleFlex = Math.max(0.5, startLeftFlex + deltaFlex);
            const newPreviewFlex = Math.max(0.5, startRightFlex - deltaFlex);
            middleCol.style.flex = newMiddleFlex;
            previewCol.style.flex = newPreviewFlex;
        }
    }

    function stopResize() {
        if (!isResizing) return;
        isResizing = false;
        currentDivider?.classList.remove('dragging');
        document.body.style.cursor = 'default';
        document.body.style.userSelect = 'auto';

        // Save column widths to localStorage
        localStorage.setItem('paymentLeftColWidth', leftCol.style.flex || '1');
        localStorage.setItem('paymentMiddleColWidth', middleCol.style.flex || '1');
        localStorage.setItem('paymentPreviewColWidth', previewCol.style.flex || '1.2');
    }

    // Event listeners for divider 1
    divider1.addEventListener('mousedown', (e) => startResize(e, divider1, true));

    // Event listeners for divider 2
    divider2.addEventListener('mousedown', (e) => startResize(e, divider2, false));

    // Global mouse move and up handlers
    document.addEventListener('mousemove', doResize);
    document.addEventListener('mouseup', stopResize);

    // Handle tab switch to reinitialize if needed
    const originalSwitchTab = window.switchTab;
    window.switchTab = function (tabId) {
        originalSwitchTab(tabId);
        if (tabId === 'payment-stages') {
            // Reattach listeners if needed
            setTimeout(() => {
                divider1.addEventListener('mousedown', (e) => startResize(e, divider1, true));
                divider2.addEventListener('mousedown', (e) => startResize(e, divider2, false));
            }, 100);
        }
    };
})();

// ================= DRAG AND DROP DRAWINGS LIST =================

// Store for dropped conditions
let drawingsList = [];
let drawingCounter = 1;

// Make condition tiles draggable
function makeConditionTileDraggable(tile) {
    if (!tile) return;

    // Skip if already made draggable
    if (tile.getAttribute('data-draggable-init') === 'true') return;

    tile.setAttribute('draggable', 'true');
    tile.setAttribute('data-draggable-init', 'true');

    tile.addEventListener('dragstart', function (e) {
        const text = this.querySelector('.condition-tile-text')?.textContent || this.textContent;
        const stageNum = this.closest('.payment-stage-item')?.getAttribute('data-stage') || '1';

        e.dataTransfer.effectAllowed = 'all';
        e.dataTransfer.setData('text/plain', text);
        e.dataTransfer.setData('stageNumber', stageNum);

        this.classList.add('dragging');
    });

    tile.addEventListener('dragend', function (e) {
        this.classList.remove('dragging');
    });
}

// Initialize drop zone 
function initializeDropZone() {
    const dropZoneWrapper = document.getElementById('payment-drawings-content');
    if (dropZoneWrapper) {
        // Strip global overlapping listeners
        const newWrapper = dropZoneWrapper.cloneNode(true);
        dropZoneWrapper.parentNode.replaceChild(newWrapper, dropZoneWrapper);
    }
    renderDrawingsList();
    updateDrawingsTablePreview();
}

// Add drawing to the list
function addDrawingToList(description, stageNumber) {
    const drawing = {
        id: Date.now() + Math.random(),
        number: drawingCounter++,
        description: description,
        stage: stageNumber,
        timestamp: new Date().toLocaleString()
    };
    drawingsList.push(drawing);
    renderDrawingsList();
    updateDrawingsTablePreview();
}

// Remove drawing from list
function removeDrawingFromList(id) {
    drawingsList = drawingsList.filter(item => item.id != id);
    if (drawingsList.length === 0) {
        drawingCounter = 1;
    } else {
        drawingsList.forEach((item, index) => {
            item.number = index + 1;
        });
    }
    renderDrawingsList();
    updateDrawingsTablePreview();
}

// Drag handlers for reordering drawings
let draggedDrawing = null;

function handleDrawingDragStart(e) {
    draggedDrawing = this;
    this.style.opacity = '0.4';
    e.dataTransfer.effectAllowed = 'move';
    e.dataTransfer.setData('drawingId', this.getAttribute('data-id'));
}

function handleDrawingDragEnd(e) {
    this.style.opacity = '1';
    draggedDrawing = null;
}

// Reordering helper
function getDragAfterElement(container, y) {
    const draggableElements = [...container.querySelectorAll('.drawing-item:not([style*="opacity: 0.4"]):not(.static-stage-item):not(.static-stage1-item)')];
    return draggableElements.reduce((closest, child) => {
        const box = child.getBoundingClientRect();
        const offset = y - box.top - box.height / 2;
        if (offset < 0 && offset > closest.offset) {
            return { offset: offset, element: child };
        } else {
            return closest;
        }
    }, { offset: Number.NEGATIVE_INFINITY }).element;
}

// Render drawings list
function renderDrawingsList() {
    const container = document.getElementById('drawings-list-container');
    if (!container) return;

    const activeStages = document.querySelectorAll('.payment-stage-item');
    if (activeStages.length === 0) {
        container.innerHTML = `
            <div style="text-align: center; color: var(--text-secondary); padding: 2rem;">
                <p>No stages available. Please add a stage first.</p>
            </div>
        `;
        return;
    }

    // Prune invalid stages
    const activeStageIds = Array.from(activeStages).map(el => el.getAttribute('data-stage'));
    drawingsList = drawingsList.filter(d => activeStageIds.includes(d.stage.toString()));

    let html = '';

    const lastStageNum = activeStageIds.length > 0 ? activeStageIds[activeStageIds.length - 1] : null;

    activeStages.forEach(stageEl => {
        const stageNum = stageEl.getAttribute('data-stage');
        const descInput = document.getElementById('stage-' + stageNum + '-desc');
        const stageName = descInput && descInput.value ? descInput.value : 'Stage ' + stageNum;

        const stageDrawings = drawingsList.filter(d => d.stage == stageNum);

        html += `
            <div class="stage-drop-zone-wrapper" style="margin-bottom: 20px; background: white; border-radius: var(--radius-md); box-shadow: var(--shadow-sm); border: 1px solid var(--border-color); overflow: hidden;">
                <div style="background: #f8fafc; padding: 12px 16px; border-bottom: 1px solid var(--border-color); display: flex; justify-content: space-between; align-items: center;">
                    <h4 style="margin: 0; color: var(--text-primary); font-size: 0.95rem; font-weight: 600;">Stage ${stageNum}: <span class="stage-title-text" data-stage-id="${stageNum}" style="font-weight: 500; color: var(--text-secondary);">${stageName}</span></h4>
                    <span style="background: #e2e8f0; color: #475569; padding: 2px 8px; border-radius: 12px; font-size: 0.75rem; font-weight: 600;">${stageDrawings.length} Drawings</span>
                </div>
                <div class="stage-drawings-container" data-stage-id="${stageNum}" style="padding: 12px; min-height: 80px; transition: background-color 0.2s;">
        `;

        // 1. Render actual dropped drawings FIRST
        if (stageDrawings.length > 0) {
            stageDrawings.forEach(drawing => {
                const isHeader = drawing.description.trim().endsWith(':');
                const headerStyle = isHeader ? 'background: #e2e8f0; border: none; font-weight: 700; color: #1e293b;' : 'background: white; border: 1px solid #cbd5e1;';

                html += `
                    <div class="drawing-item" data-id="${drawing.id}" draggable="true" style="${headerStyle} border-radius: 6px; padding: 10px 12px; margin-bottom: 8px; display: flex; align-items: center; gap: 12px; cursor: grab; transition: all 0.2s; box-shadow: 0 1px 2px rgba(0,0,0,0.05);">
                        <div style="color: #94a3b8; font-size: 1.2rem; line-height: 1; margin-top: -4px; cursor: grab;">⋮⋮</div>
                        <div class="drawing-content" style="flex: 1; font-size: 0.9rem; line-height: 1.4; word-break: break-word;">
                            ${drawing.description}
                        </div>
                        <button type="button" class="drawing-remove" data-id="${drawing.id}" style="background: #fee2e2; color: #ef4444; border: none; border-radius: 4px; padding: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s;" title="Remove">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"></path></svg>
                        </button>
                    </div>
                `;
            });
        }

        // 2. Render static conditions LAST
        if (stageNum === '1' || stageNum === lastStageNum) {
            const condInput = document.getElementById('stage-' + stageNum + '-conditions');
            const defaultCond = stageNum === '1' ? 'Advance' : 'Deliverables';
            const conditions = condInput && condInput.value ? condInput.value.split('\n').filter(c => c.trim()) : [defaultCond];

            conditions.forEach((c, index) => {
                const safeText = c.trim().replace(/</g, "&lt;").replace(/>/g, "&gt;");
                html += `
                    <div class="drawing-item static-stage-item" draggable="true" ondragstart="event.preventDefault()" style="background: white; border: 1px solid #cbd5e1; border-radius: 6px; padding: 10px 12px; margin-bottom: 8px; display: flex; align-items: center; gap: 12px; transition: all 0.2s; box-shadow: 0 1px 2px rgba(0,0,0,0.05); cursor: grab;">
                        <div style="color: #94a3b8; font-size: 1.2rem; line-height: 1; margin-top: -4px;">⋮⋮</div>
                        <div class="drawing-content" style="flex: 1; font-size: 0.9rem; color: #334155; line-height: 1.4; word-break: break-word;">
                            ${safeText}
                        </div>
                        <button type="button" class="static-drawing-remove" data-stage="${stageNum}" data-index="${index}" style="background: #fee2e2; color: #ef4444; border: none; border-radius: 4px; padding: 6px; cursor: pointer; display: flex; align-items: center; justify-content: center; transition: all 0.2s;" title="Remove">
                            <svg width="14" height="14" viewBox="0 0 24 24" fill="none" stroke="currentColor" stroke-width="2.5" stroke-linecap="round" stroke-linejoin="round"><path d="M18 6L6 18M6 6l12 12"></path></svg>
                        </button>
                    </div>
                `;
            });
        }

        if (stageDrawings.length === 0 && stageNum !== '1' && stageNum !== lastStageNum) {
            html += `
                <div class="empty-stage-placeholder" style="border: 2px dashed #cbd5e1; border-radius: 6px; padding: 20px; text-align: center; color: #94a3b8; font-size: 0.85rem; background: #f8fafc; pointer-events: none;">
                    Drag & Drop conditions here
                </div>
            `;
        }

        html += `
                </div>
            </div>
        `;
    });

    container.innerHTML = html;

    // Attach event listeners for dynamic drawings
    container.querySelectorAll('.drawing-remove:not(.static-drawing-remove)').forEach(btn => {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            removeDrawingFromList(this.getAttribute('data-id'));
        });
    });

    // Attach event listeners for static condition removal
    container.querySelectorAll('.static-drawing-remove').forEach(btn => {
        btn.addEventListener('click', function (e) {
            e.stopPropagation();
            const stageNum = this.getAttribute('data-stage');
            const indexToRemove = parseInt(this.getAttribute('data-index'));

            const condInput = document.getElementById('stage-' + stageNum + '-conditions');
            if (condInput) {
                let lines = condInput.value.split('\n').filter(c => c.trim() !== '');
                if (indexToRemove >= 0 && indexToRemove < lines.length) {
                    lines.splice(indexToRemove, 1);
                    condInput.value = lines.join('\n');
                    // Dispatch input event so live preview catches up seamlessly
                    condInput.dispatchEvent(new Event('input', { bubbles: true }));
                }
            }
        });
    });

    container.querySelectorAll('.drawing-item').forEach(item => {
        item.addEventListener('dragstart', handleDrawingDragStart);
        item.addEventListener('dragend', handleDrawingDragEnd);
    });

    container.querySelectorAll('.stage-drawings-container').forEach(zone => {
        zone.addEventListener('dragover', function (e) {
            e.preventDefault();
            e.dataTransfer.dropEffect = 'move';
            this.style.backgroundColor = '#f1f5f9';

            if (draggedDrawing) {
                const afterElement = getDragAfterElement(this, e.clientY);
                const placeholder = this.querySelector('.empty-stage-placeholder');
                if (placeholder) placeholder.remove();

                if (afterElement == null) {
                    this.appendChild(draggedDrawing);
                } else {
                    this.insertBefore(draggedDrawing, afterElement);
                }
            }
        });

        zone.addEventListener('dragleave', function (e) {
            this.style.backgroundColor = '';
        });

        zone.addEventListener('drop', function (e) {
            e.preventDefault();
            e.stopPropagation();
            this.style.backgroundColor = '';

            const targetStageId = this.getAttribute('data-stage-id');
            const conditionText = e.dataTransfer.getData('text/plain');
            const draggedId = e.dataTransfer.getData('drawingId');

            if (draggedId) {
                const currentItems = Array.from(this.querySelectorAll('.drawing-item'));
                const newOrderIds = currentItems.map(el => el.getAttribute('data-id'));

                const drawingIndex = drawingsList.findIndex(d => d.id == draggedId);
                if (drawingIndex !== -1) {
                    drawingsList[drawingIndex].stage = targetStageId;

                    const nonTargetItems = drawingsList.filter(d => d.stage != targetStageId);
                    const targetItems = newOrderIds.map(id => drawingsList.find(d => d.id == id)).filter(Boolean);

                    drawingsList = [...nonTargetItems, ...targetItems];
                    drawingsList.forEach((d, idx) => d.number = idx + 1);

                    renderDrawingsList();
                    updateDrawingsTablePreview();
                }
            } else if (conditionText) {
                const newDrawingId = Date.now() + Math.random();
                const drawing = {
                    id: newDrawingId,
                    number: drawingCounter++,
                    description: conditionText,
                    stage: targetStageId,
                    timestamp: new Date().toLocaleString()
                };

                const afterElement = getDragAfterElement(this, e.clientY);
                let dropIndex = drawingsList.length;

                if (afterElement) {
                    const afterId = afterElement.getAttribute('data-id');
                    const afterIndex = drawingsList.findIndex(d => d.id == afterId);
                    if (afterIndex !== -1) dropIndex = afterIndex;
                }

                drawingsList.splice(dropIndex, 0, drawing);
                drawingsList.forEach((d, idx) => d.number = idx + 1);

                renderDrawingsList();
                updateDrawingsTablePreview();
            }
        });
    });

    // Visually denote used condition tiles globally 
    // Calculate total number of floor headers (ending with ':') to determine max allowed uses
    let headerCount = 0;
    document.querySelectorAll('textarea.auto-expand-textarea').forEach(ta => {
        if (!ta.value) return;
        ta.value.split('\n').forEach(line => {
            if (line.trim().endsWith(':')) headerCount++;
        });
    });
    const maxUses = Math.max(1, headerCount);

    // Track usage count for each dropped drawing
    const descriptionCounts = {};
    drawingsList.forEach(d => {
        const desc = d.description.trim();
        descriptionCounts[desc] = (descriptionCounts[desc] || 0) + 1;
    });

    document.querySelectorAll('.condition-tile').forEach(tile => {
        const textElement = tile.querySelector('.condition-tile-text');
        if (!textElement) return;

        const description = textElement.textContent.trim();

        // Skip header lines (which shouldn't necessarily be locked just because they were dropped)
        if (description.endsWith(':')) return;

        const useCount = descriptionCounts[description] || 0;

        if (useCount >= maxUses) {
            tile.style.opacity = '0.4';
            tile.style.pointerEvents = 'none';
            tile.setAttribute('draggable', 'false');
            tile.style.cursor = 'not-allowed';

            const handle = tile.querySelector('.condition-tile-drag-handle');
            if (handle) {
                handle.innerHTML = '✓';
                handle.style.color = '#10b981';
            }
        } else {
            tile.style.opacity = '1';
            tile.style.pointerEvents = 'auto';
            tile.setAttribute('draggable', 'true');
            tile.style.cursor = 'grab';

            const handle = tile.querySelector('.condition-tile-drag-handle');
            if (handle) {
                handle.innerHTML = '⋮⋮';
                handle.style.color = '';
            }
        }
    });
}

// Clear all drawings
function clearDrawingsList() {
    if (drawingsList.length === 0) {
        alert('Drawings list is already empty');
        return;
    }

    if (confirm('Are you sure you want to clear all drawings? This cannot be undone.')) {
        drawingsList = [];
        drawingCounter = 1;
        renderDrawingsList();
        updateDrawingsTablePreview();
    }
}

// Generate and update drawings table preview
function updateDrawingsTablePreview() {
    const previewSection = document.getElementById('payment-stages-content');
    if (!previewSection) return;

    const activeStages = document.querySelectorAll('.payment-stage-item');
    if (activeStages.length === 0) {
        previewSection.innerHTML = `
            <div style="text-align: center; color: var(--text-secondary); padding: 2rem;">
                <p>No stages available.</p>
            </div>
        `;
        return;
    }

    let tableHTML = `
        <table style="width: 100%; border-collapse: collapse; font-family: 'Times New Roman', Times, serif; font-size: 11pt; border: 1px solid #000; margin-top: 1rem;">
            <thead>
                <tr style="background-color: #f8fafc;">
                    <th style="width: 40px; border: 1px solid #000; text-align: center; padding: 8px; font-weight: bold;">S.No.</th>
                    <th style="width: 240px; border: 1px solid #000; text-align: left; padding: 8px; font-weight: bold;">Payment Stages</th>
                    <th style="width: 15px; border: 1px solid #000; text-align: center; padding: 8px; font-weight: bold;">-</th>
                    <th style="border: 1px solid #000; text-align: left; padding: 8px; font-weight: bold;">Particulars</th>
                </tr>
            </thead>
            <tbody>
    `;

    const activeStageIds = Array.from(activeStages).map(el => el.getAttribute('data-stage'));
    const lastStageNum = activeStageIds.length > 0 ? activeStageIds[activeStageIds.length - 1] : null;

    let serialNumber = 1;

    activeStages.forEach(stageEl => {
        const stageNum = stageEl.getAttribute('data-stage');
        const descInput = document.getElementById('stage-' + stageNum + '-desc');
        const amountInput = document.getElementById('stage-' + stageNum + '-amount');

        const desc = descInput ? descInput.value : '';
        const amount = amountInput ? amountInput.value : '';
        const formattedAmount = amount ? `(Rs. ${parseFloat(amount).toLocaleString('en-IN')}/-)` : '';
        const fullDesc = `${desc} ${formattedAmount}`.trim();

        const drawings = drawingsList.filter(d => d.stage == stageNum);
        const hasDrawings = drawings.length > 0;

        let effectiveDrawings = [];
        if (stageNum === '1' || stageNum === lastStageNum) {
            const val = document.getElementById('stage-' + stageNum + '-conditions')?.value;
            let staticConditions = [];
            if (val) {
                staticConditions = val.split('\n').filter(c => c.trim()).map(c => ({ description: c.trim() }));
            } else {
                staticConditions = [{ description: stageNum === '1' ? 'Advance' : 'Deliverables' }];
            }
            // Put dropped drawings BEFORE static conditions
            effectiveDrawings = hasDrawings ? drawings.concat(staticConditions) : staticConditions;
        } else {
            effectiveDrawings = drawings;
        }

        const effectiveRowSpan = effectiveDrawings.length > 0 ? effectiveDrawings.length : 1;
        const firstDrawingDesc = effectiveDrawings.length > 0 ? effectiveDrawings[0].description : '';
        const firstDrawingText = firstDrawingDesc.trim().endsWith(':') ? `<div style="font-weight: 700; margin-top: 4px; line-height: 1.2;">${firstDrawingDesc}</div>` : firstDrawingDesc;

        tableHTML += `
            <tr style="border-top: 1px solid #000;">
                <td rowspan="${effectiveRowSpan}" style="width: 40px; border: 1px solid #000; text-align: center; vertical-align: top; padding: 4px 8px;">${serialNumber}</td>
                <td rowspan="${effectiveRowSpan}" style="width: 240px; border: 1px solid #000; vertical-align: top; padding: 4px 8px;">${fullDesc}</td>
                <td style="width: 15px; border-right: 1px solid #000; text-align: center; vertical-align: top; padding: 4px 8px 0px 8px; line-height: 1.2;">-</td>
                <td style="vertical-align: top; padding: 4px 8px 0px 8px; line-height: 1.2;">${firstDrawingText}</td>
            </tr>
        `;

        for (let i = 1; i < effectiveRowSpan; i++) {
            const desc = effectiveDrawings[i].description;
            const descHtml = desc.trim().endsWith(':') ? `<div style="font-weight: 700; margin-top: 5px; line-height: 1.2;">${desc}</div>` : desc;

            tableHTML += `
                <tr>
                    <td style="width: 15px; border-right: 1px solid #000; text-align: center; vertical-align: top; padding: 0px 8px; line-height: 1.2;">-</td>
                    <td style="vertical-align: top; padding: 0px 8px; line-height: 1.2;">${descHtml}</td>
                </tr>
            `;
        }

        serialNumber++;
    });

    tableHTML += `
            </tbody>
        </table>
    `;

    previewSection.innerHTML = tableHTML;
}

// Override renderConditionsTiles to make tiles draggable
const originalRenderConditionsTiles = window.renderConditionsTiles;
window.renderConditionsTiles = function (stageNum) {
    // Call original function if it exists
    if (originalRenderConditionsTiles) {
        originalRenderConditionsTiles.call(this, stageNum);
    }

    // Make all condition tiles draggable
    const tiles = document.querySelectorAll('.payment-stage-item[data-stage="' + stageNum + '"] .condition-tile, .condition-tile');
    tiles.forEach(tile => {
        makeConditionTileDraggable(tile);
    });
};

// Initialize drag-drop when tab is switched
const originalSwitchTabForDragDrop = window.switchTab;
window.switchTab = function (tabId) {
    originalSwitchTabForDragDrop(tabId);

    if (tabId === 'payment-stages') {
        setTimeout(() => {
            initializeDropZone();
            // Make existing tiles draggable
            const tiles = document.querySelectorAll('.condition-tile');
            tiles.forEach(tile => {
                makeConditionTileDraggable(tile);
            });
        }, 100);
    }
};

// Initialize on page load
document.addEventListener('DOMContentLoaded', function () {
    setTimeout(() => {
        initializeDropZone();
    }, 500);
});

// Override updatePaymentStagesPreview to sync titles and auto-render on stage add/remove
const originalUpdatePaymentStagesPreview = window.updatePaymentStagesPreview;
window.updatePaymentStagesPreview = function () {
    if (originalUpdatePaymentStagesPreview) {
        originalUpdatePaymentStagesPreview.call(this);
    }

    if (typeof document !== 'undefined') {
        const activeStages = document.querySelectorAll('.payment-stage-item');
        const activeStageIds = Array.from(activeStages).map(el => el.getAttribute('data-stage'));
        let changed = false;

        const prunedDrawingsList = drawingsList.filter(d => activeStageIds.includes(d.stage.toString()));
        if (prunedDrawingsList.length !== drawingsList.length) {
            drawingsList = prunedDrawingsList;
            changed = true;
        }

        const currentZones = document.querySelectorAll('.stage-drop-zone-wrapper');
        if (currentZones.length !== activeStages.length || changed) {
            if (typeof renderDrawingsList === 'function') renderDrawingsList();
            if (typeof updateDrawingsTablePreview === 'function') updateDrawingsTablePreview();
            return;
        }

        activeStages.forEach(stageEl => {
            const stageNum = stageEl.getAttribute('data-stage');
            const descInput = document.getElementById('stage-' + stageNum + '-desc');
            const stageName = descInput && descInput.value ? descInput.value : 'Stage ' + stageNum;
            const titleSpan = document.querySelector(`.stage-title-text[data-stage-id="${stageNum}"]`);
            if (titleSpan) titleSpan.textContent = stageName;
        });
    }
};

// ================= PAYMENT STAGES LOGIC =================

function generateFinalPreview() {
    const finalContainer = document.getElementById('final-preview-container');
    if (!finalContainer) return;

    // Clear
    finalContainer.innerHTML = '';

    // Copy Tab 3 preview pages (which contains Page 1 & Page 2 of the quotation)
    const feesPages = document.querySelectorAll('#consultancy-fees .preview-section .unique-preview-paper');
    feesPages.forEach(p => finalContainer.appendChild(p.cloneNode(true)));

    // Get the Drawings preview table from Tab 4
    const tableHtml = document.getElementById('payment-stages-content')?.innerHTML || '';

    if (tableHtml) {
        // Try to append to the last existing page if possible (so it seamlessly sits under the fees)
        const drawnPages = finalContainer.querySelectorAll('.unique-preview-paper');
        const lastPage = drawnPages.length > 0 ? drawnPages[drawnPages.length - 1] : null;

        const paymentScheduleContent = `
            <div id="payment-schedule-section" style="margin-top: 25px;">
                <div style="font-weight: 700; font-size: 12.5pt; margin-bottom: 6px; text-decoration: underline;">
                    Payment Schedule:
                </div>
                ${tableHtml}
            </div>
        `;

        if (lastPage) {
            // Find the spacer and insert just before it
            const flexSpacer = lastPage.querySelector('div[style*="flex: 1"]');

            const insertContainer = document.createElement('div');
            insertContainer.innerHTML = paymentScheduleContent;

            if (flexSpacer) {
                lastPage.insertBefore(insertContainer, flexSpacer);
            } else {
                lastPage.appendChild(insertContainer);
            }
        } else {
            // Fallback: Create new Page for Payment Schedule
            const newPage = document.createElement('div');
            newPage.className = 'unique-preview-paper';
            newPage.style.marginTop = '30px';
            newPage.innerHTML = `
                <div class="unique-preview-header">
                    <div class="unique-logo-text">
                        <div style="display:flex; align-items:center; justify-content:flex-end;">
                            <img src="ahive-logo.png" alt="ArchitectsHive" class="unique-logo-img">
                        </div>
                    </div>
                </div>
                <div class="unique-spacer-md"></div>
                
                ${paymentScheduleContent}
                
                <div style="flex: 1;"></div>
                <div class="unique-page-footer">
                    <div class="unique-footer-left"></div>
                    <div class="unique-footer-right">
                        F-52, First Floor, Near Gurudwara, Madhu Vihar,<br>
                        I. P. Extension, Delhi-110092 Phone: 9958600397, 7503477154<br>
                        E-Mail: <a href="mailto:contact@architectshive.com">contact@architectshive.com</a>
                        Website: <a href="https://www.architectshive.com" target="_blank">www.architectshive.com</a>
                    </div>
                </div>
            `;
            finalContainer.appendChild(newPage);
        }
    }

    // Re-number pages dynamically
    const allPages = finalContainer.querySelectorAll('.unique-preview-paper');
    allPages.forEach((page, index) => {
        const foot = page.querySelector('.unique-footer-left');
        if (foot) {
            foot.textContent = 'P a g e | ' + (index + 1);
        }
    });

}

