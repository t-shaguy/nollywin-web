# Responsive Design Rules

**Status**: ACTIVE - Every screen must comply before it's marked done.

## Requirement

Every new or changed screen must pass the responsive check at 320, 360, 390, 768, 1024 and 1440 px before it is reported as done, and the report must include the proof.

## Breakpoints and Test Widths

- **320 px**: Minimum phone width (iPhone SE)
- **360 px**: Common Android phone
- **390 px**: iPhone 12/13/14 Pro
- **768 px**: Tablet portrait
- **1024 px**: Small laptop / tablet landscape
- **1440 px**: Desktop

Also test:
- Landscape phone: 844x390 px
- 200% browser zoom at 1280 px wide

## Rules

### Layout

- **No horizontal scrolling** of the page at any width. The only horizontal scrolling allowed is inside a table or code card, with a visible scroll hint.
- **Mobile first**: Base styles are for phones, wider screens add layout with `sm/md/lg/xl`.
- No fixed pixel widths on layout containers (use `max-w-*`, `w-full`, `min-w-0`, flex and grid with wrapping).
- Long words, emails, references and numbers must not push a container wider (use `min-w-0`, `break-words` or truncate with a title tooltip).

### Viewport Units

- Use `dvh` (or `svh`) for full-height layouts, never plain `100vh` on mobile.
- Respect safe areas (`env(safe-area-inset-*)`) for fixed headers, footers and bottom bars.
- Sticky or fixed bars must never cover content or the on-screen keyboard's focused field.

### Touch Targets

- Every button, link, tab, icon button and form control is at least **44x44 px** on touch widths.
- At least **8 px spacing** between touch targets.
- Do not rely on hover: every hover action must also work with tap and keyboard.

### Forms

- Inputs use at least **16px font** on phones (prevents iOS zoom on focus).
- Use the right `inputMode`, `type` and `autocomplete`.
- Labels stay visible.
- Error messages sit next to their field and do not shift the layout.

### Navigation

- Admin sidebar becomes a slide-in drawer with menu button below 1024 px (focus trap, Esc and overlay close, scroll lock).
- Player navigation works on every width, including very short landscape phones.

### Modals and Drawers

- On phones: full-width bottom sheets (max 90dvh, inner scroll, close button always reachable, sticky action bar).
- From 768 up: centred dialogs or side drawers.
- Page behind does not scroll while modal/drawer is open.

### Tables

- Keep shared table rules (nowrap cells, scroll inside the card).
- Below 768 px: horizontal scroll with sticky first column, OR switch to stacked cards.
- Never squeeze columns until text breaks.

### Filters and Controls

- Filter bars wrap into a tidy grid on phones, or collapse into a "Filters" sheet with count badge.
- Chips wrap.
- Pagination controls wrap and stay tappable.

### Typography

- No text below **12px**.
- Body text at least **14px** on phones.
- No clipped or overlapping text.
- Line lengths stay readable on wide screens (use max content width on desktop).
- Use `rem`, not `px`, for text sizes (honours OS text scaling).

### Media

- Images, videos and charts are fluid (`max-w-full`, aspect-ratio boxes).
- Draw tickets, cards and tiles reflow without overlap (single column at 320, more columns as space allows).

### Accessibility

- Honour `prefers-reduced-motion`.
- Contrast stays at least AA at every size.
- Focus rings stay visible.

### Feature Availability

- Do not hide important features on phones.
- If something must be reduced, move it into a menu or sheet instead of removing it.

## Forbidden Fixes

- **Do NOT** use `overflow-x: hidden` on body or html as a fix.
- **Do NOT** rely solely on horizontal scrolling for page content.
- **Do NOT** use fixed pixel widths for containers.

## Automated Testing

Run `npm run test:responsive` to verify compliance. The test checks:
- No horizontal page scroll
- No elements wider than viewport (except inside scrollable containers)
- Touch targets meet 44x44 px minimum on phones
- No clipped or overlapped text in key components
- No console errors
- Modals/drawers work at all widths

## Proof Requirements

Before marking work complete, provide:
1. Route inventory table with pass/fail per width
2. Playwright test output showing zero failures
3. Screenshots at 390 and 1440 px
4. At least one 320 px screenshot of the densest screen
5. "Before" screenshots for anything that was broken
6. Clean typecheck, lint and build output
