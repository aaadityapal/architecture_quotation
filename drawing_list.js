// Drawing List Data Structure based on Master Drawing List
const masterDrawingList = {
    'Basement 2': {
        'Misc': ['Concept PPT'],
        'Structure': ['Excavation Layout Plan', 'Footing Layout Plan', 'Raft Slab Layout Plan & Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door, Window Schedule & Elevation'],
        '3D View': ['3D View - Front', '3D View - Rear', '3D View - Side 01', '3D View - Side 02', 'Front Elevation Detail', 'Rear Elevation Detail', 'Side 1 Elevation Detail', 'Side 2 Elevation Detail']
    },
    'Basement 1': {
        'Structure': ['Excavation Layout Plan', 'Footing Layout Plan', 'Raft Slab Layout Plan & Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door, Window Schedule & Elevation']
    },
    'Ground Floor': {
        'Structure': ['Excavation Layout Plan', 'Footing Layout Plan', 'Column Setting Layout Plan', 'Plinth Beam Layout Plan', 'Column & Footing Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door, Window Schedule & Elevation']
    },
    'Stilt': {
        'Structure': ['Excavation Layout Plan', 'Footing Layout Plan', 'Column Setting Layout Plan', 'Plinth Beam Layout Plan', 'Column & Footing Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door, Window Schedule & Elevation']
    },
    'Floor 1': {
        'Structure': ['Roof Slab Beam Layout Plan', 'Roof Slab Beam Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door, Window Schedule & Elevation']
    },
    'Floor 2': {
        'Structure': ['Roof Slab Beam Layout Plan', 'Roof Slab Beam Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door, Window Schedule & Elevation']
    },
    'Floor 3': {
        'Structure': ['Roof Slab Beam Layout Plan', 'Roof Slab Beam Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door, Window Schedule & Elevation']
    },
    'Floor 4': {
        'Structure': ['Roof Slab Beam Layout Plan', 'Roof Slab Beam Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door, Window Schedule & Elevation']
    },
    'Floor 5': {
        'Structure': ['Roof Slab Beam Layout Plan', 'Roof Slab Beam Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door, Window Schedule & Elevation']
    },
    'Floor 6': {
        'Structure': ['Roof Slab Beam Layout Plan', 'Roof Slab Beam Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door, Window Schedule & Elevation']
    },
    'Floor 7': {
        'Structure': ['Roof Slab Beam Layout Plan', 'Roof Slab Beam Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door, Window Schedule & Elevation']
    },
    'Floor 8': {
        'Structure': ['Roof Slab Beam Layout Plan', 'Roof Slab Beam Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door, Window Schedule & Elevation']
    },
    'Floor 9': {
        'Structure': ['Roof Slab Beam Layout Plan', 'Roof Slab Beam Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door, Window Schedule & Elevation']
    },
    'Floor 10': {
        'Structure': ['Roof Slab Beam Layout Plan', 'Roof Slab Beam Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door, Window Schedule & Elevation']
    },
    'Mumty': {
        'Structure': ['Roof Slab Beam Layout Plan', 'Roof Slab Beam Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door & Window Schedule & Elevation']
    },
    'Terrace': {
        'Structure': ['Roof Slab Beam Layout Plan', 'Roof Slab Beam Detail'],
        'Architecture': ['Concept Layout Plan', 'Furniture Layout Plan', 'Working Layout Plan', 'Building Section', 'Front Elevation'],
        'Electrical': ['Wall Electrical Layout Plan', 'Ceiling Layout Plan'],
        'Plumbing': ['Plumbing Layout Plan'],
        'Water Supply': ['Water Supply Layout Plan'],
        'Door & Window': ['Door & Window Schedule & Elevation']
    }
};

// Additional deliverables (always included)
const additionalDeliverables = [
    'Finishing Schedule',
    'Site Visit, If any',
    'Pending Drawing, If any',
    'Vendor Coordination',
    'Material Suggestion',
    'Audio / Video Call Assistance',
    'Compiled PDF'
];

/**
 * Get selected floors from the plan iframe
 * @returns {Array} Array of selected floor names
 */
