// Payment Stages Logic

// State management for payment stages
let stageCounter = 1;
let lastGeneratedPrice = 0;

function autoGenerateStages(totalPrice) {
    // If price hasn't changed, don't interfere with user edits
    if (totalPrice === lastGeneratedPrice) return;

    lastGeneratedPrice = totalPrice;

    // Determine target number of stages based on price range
    let targetStages = 3;
    if (totalPrice > 100000) {
        targetStages = 6;
    } else if (totalPrice > 45000) {
        targetStages = 5;
    } else if (totalPrice > 15000) {
        targetStages = 4;
    } else {
        targetStages = 3;
    }

    // Reset Stages (Keep Stage 1)
    // Reset Stages (Keep Stage 1)
    const formContainer = document.getElementById('payment-stages-form');
    // Remove only stages > 1
    const allStages = formContainer.querySelectorAll('.payment-stage-item');
    allStages.forEach(stage => {
        if (stage.getAttribute('data-stage') !== '1') {
            stage.remove();
        }
    });

    stageCounter = 1;

    // Add new stages to reach target (target 3 => add 2 more)
    for (let i = 1; i < targetStages; i++) {
        addPaymentStage();
    }

    updatePaymentStagesPreview();

    // Distribute Payment Amounts
    distributePayments(totalPrice, targetStages);
}

function distributePayments(total, stagesCount) {
    let distribution = [];

    // Logic for percent distribution
    if (stagesCount === 3) {
        // Price 0 - 15000
        // Stage 1: 50%, Stage 2: 50%, Stage 3: 0% (Last stage is technically 0 in user request logic)
        // Wait, "in the last stage we are not taking any amount" usually means last stage is 0 or maybe services provided after full payment?
        // User said: "last stage we are not taking any amount" -> 0
        distribution = [0.50, 0.50, 0];
    } else if (stagesCount === 4) {
        // Price 15001 - 45000
        // Stage 1: 30%, Stage 2: 50%, Stage 3: 20%, Stage 4: 0 (implied remainder logic or user didn't specify 4th? )
        // User said: "4 stages made... first 30%, second 50%, third 20%"
        // Total = 100%. So 4th stage is 0? Or maybe 3 stages of payment for a 4 stage process?
        // Assuming 4th stage has 0.
        distribution = [0.30, 0.50, 0.20, 0];
    } else if (stagesCount === 5) {
        // Price 45001 - 100000
        // Stage 1: 30%, Stage 2: 35%, Stage 3: 25%, Stage 4: 10%, Stage 5: 0?
        // Sum: 30+35+25+10 = 100%. So 5th stage is 0.
        distribution = [0.30, 0.35, 0.25, 0.10, 0];
    } else if (stagesCount === 6) {
        // Price 100001+
        // Stage 1: 30%, Stage 2: 25%, Stage 3: 20%, Stage 4: 15%, Stage 5: 10%, Stage 6: 0?
        // Sum: 30+25+20+15+10 = 100%. So 6th stage is 0.
        distribution = [0.30, 0.25, 0.20, 0.15, 0.10, 0];
    }

    // Apply amounts and drawing lists
    for (let i = 0; i < stagesCount; i++) {
        const stageNum = i + 1;
        const input = document.getElementById(`stage-${stageNum}-amount`);
        if (input && distribution[i] !== undefined) {
            let amount = total * distribution[i];
            // Standard rounding to integer
            amount = Math.round(amount);
            input.value = amount;
            // Trigger input event to update preview
            input.dispatchEvent(new Event('input', { bubbles: true }));
        }

        // Populate drawing lists for Stage 2 onwards
        if (stageNum >= 2 && typeof generateDrawingListForStage === 'function') {
            const condInput = document.getElementById(`stage-${stageNum}-conditions`);
            if (condInput) {
                const drawingList = generateDrawingListForStage(stageNum);
                if (drawingList) {
                    condInput.value = drawingList;
                    condInput.dispatchEvent(new Event('input', { bubbles: true }));
                }
            }
        }
    }
}


