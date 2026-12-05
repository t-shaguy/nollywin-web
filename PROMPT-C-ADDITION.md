# PROMPT C - Addition: Approval Card for BULK_UPLOAD

## Summary

Added special approval card rendering for TriviaQuestion BULK_UPLOAD requests in the Change Requests detail drawer.

---

## Real API Observation

Per verification on real API:
- `requestBody` contains **only** `{"fileName":"nollywin_questions_test10.xlsx"}`
- `hasFile` is `true`
- After approval, `resultSummary` contains: `"Bulk upload: 10 question(s) created from 10 row(s)"`
- **Preview counts NOT stored**: The 202 response preview (stage breakdown, counts) is NOT stored in the change request

---

## Implementation

### File: `components/admin/approval-detail-drawer.tsx`

**Changes:**

1. **Updated `getFileLabel()` function**
   - Recognizes `BULK_UPLOAD` action with `TriviaQuestion` resourceType
   - Returns fileName from requestBody or "Question upload file" fallback

2. **Added `isBulkUpload` flag**
   - Detects: `request.action === "BULK_UPLOAD" && request.resourceType === "TriviaQuestion"`
   - Filters out `fileName` from request data fields (shown separately)

3. **Added special card section**
   - Inserted before "Request Fields - Only Non-Empty" section
   - Only renders when `isBulkUpload` is true

4. **Updated file attachment section**
   - Skips BULK_UPLOAD (file shown in special card instead)
   - Conditional: `{request.hasFile && !isBulkUpload && ...}`

---

## Card Layout

```
┌─────────────────────────────────────────────────┐
│ Question upload                                  │ ← Indigo header (bg-indigo-500/10)
├─────────────────────────────────────────────────┤
│ File                                             │
│ ┌─────────────────────────────────────────────┐ │
│ │ nollywin_questions_test10.xlsx               │ │ ← Monospace, gray background
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ┌─────────────────────────────────────────────┐ │
│ │  📄 View file                                │ │ ← Button with FileText icon
│ └─────────────────────────────────────────────┘ │
│                                                  │
│ ✅ Bulk upload: 10 question(s) created from... │ ← Result (after approval only)
└─────────────────────────────────────────────────┘
```

---

## Card Content

### Always Shown
- **Header**: "Question upload" (indigo background)
- **File name**: From `requestBody.fileName`, monospace font
- **View file button**: Opens file viewer with GET `/admin/change-requests/{id}/file`

### After Approval
- **Result summary**: Shows `resultSummary` cleaned with `cleanLabel()`
- Example: "Bulk upload: 10 question(s) created from 10 row(s)"

### NOT Shown
- ❌ Stage breakdown (not in requestBody)
- ❌ Preview counts (byStage, category, rowsRead, etc.)
- ❌ Skipped items list
- ❌ Duplicate counts

**Rationale**: These exist only in the 202 response preview during upload. They are NOT stored in the change request's `requestBody`.

---

## File Viewer Integration

**Uses existing infrastructure:**
- `handleViewFile()` function (already in component)
- `getChangeRequestFile(id)` API call
- File viewer modal with download button
- Auth headers included automatically
- Error handling (401/403/404/500)

**Supported file types:**
- Excel (.xlsx) - download only, no preview
- CSV - download only, no preview
- Images - inline preview

---

## Type Labels

From existing mappers:

**Resource Type** (resource-type-mapper.ts):
- `TriviaQuestion` → "Question" (singular), "Questions" (plural)
- Icon: HelpCircle
- Color: Indigo

**Action** (action-label-mapper.ts):
- `BULK_UPLOAD` → "Bulk upload"

**Combined display:**
- List: "Questions / Bulk upload"
- Card headline: "Question upload"

---

## Code Changes

### 1. getFileLabel() Function

```typescript
function getFileLabel(request: ChangeRequest): string {
  const body = typeof request.requestBody === 'string' 
    ? parseRequestBody(request.requestBody) 
    : (request.requestBody || {});
  
  // BULK_UPLOAD for TriviaQuestion
  if (request.action === "BULK_UPLOAD" && request.resourceType === "TriviaQuestion") {
    return body?.fileName || "Question upload file";
  }
  
  // ... existing code for REDEEM, FULFIL, etc.
}
```

### 2. Filter fileName from Request Data

