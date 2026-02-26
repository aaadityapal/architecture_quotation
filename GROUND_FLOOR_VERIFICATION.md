# Ground Floor Drawing Verification

## Expected Drawings for Ground Floor (All Customizations Enabled)

### Architecture (5 drawings)
1. Concept Layout Plan
2. Furniture Layout Plan
3. Working Layout Plan
4. Building Section
5. Front Elevation

### Structure (5 drawings)
6. Excavation Layout Plan
7. Footing Layout Plan
8. Column Setting Layout Plan
9. Plinth Beam Layout Plan
10. Column & Footing Detail ✅ (Fixed - was missing)

### Electrical (2 drawings)
11. Wall Electrical Layout Plan
12. Ceiling Layout Plan

### Plumbing (1 drawing)
13. Plumbing Layout Plan

### Water Supply (1 drawing)
14. Water Supply Layout Plan

### Door & Window (1 drawing)
15. Door, Window Schedule & Elevation ✅ (Fixed - was missing)

## Total: 15 Drawings

## What Was Fixed

### Issue 1: Door & Window drawings not showing
**Problem**: `hasElevation` was being used to control Door & Window drawings
**Solution**: Changed to `hasStructure` since "Without Door/Window Schedule & Structure" checkbox controls both

**Before:**
```javascript
if (state.hasElevation && floorDrawings['Door & Window'])
```

**After:**
```javascript
if (state.hasStructure && floorDrawings['Door & Window'])
```

### Issue 2: Column & Footing Detail
**Status**: Already correct in the data structure
**Drawing Name**: "Column & Footing Detail" (not "Column & Footing Layout Plan")

## Testing

### Test 1: All Drawings Enabled
- Floor: Ground Floor
- ☐ Without Plumbing & Electrical (unchecked)
- ☐ Without Door/Window Schedule & Structure (unchecked)

**Expected Result**: All 15 drawings shown

### Test 2: Without MEP
- Floor: Ground Floor
- ☑ Without Plumbing & Electrical (checked)
- ☐ Without Door/Window Schedule & Structure (unchecked)

**Expected Result**: 12 drawings (Architecture: 5, Structure: 5, Door & Window: 1, Missing: Electrical, Plumbing, Water Supply)

### Test 3: Without Structure
- Floor: Ground Floor
- ☐ Without Plumbing & Electrical (unchecked)
- ☑ Without Door/Window Schedule & Structure (checked)

**Expected Result**: 9 drawings (Architecture: 5, Electrical: 2, Plumbing: 1, Water Supply: 1, Missing: Structure, Door & Window)

### Test 4: Architecture Only
- Floor: Ground Floor
- ☑ Without Plumbing & Electrical (checked)
- ☑ Without Door/Window Schedule & Structure (checked)

**Expected Result**: 5 drawings (Architecture only)