function getSelectedFloors() {
    const iframe = document.getElementById('plan-iframe');
    if (!iframe || !iframe.contentWindow) return [];

    try {
        const iframeDoc = iframe.contentDocument || iframe.contentWindow.document;
        const floorSelects = iframeDoc.querySelectorAll('.floor-select, select[name^="detailed_floor"]');

        const selectedFloors = [];
        floorSelects.forEach(select => {
            const value = select.value;
            if (value && value !== '') {
                selectedFloors.push(value);
            }
        });

        // Use Set to remove duplicates
        return [...new Set(selectedFloors)];
    } catch (e) {
        console.error('Error reading floors from iframe:', e);
        return [];
    }
}

/**
 * Helper to determine which phase a drawing belongs to based on its name
 * @param {string} drawingName - The name of the drawing
 * @returns {number} Phase number (1: Design, 2: Foundation, 3: Superstructure, 4: Finishing)
 */
function getDrawingPhase(drawingName) {
    const name = drawingName.toLowerCase();

    // Phase 1: Design / Conceptual
    if (name.includes('concept') || name.includes('furniture')) {
        return 1;
    }

    // Phase 2: Foundation / Execution Basics (Mix of Arch & Structure)
    if (name.includes('working layout') ||
        name.includes('excavation') ||
        name.includes('footing') ||
        name.includes('column setting') ||
        name.includes('plinth beam') ||
        name.includes('raft')) {
        return 2;
    }

    // Phase 3: Superstructure & Basic Services (Mix of Arch, Struct, MEP)
    if (name.includes('section') ||
        name.includes('column & footing detail') ||
        name.includes('roof slab') ||
        name.includes('wall electrical') ||
        name.includes('plumbing')) {
        return 3;
    }

    // Phase 4: Finishing & Advanced Services
    if (name.includes('ceiling') ||
        name.includes('water supply') ||
        name.includes('door') ||
        name.includes('window') ||
        name.includes('elevation') ||
        name.includes('view')) {
        return 4;
    }

    return 4; // Default to last phase if unknown
}

/**
 * Get the allowed phases for a specific stage
 * @param {number} stageNum 
 * @param {number} totalStages 
 * @returns {Array} Array of allowed phase numbers
 */
function getPhasesForStage(stageNum, totalStages) {
    // Stage 1 is always Advance. Last Stage is always Deliverables.
    // We strictly map the intermediate stages.

    // 3 Stages Total (Drawings only in Stage 2)
    if (totalStages === 3) {
        if (stageNum === 2) return [1, 2, 3, 4];
    }

    // 4 Stages Total (Drawings in Stage 2, 3)
    if (totalStages === 4) {
        if (stageNum === 2) return [1, 2]; // Design + Foundation
        if (stageNum === 3) return [3, 4]; // Superstructure + Finish
    }

    // 5 Stages Total (Drawings in Stage 2, 3, 4)
    if (totalStages === 5) {
        if (stageNum === 2) return [1, 2]; // Design + Foundation
        if (stageNum === 3) return [3];    // Superstructure
        if (stageNum === 4) return [4];    // Finish
    }

    // 6 Stages Total (Drawings in Stage 2, 3, 4, 5)
    if (totalStages === 6) {
        if (stageNum === 2) return [1];    // Design
        if (stageNum === 3) return [2];    // Foundation
        if (stageNum === 4) return [3];    // Superstructure
        if (stageNum === 5) return [4];    // Finish
    }

    return [];
}

/**
 * Fetch ALL relevant drawings for the selected floors and state
 */
function getAllRelevantDrawings(floors, state) {
    const drawings = [];

    // Categories to scan
    const categories = ['Architecture', 'Structure', 'Electrical', 'Plumbing', 'Water Supply', 'Door & Window', '3D View', 'Misc'];

    floors.forEach(floorName => {
        const floorDrawings = masterDrawingList[floorName];
        if (!floorDrawings) return;

        categories.forEach(cat => {
            // Check state filters
            if (cat === 'Structure' && !state.hasStructure) return;
            if ((cat === 'Electrical' || cat === 'Plumbing' || cat === 'Water Supply') && !state.hasMEP) return;
            if (cat === 'Door & Window' && !state.hasStructure) return;
            if (cat === '3D View' && !state.hasElevation) return;

            if (floorDrawings[cat] && floorDrawings[cat].length > 0) {
                floorDrawings[cat].forEach(d => {
                    // Store as object for processing, or categorized string
                    drawings.push({
                        floor: floorName,
                        name: d,
                        fullName: `${floorName} - ${d}`
                    });
                });
            }
        });
    });
    return drawings;
}