// Define the "Drawing Parts" mapping
// This maps specific keywords or service types to descriptions in the payment stages
// We will populate this based on the user's "Scope of Work" selections
const drawingMilestones = {
    'advance': {
        title: 'Stage 1',
        description: '1st Stage Payment',
        conditions: ['Mobilization Advance', 'Non-refundable']
    },
    'concept': {
        title: 'Stage 2',
        description: 'Concept Design & Finalization of Floor Plans',
        conditions: ['2D Floor Plan Options', 'Finalization of Layout']
    },
    'working': {
        title: 'Stage 3',
        description: 'Working Drawings (Civil)',
        conditions: ['Center Line Plan', 'Excavation Plan', 'Footing Layout', 'Column Layout', 'Plinth Beam Layout']
    },
    'structure': {
        title: 'Stage 4',
        description: 'Structural Drawings',
        conditions: ['Slab Shuttering', 'Staircase Details', 'Lintel Levels', 'Roof Slab R/F']
    },
    'services': {
        title: 'Stage 5',
        description: 'Services Drawings (MEP)',
        conditions: ['Electrical Layout', 'Plumbing Layout', 'Drainage Layout']
    },
    'elevation': {
        title: 'Stage 6',
        description: 'Elevation & Finishing',
        conditions: ['3D Elevation Design', 'Door/Window Schedule', 'Finishing Details']
    },
    'completion': {
        title: 'Stage 7',
        description: 'Project Completion',
        conditions: ['Final Handover', 'Completion Certificate (if applicable)']
    }
};

// Initialize Payment Stages
document.addEventListener('DOMContentLoaded', function () {
    // Check if stages exist, if not initialize Stage 1
    const formContainer = document.getElementById('payment-stages-form');
    if (formContainer && formContainer.children.length === 0) {
        // This is usually handled by static HTML, but if we want to enforce logic:
        // ensureStage1IsFixed();
    }

    // Attach event listeners to existing static Stage 1 if present
    const stage1Amount = document.getElementById('stage-1-amount');
    if (stage1Amount) stage1Amount.addEventListener('input', updatePaymentStagesPreview);

    const stage1Desc = document.getElementById('stage-1-desc');
    // Enforce "1st Stage Payment" text as requested
    if (stage1Desc) {
        stage1Desc.value = "1st Stage Payment";
        stage1Desc.addEventListener('input', updatePaymentStagesPreview);
    }

    const stage1Cond = document.getElementById('stage-1-conditions');
    if (stage1Cond) {
        stage1Cond.addEventListener('input', updatePaymentStagesPreview);
        // Auto-expand textarea
        stage1Cond.addEventListener('input', function () {
            autoExpandTextarea(this);
        });
        // Initial expand
        autoExpandTextarea(stage1Cond);
        // Render tiles
        renderConditionsTiles(1);
    }

    // Updates
    setTimeout(updatePaymentStagesPreview, 500);
});


function addPaymentStage() {
    stageCounter++;
    const formContainer = document.getElementById('payment-stages-form');

    // Default values based on stageCounter
    let defaultDesc = getSchemaStageName(stageCounter);
    let defaultCond = '';

    // Generate drawing list for Stage 2 onwards
    if (stageCounter >= 2 && typeof generateDrawingListForStage === 'function') {
        console.log('Calling generateDrawingListForStage for stage:', stageCounter);
        defaultCond = generateDrawingListForStage(stageCounter);
        console.log('defaultCond result:', defaultCond);
    } else {
        console.log('Skipping drawing list generation. Stage:', stageCounter, 'Function exists:', typeof generateDrawingListForStage === 'function');
    }


    const stageHTML = `
        <div class="payment-stage-item" data-stage="${stageCounter}" style="margin-top: 20px; padding-top: 20px; border-top: 2px solid var(--border-color);">
            <div style="display: flex; justify-content: space-between; align-items: center; margin-bottom: 10px;">
                <h3 style="margin: 0; font-size: 1rem; color: var(--primary-color);">Stage ${stageCounter}</h3>
                <button type="button" class="btn-remove-stage" onclick="removePaymentStage(${stageCounter})">Remove</button>
            </div>

            <div class="form-group">
                <label>Stage Description</label>
                <input type="text" class="form-control" id="stage-${stageCounter}-desc" value="${defaultDesc}" placeholder="Stage description" oninput="updatePaymentStagesPreview()">
            </div>

            <div class="form-group">
                <label>Amount (Rs.)</label>
                <input type="number" class="form-control" id="stage-${stageCounter}-amount" placeholder="Amount" oninput="updatePaymentStagesPreview()">
            </div>

            <div class="form-group">
                <label>Conditions/Milestones (one per line)</label>
                <textarea class="form-control auto-expand-textarea" id="stage-${stageCounter}-conditions" rows="15" placeholder="Enter conditions..." oninput="updatePaymentStagesPreview(); renderConditionsTiles(${stageCounter}); if(typeof renderDrawingsList === 'function') renderDrawingsList(); if(typeof updateDrawingsTablePreview === 'function') updateDrawingsTablePreview()">${defaultCond}</textarea>
            </div>

            <!-- Conditions as Draggable Tiles -->
            <div class="form-group">
                <label>Conditions Preview</label>
                <div id="stage-${stageCounter}-conditions-tiles" class="conditions-tiles-container">
                    <!-- Tiles will be rendered here -->
                </div>
            </div>
        </div>
    `;

    formContainer.insertAdjacentHTML('beforeend', stageHTML);

    // Get the newly created textarea and set up auto-expand
    const newTextarea = document.getElementById(`stage-${stageCounter}-conditions`);
    if (newTextarea) {
        newTextarea.addEventListener('input', function () {
            autoExpandTextarea(this);
        });
        // Initial auto-expand
        autoExpandTextarea(newTextarea);
    }

    renderConditionsTiles(stageCounter);
    updatePaymentStagesPreview();
}

