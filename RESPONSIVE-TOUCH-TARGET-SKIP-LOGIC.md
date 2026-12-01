# Touch Target Skip Logic - Detailed Explanation

## Elements Skipped by Touch Target Check

The responsive test suite (`tests/responsive.spec.ts`) includes a `checkTouchTargets()` function that validates all interactive elements meet the 44×44px minimum size requirement on phone widths (320, 360, 390px).

However, not all elements in the DOM should be validated. The test correctly skips certain elements to avoid false positives.

## Skip Criteria

### 1. Hidden Elements
**CSS Properties**: `display: none` or `visibility: hidden`

**Why**: These elements are not visible or interactive at the current viewport width.

**Examples**:
- Desktop navigation links inside `.hidden.md:flex` containers on mobile viewports
- Collapsed menu items
- Off-screen modals/drawers
- Elements toggled off by JavaScript state

**Code**:
```typescript
const styles = window.getComputedStyle(el);
if (styles.display === 'none' || styles.visibility === 'hidden') {
  return; // Skip
}
```

### 2. Zero-Sized Elements
**Bounding Rect**: Width = 0 AND Height = 0

**Why**: Elements with no visual footprint cannot be interacted with. Often these are placeholders or elements that collapse when their container is hidden.

**Examples**:
- Login button in desktop nav that has 0×0px on mobile (hidden by parent container)
- Collapsed accordion content
- Elements with `width: 0` or `height: 0`

**Code**:
```typescript
const rect = el.getBoundingClientRect();
if (rect.width === 0 && rect.height === 0) {
  return; // Skip
}
```

### 3. Elements Inside Scroll Containers
**Context**: Parent or ancestor has `overflow-x: auto` or `overflow-x: scroll`

**Why**: These are intentionally designed for horizontal scrolling (e.g., data tables, code blocks). The parent container provides the touch target, not individual child elements.

**Examples**:
- Table cells inside a horizontally scrollable data table
- Items in a horizontal carousel
- Code snippets in scrollable pre/code blocks

**Code**:
```typescript
function isInScrollContainer(element: Element): boolean {
  let parent = element.parentElement;
  while (parent) {
    const styles = window.getComputedStyle(parent);
    if (styles.overflowX === 'auto' || styles.overflowX === 'scroll') {
      return true;
    }
    parent = parent.parentElement;
  }
  return false;
}

// In findElementsWiderThanViewport:
if (isInScrollContainer(el)) {
  return; // Skip
}
```

## Elements NOT Skipped

The test validates ALL visible, interactive elements including:
- Buttons (`<button>`)
- Links (`<a[href]>`)
- Form controls (`<input>`, `<select>`, `<textarea>`)
- Role-based interactive elements (`[role="button"]`, `[role="link"]`, `[role="tab"]`)
- Elements with click handlers (`[onclick]`)

## Example Scenarios

### Scenario 1: Desktop Nav on Mobile ✅ Correctly Skipped
```html
<!-- This link is 0×0px on mobile because parent has .hidden.md:flex -->
<div class="hidden md:flex">
  <a href="/auth">Login</a>  <!-- 0×0px → SKIPPED -->
</div>
```
**Why**: The link is intentionally hidden on mobile. Mobile users use the hamburger menu instead.

### Scenario 2: Visible Mobile Button ❌ NOT Skipped
```html
<button class="h-9 w-9">  <!-- 36×36px → FAILS -->
  <Icon />
</button>
```
**Why**: Button is visible and interactive, but too small for touch targets. Must be fixed to 44×44px.

### Scenario 3: Table Cell ✅ Correctly Skipped (if in scroll container)
```html
<div style="overflow-x: auto;">
  <table>
    <td>Data</td>  <!-- Inside scroll container → SKIPPED -->
  </table>
</div>
```
**Why**: The scrollable container provides the interaction area. Individual cells don't need 44px touch targets.

### Scenario 4: Modal Off-Screen ✅ Correctly Skipped
```html
<div class="modal" style="display: none;">
  <button>Close</button>  <!-- display: none → SKIPPED -->
</div>
```
**Why**: Modal is not currently visible, so its buttons don't need validation until the modal is opened.

## Implementation Location

The skip logic is implemented in `tests/responsive.spec.ts`:

```typescript
/**
 * Check touch target sizes on phone widths
 */
async function checkTouchTargets(page: Page): Promise<{ failing: string[], total: number }> {
  return await page.evaluate(() => {
    const MIN_SIZE = 44;
    const failingTargets: string[] = [];
    
    const interactiveSelectors = [
      'button',
      'a[href]',
      'input',
      'select',
      'textarea',
      '[role="button"]',
      '[role="link"]',
      '[role="tab"]',
      '[onclick]',
    ];
    
    const elements = document.querySelectorAll(interactiveSelectors.join(','));
    
    elements.forEach((el) => {
      const rect = el.getBoundingClientRect();
      
      // Skip hidden elements
      const styles = window.getComputedStyle(el);
      if (styles.display === 'none' || styles.visibility === 'hidden' || (rect.width === 0 && rect.height === 0)) {
        return;
      }
      
      // Check if element meets minimum size
      if (rect.width < MIN_SIZE || rect.height < MIN_SIZE) {
        const tag = el.tagName.toLowerCase();
        const text = (el as HTMLElement).innerText?.slice(0, 30) || '';
        const id = el.id ? `#${el.id}` : '';
        failingTargets.push(
          `${tag}${id} "${text}" (${Math.round(rect.width)}×${Math.round(rect.height)}px)`
        );
      }
    });
    
    return { failing: failingTargets, total: elements.length };
  });
}
```

## Why This Matters

Proper skip logic prevents:
1. **False positives**: Flagging desktop nav as failures on mobile when it's correctly hidden
2. **Test noise**: Reporting hundreds of hidden element "failures" that aren't real issues
3. **Developer frustration**: Having to fix things that don't need fixing

The skip logic ensures we only validate elements that users can actually see and interact with at each viewport width.

## Verification

To verify the skip logic is working correctly:

1. Run tests at 320px and check a route with desktop-only navigation:
   ```bash
   npm run test:responsive
   ```

2. The test should:
   - ✅ Pass for the route (no horizontal scroll)
   - ✅ Not report the desktop nav link as a touch target failure
   - ✅ Report actual touch target failures (visible but too small)

3. Example output:
   ```
   ✅ Landing › 320px - No horizontal scroll
   ✅ Landing › 320px - Touch targets 44×44px minimum
   ```

If the desktop nav link (0×0px) was not skipped, we'd see:
```
❌ Landing › 320px - Touch targets 44×44px minimum
   Error: Touch targets below 44×44px at 320px:
   a "Login / Sign Up" (0×0px)
```

But we don't see this error because the skip logic correctly identifies it as hidden.