/**
 * Generate drawing list text for a payment stage
 * @param {number} stageNum - Stage number
 * @returns {string} Drawing list text with "After" prefix
 */
function generateDrawingListForStage(stageNum) {
    // Stage 1 is always Advance Payment - no drawings
    if (stageNum === 1) return '';

    const totalStages = getTotalStages();

    // LAST STAGE: Always show additional deliverables
    if (stageNum === totalStages) {
        const deliverablesList = additionalDeliverables.map((item, index) => `${index + 1}. ${item}`).join('\n');
        return deliverablesList;
    }

    const state = window.quoteDrawingState || { hasStructure: true, hasMEP: true, hasElevation: true };
    const selectedFloors = getSelectedFloors();

    if (selectedFloors.length === 0) {
        return getDefaultMilestoneText(stageNum, state);
    }

    // 1. Get ALL valid drawings first
    const allDrawings = getAllRelevantDrawings(selectedFloors, state);

    // 2. Determine which phases belong to THIS stage
    const allowedPhases = getPhasesForStage(stageNum, totalStages);

    if (allowedPhases.length === 0) {
        // Fallback for logic gaps
        return getDefaultMilestoneText(stageNum, state);
    }

    // 3. Filter drawings by phase
    const stageDrawings = allDrawings.filter(d => {
        const phase = getDrawingPhase(d.name);
        return allowedPhases.includes(phase);
    });

    if (stageDrawings.length === 0) {
        // Safe fallback if no drawings match this specific stage's phase
        return getDefaultMilestoneText(stageNum, state);
    }

    // 4. Format output
    // Group by floor
    const grouped = {};
    stageDrawings.forEach(d => {
        if (!grouped[d.floor]) grouped[d.floor] = [];
        grouped[d.floor].push(d.name);
    });

    let listText = '';

    // Iterate selected floors to maintain order
    selectedFloors.forEach(floor => {
        if (grouped[floor]) {
            // Add Floor Header
            // We use a specific suffix ':' which we will style as bold in the preview
            listText += `${floor}:\n`;
            // Add drawings
            grouped[floor].forEach(d => {
                // Determine prefix based on string content if desired, else default
                let prefix = 'After providing ';
                if (d.toLowerCase().includes('concept ppt')) {
                    prefix = 'After ';
                } else if (d.toLowerCase().includes('options of layout')) {
                    prefix = 'After ';
                }
                listText += `${prefix}${d}\n`;
            });
            // Add simple separate line (optional, but might double up with newline)
        }
    });

    return listText.trim();
}

/**
 * Get default milestone text fallback
 */
function getDefaultMilestoneText(stageNum, state) {
    const milestones = {
        2: 'Concept Design & Finalization of Floor Plans',
        3: state.hasStructure ? 'Working Drawings (Civil)' : 'Elevation & Finishing',
        4: state.hasStructure ? 'Structural Drawings' : (state.hasMEP ? 'Services Drawings (MEP)' : 'Project Completion'),
        5: state.hasMEP ? 'Services Drawings (MEP)' : 'Project Completion',
        6: state.hasElevation ? 'Elevation & Finishing' : 'Project Completion'
    };

    const description = milestones[stageNum] || 'Project Completion';
    return `After ${description}`;
}

/**
 * Get total number of stages based on current price
 * @returns {number} Total stages
 */
function getTotalStages() {
    // Calculate based on current price logic to handle generation timing
    let total = 0;
    const discountCheckbox = document.getElementById('apply-discount');
    const finalFeeInput = document.getElementById('final-fee');

    // Check if elements exist (might run before DOM fully ready, safety check)
    if (discountCheckbox && discountCheckbox.checked && finalFeeInput && finalFeeInput.value) {
        total = parseFloat(finalFeeInput.value.replace(/,/g, '')) || 0;
    } else {
        const totalEl = document.getElementById('summary-total');
        if (totalEl) {
            const totalText = totalEl.textContent;
            total = parseFloat(totalText.replace(/[₹, ]/g, '')) || 0;
        }
    }

    if (total > 100000) return 6;
    if (total > 45000) return 5;
    if (total > 15000) return 4;
    return 3;
}