function removePaymentStage(stageNum) {
    if (stageNum === 1) {
        alert("Stage 1 (Advance) cannot be removed.");
        return;
    }
    const stageItem = document.querySelector(`.payment-stage-item[data-stage="${stageNum}"]`);
    if (stageItem) {
        stageItem.remove();
        updatePaymentStagesPreview();
    }
}

function updatePaymentStagesPreview() {
    const previewContainer = document.getElementById('payment-stages-list');
    if (!previewContainer) return;

    const stages = document.querySelectorAll('.payment-stage-item');
    let tableHTML = '';
    let tableHTMLMiddle = ''; // For middle column (without descriptions)

    if (stages.length > 0) {
        const tableHeader = `
            <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; margin-top: 8px; table-layout: fixed; page-break-inside: avoid;">
                <thead style="display: table-header-group;">
                    <tr style="border: 1px solid #000; background-color: #f8f9fa;">
                        <th style="padding: 8px 4px; border-right: 1px solid #000; text-align: center; font-weight: 700; width: 50px; white-space: nowrap;">S. No.</th>
                        <th style="padding: 10px; border-right: 1px solid #000; text-align: center; font-weight: 700; width: 250px;">Payment Stages</th>
                        <th style="padding: 10px; border-right: 1px solid #000; text-align: center; font-weight: 700; width: 15px;"></th>
                        <th style="padding: 10px; text-align: center; font-weight: 700;">Description</th>
                    </tr>
                </thead>
                <tbody>
        `;

        const tableHeaderMiddle = `
            <table style="width: 100%; border-collapse: collapse; border: 1px solid #000; margin-top: 8px; table-layout: fixed; page-break-inside: avoid;">
                <thead style="display: table-header-group;">
                    <tr style="border: 1px solid #000; background-color: #f8f9fa;">
                        <th style="padding: 8px 4px; border-right: 1px solid #000; text-align: center; font-weight: 700; width: 50px; white-space: nowrap;">S. No.</th>
                        <th style="padding: 10px; border-right: 1px solid #000; text-align: center; font-weight: 700; width: 250px;">Payment Stages</th>
                        <th style="padding: 10px; border-right: 1px solid #000; text-align: center; font-weight: 700; width: 15px;"></th>
                        <th style="padding: 10px; text-align: center; font-weight: 700;">Description</th>
                    </tr>
                </thead>
                <tbody>
        `;

        tableHTML = tableHeader;
        tableHTMLMiddle = tableHeaderMiddle;

        let serialNumber = 1;

        stages.forEach((stage) => {
            const stageNum = stage.getAttribute('data-stage');
            const descInput = document.getElementById(`stage-${stageNum}-desc`);
            const amountInput = document.getElementById(`stage-${stageNum}-amount`);
            const condInput = document.getElementById(`stage-${stageNum}-conditions`);

            const desc = descInput ? descInput.value : '';
            const amount = amountInput ? amountInput.value : '';
            const conditions = condInput ? condInput.value : '';

            // We only show row if there is some content, OR if it's Stage 1 (always show)
            if (stageNum === '1' || desc || amount || conditions) {
                const formattedAmount = amount ? `(Rs. ${parseFloat(amount).toLocaleString('en-IN')}/-)` : '';
                const fullDesc = `${desc} ${formattedAmount}`.trim();

                // Split conditions by newline
                const conditionsList = conditions.split('\n').filter(c => c.trim());

                // FOR PREVIEW (with full description and conditions)
                tableHTML += `
                    <tr style="border: 1px solid #000; page-break-inside: avoid;">
                        <td style="padding: 8px; border-right: 1px solid #000; vertical-align: top; width: 50px; text-align: center; font-weight: 600; white-space: nowrap;">${serialNumber}</td>
                        <td style="padding: 8px; border-right: 1px solid #000; vertical-align: top; width: 250px; font-weight: 600; white-space: nowrap;">${fullDesc}</td>
                        <td style="padding: 8px; border-right: 1px solid #000; vertical-align: top; width: 15px; text-align: center; white-space: nowrap;">-</td>
                        <td style="padding: 8px; vertical-align: top; word-wrap: break-word; overflow-wrap: break-word;">
                            ${conditionsList.length > 0 ? conditionsList.map(c => {
                    const text = c.trim();
                    if (text.endsWith(':')) {
                        return `<div style="margin-bottom: 2px; font-weight: 700; margin-top: 6px;">${text}</div>`;
                    }
                    return `<div style="margin-bottom: 2px; padding-left: 12px; color: #444;">• ${text}</div>`;
                }).join('') : ''}
                        </td>
                    </tr>
                `;

                // FOR MIDDLE COLUMN (only Stage 1 with description showing conditions, others empty)
                const middleDescription = stageNum === '1' ?
                    conditionsList.length > 0 ? conditionsList.map(c => {
                        const text = c.trim();
                        if (text.endsWith(':')) {
                            return `<div style="margin-bottom: 2px; font-weight: 700; margin-top: 6px;">${text}</div>`;
                        }
                        return `<div style="margin-bottom: 2px; padding-left: 12px; color: #444;">• ${text}</div>`;
                    }).join('') : ''
                    : '';
                tableHTMLMiddle += `
                    <tr style="border: 1px solid #000; page-break-inside: avoid;">
                        <td style="padding: 8px; border-right: 1px solid #000; vertical-align: top; width: 50px; text-align: center; font-weight: 600; white-space: nowrap;">${serialNumber}</td>
                        <td style="padding: 8px; border-right: 1px solid #000; vertical-align: top; width: 250px; font-weight: 600; white-space: nowrap;">${fullDesc}</td>
                        <td style="padding: 8px; border-right: 1px solid #000; vertical-align: top; width: 15px; text-align: center; white-space: nowrap;">-</td>
                        <td style="padding: 8px; vertical-align: top; word-wrap: break-word; overflow-wrap: break-word;">
                            ${middleDescription}
                        </td>
                    </tr>
                `;

                serialNumber++;
            }
        });

        tableHTML += `
                </tbody>
            </table>
        `;

        tableHTMLMiddle += `
                </tbody>
            </table>
        `;
    }

    previewContainer.innerHTML = tableHTML;

    // Update the middle section with table (without descriptions except Stage 1)
    const middleContainer = document.getElementById('payment-stages-middle');
    if (middleContainer) {
        middleContainer.innerHTML = tableHTMLMiddle;
    }

    // Check if table overflows page and handle accordingly
    handlePageOverflow();
}

