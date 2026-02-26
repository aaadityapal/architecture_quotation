# Testing Instructions for Drawing List Implementation

## How to Test

### 1. Open the Application
- Navigate to: `http://localhost/waste/architecture_quotation/index.html`
- Open Browser Console (F12 or Cmd+Option+I)

### 2. Fill Personal Information (Tab 1)
- Enter any client details
- Click "Next"

### 3. Select Plan and Configure (Tab 2)
- Select any plan (e.g., "Architectural Plan (Upto 500 sqft)")
- Wait for the plan iframe to load
- **Important**: Select a floor from the dropdown (e.g., "Ground Floor")
- Check/uncheck customizations as needed:
  - ☐ Without Plumbing & Electrical
  - ☐ Without Door/Window Schedule & Structure

### 4. Go to Payment Stages (Tab 4)
- Click on "Payment Stages" tab
- **Check Console Logs** - You should see:
  ```
  generateDrawingListForStage called for stage: 2
  Drawing state: {hasStructure: true, hasMEP: true, hasElevation: true}
  Selected floors: ['Ground Floor']
  Total drawings collected: XX
  Stage 2 drawing list: ...
  ```

### 5. Verify Drawing List
- Look at **Stage 2's "Conditions/Milestones" field**
- It should show:
  ```
  After:
  Concept Layout Plan
  Furniture Layout Plan
  Working Layout Plan
  Building Section
  Front Elevation
  Excavation Layout Plan
  Footing Layout Plan
  ... (more drawings based on customizations)
  ```

## Expected Behavior

### Scenario 1: Ground Floor + All Drawings
**Selections:**
- Floor: Ground Floor
- No customizations checked

**Expected Stage 2 Drawings:**
- Architecture: Concept Layout Plan, Furniture Layout Plan, Working Layout Plan, Building Section, Front Elevation
- Structure: Excavation Layout Plan, Footing Layout Plan, Column Setting Layout Plan, Plinth Beam Layout Plan, Column & Footing Detail
- Electrical: Wall Electrical Layout Plan, Ceiling Layout Plan
- Plumbing: Plumbing Layout Plan
- Water Supply: Water Supply Layout Plan
- Door & Window: Door, Window Schedule & Elevation

**Total: ~15 drawings**

### Scenario 2: Ground Floor + Without Plumbing & Electrical
**Selections:**
- Floor: Ground Floor
- ☑ Without Plumbing & Electrical

**Expected Stage 2 Drawings:**
- Architecture: (5 drawings)
- Structure: (5 drawings)
- Door & Window: (1 drawing)
- ❌ NO Electrical, Plumbing, Water Supply

**Total: ~11 drawings**

### Scenario 3: Ground Floor + Without Structure
**Selections:**
- Floor: Ground Floor
- ☑ Without Door/Window Schedule & Structure

**Expected Stage 2 Drawings:**
- Architecture: (5 drawings)
- Electrical: (2 drawings)
- Plumbing: (1 drawing)
- Water Supply: (1 drawing)
- ❌ NO Structure, Door & Window

**Total: ~9 drawings**

### Scenario 4: No Floor Selected
**Selections:**
- No floor selected in dropdown

**Expected Stage 2 Drawings:**
- Fallback text: "After Concept Design & Finalization of Floor Plans"

## Troubleshooting

### Issue: No drawings showing
**Check Console for:**
1. "Selected floors: []" → Floor not selected properly
2. "No drawings found for floor: X" → Floor name mismatch
3. "Total drawings collected: 0" → Filtering removed all drawings

**Solutions:**
- Ensure floor dropdown has a value selected
- Check that `window.quoteDrawingState` is set correctly
- Verify iframe is loaded before switching to Payment Stages tab

### Issue: Wrong drawings showing
**Check:**
- `window.quoteDrawingState.hasStructure` - Should be `false` if "Without Structure" is checked
- `window.quoteDrawingState.hasMEP` - Should be `false` if "Without Plumbing & Electrical" is checked
- `window.quoteDrawingState.hasElevation` - Should be based on elevation selections

### Issue: Drawings not updating
**Try:**
1. Switch back to Tab 2
2. Change floor selection
3. Switch to Tab 4 again
4. Check if `autoGenerateStages()` is being called

## Console Commands for Manual Testing

```javascript
// Check if function exists
typeof generateDrawingListForStage

// Check drawing state
console.log(window.quoteDrawingState)

// Get selected floors manually
getSelectedFloors()

// Generate drawing list for Stage 2
generateDrawingListForStage(2)

// Check master drawing list
console.log(masterDrawingList['Ground Floor'])
```

## Known Limitations

1. **Iframe Access**: If the plan iframe is from a different origin, floor selection cannot be read (security restriction)
2. **Timing**: If you switch to Payment Stages tab before the plan iframe loads, floor data may not be available
3. **Manual Edits**: If user manually edits the conditions field, it will be overwritten when price changes

## Success Criteria

✅ Stage 1 always shows "1st Stage Payment" with no drawings
✅ Stage 2 shows "After:" followed by filtered drawing list
✅ Drawings are filtered correctly based on customizations
✅ Multiple floors can be selected and all their drawings are included
✅ Console logs show correct floor selections and drawing counts