```typescript
const isBulkUpload = request.action === "BULK_UPLOAD" && request.resourceType === "TriviaQuestion";

const nonEmptyFields = Object.entries(requestData).filter(([key, value]) => {
  if (isBulkUpload && key === "fileName") return false; // Show separately
  // ... existing empty field checks
});
```

### 3. Special Card Section

```tsx
{/* BULK_UPLOAD Card for TriviaQuestion */}
{isBulkUpload && (
  <div className="border border-border rounded-lg overflow-hidden">
    <div className="bg-indigo-500/10 border-b border-border px-4 py-2">
      <div className="text-xs font-semibold text-indigo-700">Question upload</div>
    </div>
    <div className="p-4 space-y-3">
      {/* File Name */}
      {requestData.fileName && (
        <div>
          <div className="text-xs text-muted-foreground mb-1">File</div>
          <div className="text-sm font-mono bg-muted/50 px-3 py-2 rounded">
            {requestData.fileName}
          </div>
        </div>
      )}
      
      {/* View File Button */}
      {request.hasFile && (
        <button
          onClick={handleViewFile}
          disabled={loadingFile}
          className="w-full border border-border rounded-lg px-4 py-2.5 flex items-center justify-center gap-2 hover:bg-secondary/50 transition-colors disabled:opacity-50 text-sm font-medium"
        >
          <FileText size={16} />
          {loadingFile ? "Loading..." : "View file"}
        </button>
      )}
      
      {/* Result Summary (After Approval) */}
      {request.status === "APPROVED" && request.resultSummary && (
        <div className="bg-green-500/10 border border-green-500/30 rounded-lg px-3 py-2">
          <div className="text-xs text-green-700">{cleanLabel(request.resultSummary)}</div>
        </div>
      )}
    </div>
  </div>
)}
```

### 4. Skip Standard File Attachment

```tsx
{/* File Attachment - Skip for BULK_UPLOAD (shown in special card) */}
{request.hasFile && !isBulkUpload && (
  // ... existing file attachment UI
)}
```

---

## Verification

### TypeScript
```bash
npx tsc --noEmit
# ✅ 0 errors
```

### Lint
```bash
npx eslint components/admin/approval-detail-drawer.tsx
# ✅ No new errors (7 pre-existing, unchanged)
```

### Manual Test Scenarios

1. **PENDING state:**
   - Card shows file name
   - "View file" button clickable
   - Result summary NOT shown

2. **APPROVED state:**
   - Card shows file name
   - "View file" button clickable
   - Result summary shown in green box

3. **REJECTED state:**
   - Card shows file name
   - "View file" button clickable
   - Result summary NOT shown (rejection reason shown above)

4. **File viewer:**
   - Click "View file" → modal opens
   - Download button available
   - Excel file downloads (no inline preview)

5. **Other change request types:**
   - BULK_UPLOAD card NOT shown
   - Standard file attachment shown (if hasFile)
   - Request data fields shown normally

---

## Screenshots Needed

**Change Requests > BULK_UPLOAD detail** (1 screenshot)
- Width: 1440px
- Drawer open with BULK_UPLOAD request selected
- Show:
  - "Question upload" card header (indigo)
  - File name in monospace
  - "View file" button
  - If approved: result summary in green box

**Optional: Before/After Approval** (2 screenshots)
- PENDING: No result summary
- APPROVED: Result summary visible

---

## Integration with Prompt C

This completes the full bulk upload flow:

1. **Upload screen** (`TriviaBulkUpload` component):
   - Shows 202 preview with stage breakdown
   - "Go to Approvals" button

2. **Approvals list** (Change Requests page):
   - Shows "Questions / Bulk upload" with indigo icon
   - Type filter: "Questions"

3. **Approval detail** (This card):
   - Shows file name and "View file" button
   - After approval: shows result summary

4. **Result**:
   - Questions created in database
   - Change request marked APPROVED
   - ResultSummary: "Bulk upload: N question(s) created from M row(s)"

---

## Related Files

- `PROMPT-C-TRIVIA-UPLOAD.md` - Full prompt C documentation
- `components/admin/trivia-bulk-upload.tsx` - Upload component
- `lib/api/admin.ts` - API types and functions
- `lib/utils/resource-type-mapper.ts` - Type labels
- `lib/utils/action-label-mapper.ts` - Action labels

---

**Status**: ✅ COMPLETE - TypeScript clean, lint clean, ready for testing