// Function to handle table overflow and create continuation pages
function handlePageOverflow() {
    const page2 = document.querySelector('.unique-preview-paper:nth-of-type(2)');
    if (!page2) return;

    const paymentStagesContent = page2.querySelector('#payment-stages-content');
    if (!paymentStagesContent) return;

    // Get the actual height of the table content
    const table = paymentStagesContent.querySelector('table');
    if (!table) return;

    // Calculate available space on page
    const page2Height = 297 * 3.779; // Convert mm to px (1mm = 3.779px)
    const contentAboveTable = page2.offsetHeight - paymentStagesContent.offsetHeight;
    const availableSpace = page2Height - contentAboveTable - 40; // 40px for footer

    const tableHeight = table.offsetHeight;

    // If table exceeds available space, add overflow indicator
    if (tableHeight > availableSpace) {
        // Add "Continued on next page" indicator
        const continueDiv = document.createElement('div');
        continueDiv.style.cssText = 'margin-top: 10px; font-style: italic; color: #666; font-size: 9pt;';
        continueDiv.textContent = '(Table continues on next page)';

        if (!paymentStagesContent.querySelector('.continue-indicator')) {
            paymentStagesContent.appendChild(continueDiv);
        }
    } else {
        // Remove continue indicator if table fits
        const continueDiv = paymentStagesContent.querySelector('.continue-indicator');
        if (continueDiv) continueDiv.remove();
    }
}

// =============== RENDER CONDITIONS AS TILES ===============
function renderConditionsTiles(stageNum) {
    const condTextarea = document.getElementById(`stage-${stageNum}-conditions`);
    const tilesContainer = document.getElementById(`stage-${stageNum}-conditions-tiles`);

    if (!condTextarea || !tilesContainer) return;

    const conditions = condTextarea.value
        .split('\n')
        .map(c => c.trim())
        .filter(c => c.length > 0);

    // Clear existing tiles
    tilesContainer.innerHTML = '';

    if (conditions.length === 0) {
        tilesContainer.innerHTML = '<p style="color: var(--text-secondary); font-size: 0.85rem; margin: 0;">No conditions added yet</p>';
        return;
    }

    // Create tiles for each condition
    conditions.forEach((condition, index) => {
        const isHeader = condition.trim().endsWith(':');

        const tile = document.createElement('div');
        tile.className = 'condition-tile';
        tile.draggable = true;
        tile.dataset.index = index;

        if (isHeader) {
            tile.style.width = '100%';
            tile.style.backgroundColor = '#e2e8f0';
            tile.style.border = 'none';
            tile.innerHTML = `
                <div class="condition-tile-content">
                    <span class="condition-tile-drag-handle">⋮⋮</span>
                    <span class="condition-tile-text" style="font-weight: 700; color: #1e293b;">${escapeHtml(condition)}</span>
                </div>
            `;
        } else {
            tile.innerHTML = `
                <div class="condition-tile-content">
                    <span class="condition-tile-drag-handle">⋮⋮</span>
                    <span class="condition-tile-text">${escapeHtml(condition)}</span>
                </div>
            `;
        }

        // Drag event listeners
        tile.addEventListener('dragstart', handleConditionDragStart);
        tile.addEventListener('dragover', handleConditionDragOver);
        tile.addEventListener('drop', handleConditionDrop);
        tile.addEventListener('dragend', handleConditionDragEnd);

        tilesContainer.appendChild(tile);

        // Attach external drag logic to drag it immediately into the drawings list view
        if (typeof window.makeConditionTileDraggable === 'function') {
            window.makeConditionTileDraggable(tile);
        }
    });
}

// Helper function to escape HTML special characters
function escapeHtml(text) {
    const div = document.createElement('div');
    div.textContent = text;
    return div.innerHTML;
}

// Drag and Drop handlers for condition tiles
let draggedTile = null;

function handleConditionDragStart(e) {
    draggedTile = this;
    this.style.opacity = '0.5';
    e.dataTransfer.effectAllowed = 'move';
}

function handleConditionDragOver(e) {
    if (e.preventDefault) {
        e.preventDefault();
    }
    e.dataTransfer.dropEffect = 'move';

    // Highlight drop zone
    if (this !== draggedTile) {
        this.style.opacity = '0.8';
        this.style.borderTop = '2px solid var(--primary-color)';
    }

    return false;
}

function handleConditionDrop(e) {
    if (e.stopPropagation) {
        e.stopPropagation();
    }

    if (draggedTile !== this) {
        // Swap the tiles in the DOM
        const allTiles = Array.from(this.parentNode.children);
        const draggedIndex = allTiles.indexOf(draggedTile);
        const targetIndex = allTiles.indexOf(this);

        if (draggedIndex < targetIndex) {
            this.parentNode.insertBefore(draggedTile, this.nextSibling);
        } else {
            this.parentNode.insertBefore(draggedTile, this);
        }

        // Update the textarea with new order
        updateConditionsFromTiles(draggedTile.closest('.conditions-tiles-container'));
    }

    return false;
}

function handleConditionDragEnd(e) {
    this.style.opacity = '1';
    this.style.borderTop = 'none';

    // Reset all tiles
    const tiles = this.parentNode.querySelectorAll('.condition-tile');
    tiles.forEach(tile => {
        tile.style.opacity = '1';
        tile.style.borderTop = 'none';
    });
}

// Update textarea based on tile order
function updateConditionsFromTiles(tilesContainer) {
    if (!tilesContainer) return;

    const tiles = tilesContainer.querySelectorAll('.condition-tile');
    const stageNum = tilesContainer.id.match(/stage-(\d+)-conditions-tiles/)[1];
    const textarea = document.getElementById(`stage-${stageNum}-conditions`);

    if (!textarea) return;

    const conditions = Array.from(tiles).map(tile => {
        return tile.querySelector('.condition-tile-text').textContent;
    });

    textarea.value = conditions.join('\n');
    textarea.dispatchEvent(new Event('input', { bubbles: true }));
    autoExpandTextarea(textarea);
}

// =============== AUTO-EXPAND TEXTAREA ===============
function autoExpandTextarea(textarea) {
    if (!textarea) return;

    // Reset height to auto to get the correct scrollHeight
    textarea.style.height = 'auto';

    // Set height to scrollHeight (content height)
    const newHeight = textarea.scrollHeight;
    textarea.style.height = Math.max(newHeight, 300) + 'px'; // Minimum 300px height
}

function getSchemaStageName(num) {
    if (num === 1) return "1st Stage Payment";
    if (num === 2) return "2nd Stage Payment";
    if (num === 3) return "3rd Stage Payment";
    return `${num}th Stage Payment`;
}
