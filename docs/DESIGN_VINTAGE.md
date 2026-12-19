# EduPlatform visual design: European vintage, warm tones

Design direction for the whole frontend (public pages, learning pages, dashboard, AI tutor and Studio). The aim is the feel of an old European library or reading room: ivory paper, brown ink, bordeaux leather, brass details, serif type. It must stay a modern, fast, accessible web app: the vintage feel comes from colour, type, rules and small details, never from heavy textures, fake aging, script fonts or slower layouts.

## 1. Principles

1. Paper and ink. Backgrounds are warm ivory paper, text is brown-black ink. No pure white, no pure black, no cool greys anywhere.
2. One strong colour. Bordeaux is the only saturated colour for actions and links. Brass is the accent for highlights, badges and ornaments. Olive is for success states only.
3. Type does the decorating. Serif headings, small-caps labels, thin rules and generous margins carry the style. Ornaments are rare and small.
4. Square, printed shapes. Small radius (4px), 1px rules, flat surfaces. Shadows are faint and warm, used only for things that float (menus, dialogs, the chat panel).
5. Readable first. Every text and background pair meets WCAG AA (4.5:1 body, 3:1 large text and UI borders). Vietnamese diacritics must render in every font.

## 2. Colour tokens

Replace the current teal / zinc / stone / amber palette with these semantic scales in `frontend/tailwind.config.ts`. Measured contrast is against `paper-50`.

| Token | Hex | Use | Contrast on paper-50 |
|---|---|---|---|
| paper-50 | #FBF7EF | Page background | - |
| paper-100 | #F5EEDF | Section bands, table header, hover fills | - |
| paper-200 | #EADFC8 | Muted fills, progress track, selected rows | - |
| paper-300 | #DCCBA9 | Rules and borders | - |
| card | #FFFCF6 | Cards, inputs, panels | - |
| ink-900 | #2A1F18 | Headings, primary text | 15.0 |
| ink-700 | #4A3A2F | Body text | 10.1 |
| ink-600 | #5E4B3E | Secondary text | 7.7 |
| ink-500 | #76614F | Captions, meta (not on paper-200) | 5.5 |
| ink-400 | #9C8774 | Disabled text, placeholders, decorative only | 3.2 |
| primary-50 | #FBF1EF | Tinted backgrounds | - |
| primary-100 | #F3DCD7 | Selected/active fills | - |
| primary-200 | #E6B7AE | Focus ring outer, soft borders | - |
| primary-500 | #9A3F33 | Hover borders, chart series | - |
| primary-600 | #82302A | Buttons hover, links hover | 8.2 |
| primary-700 | #6E2722 | Primary buttons, links, active nav | 9.9 |
| primary-800 | #561E1B | Pressed state | - |
| primary-900 | #431816 | Dark bands with paper text | - |
| accent-100 | #F4E6C4 | Badge and highlight fills | - |
| accent-200 | #E9D3A0 | Brass text on dark bands | 10.9 on ink-900 |
| accent-500 | #B8862F | Ornaments, rules, stars, chart series | decorative |
| accent-600 | #94702A | Large text or borders only | 4.3 |
| accent-700 | #7A5A1C | Brass text on light backgrounds | 5.9 |
| olive-100 | #E3E8D3 | Success fill | - |
| olive-700 | #3F5A2E | Success text, completed lessons | 7.2 |
| danger-100 | #F6DDD7 | Error fill | - |
| danger-700 | #A12A1F | Error text and destructive buttons | 6.9 |
| ink-950 | #1C140F | Footer background | - |

Text on primary-700 buttons uses `card` (#FFFCF6), contrast 10.4.

Chart series order (recharts): primary-700, accent-500, olive-700, #4A5F7A (slate blue), ink-500.

The shadcn CSS variables in `frontend/src/global.css` (`--background`, `--primary`, `--ring`, `--border`, ...) must map to the same values so Radix toasts and tooltips match.

## 3. Typography

Fonts from Google Fonts, all with the Vietnamese subset:

| Role | Family | Weights | Notes |
|---|---|---|---|
| Display and headings | Playfair Display | 500, 600, 700, italic 500 | h1 to h3, course titles, hero |
| Body and UI | Source Serif 4 | 400, 600, italic 400 | optical size axis on; body, buttons, forms, tables |
| Labels | Source Serif 4, small caps | 600 | `font-variant-caps: all-small-caps; letter-spacing: .06em` for eyebrows, nav, table headers, badges |
| Code | Source Code Pro | 400, 500 | unchanged |

Scale (rem): display 3.0 / h1 2.25 / h2 1.75 / h3 1.375 / h4 1.125 / body 1.0625 (17px, line-height 1.65) / small 0.9375 / caption 0.8125. Headings: line-height 1.15, letter-spacing 0, weight 600. Long-form lesson and article text: max width 68ch, `hanging-punctuation: first`, old-style figures (`font-variant-numeric: oldstyle-nums`). Tables, prices, progress and stats use lining tabular figures.

Hero and page titles may use the Playfair italic for one emphasised word, for example "Học cùng *gia sư* AI". Use it at most once per screen.

## 4. Shape, rules and surfaces

- `--radius: 0.25rem`. Pills (badges, chips) use 9999px only for status chips; buttons are not pills.
- Borders: 1px paper-300. Section dividers: a 1px rule, or the double rule (1px, 3px gap, 1px) for page headers and the footer top.
- Cards: `card` background, 1px paper-300 border, no shadow at rest. Hover on clickable cards: border primary-500 and a 2px translate-free inset line at the top in accent-500 (use `box-shadow: inset 0 2px 0`). No lift animation.
- Floating layers (menus, dialogs, toasts, AI chat panel): shadow `0 1px 2px rgb(42 31 24 / .08), 0 8px 24px rgb(42 31 24 / .10)`.
- Paper grain: one very faint SVG noise on `body` only (opacity about .035, background-blend multiply), as a data URI in CSS. It must not appear on cards or inputs and must not affect text contrast. Respect `prefers-reduced-transparency` by removing it.
- Images and course thumbnails: `filter: sepia(.12) saturate(.92)`; full colour on hover is not needed.
- Focus: 2px solid primary-700 outline with 2px offset, on every interactive element.

## 5. Ornaments

- Section ornament: centred rule with a small brass diamond in the middle (CSS only: two 1px lines and a rotated 6px square in accent-500). Used between home page sections and above the footer. At most one per section.
- Eyebrow labels above headings: small caps, accent-700, for example "KHÓA HỌC NỔI BẬT".
- Drop cap on the first paragraph of article pages only: Playfair 600, 3 lines tall, primary-700.
- No emoji, no clip-art, no fake stains or torn paper, no script or blackletter fonts.

## 6. Components

| Component | Spec |
|---|---|
| Primary button | primary-700 bg, `card` text, small caps 600, padding 10px 18px, radius 4px; hover primary-600; active primary-800; disabled opacity .55 |
| Secondary button | card bg, 1px ink-700 border, ink-900 text; hover paper-100 |
| Ghost / link button | primary-700 text, underline offset 3px on hover |
| Destructive button | danger-700 bg, `card` text |
| Inputs, selects, textareas | card bg, 1px paper-300 border, ink-900 text, placeholder ink-400; focus border primary-700 plus focus ring; error border danger-700 and message below in danger-700 |
| Navbar | paper-50 bg, bottom double rule; logo in Playfair; nav links small caps ink-700, active link primary-700 with a 2px accent-500 underline |
| Footer | ink-950 bg, paper-100 text, accent-200 headings, top double rule in accent-500 |
| Course card | thumbnail with the sepia filter, eyebrow with category, Playfair title, meta in ink-500, price in tabular figures; level badge |
| Level badge | BEGINNER olive-100/olive-700, INTERMEDIATE accent-100/accent-700, ADVANCED primary-100/primary-700; small caps |
| Progress bar | track paper-200, fill primary-700, 6px tall, square ends |
| Tables (Studio) | header paper-100 with small caps ink-600; rows separated by 1px paper-300; hover paper-100; numbers tabular |
| Studio sidebar | paper-100 bg, right border paper-300; active item primary-700 text with a 3px left bar in accent-500 |
| Tabs | small caps; active tab primary-700 with 2px accent-500 underline |
| Toasts and tooltips | tooltip ink-900 bg with paper-50 text; toast card style with a 3px left bar coloured by status |
| Quiz options | card rows; selected primary-100 fill with primary-700 border; correct olive; wrong danger |
| AI tutor (chat page and lesson widget) | assistant messages on card with a thin accent-500 left rule and Source Serif body; user messages paper-200 right aligned; citation links `[n]` as small superscript primary-700; streaming caret in primary-700; panel header in Playfair "Gia sư AI" |
| Empty states | centred section ornament, Playfair italic line, one secondary action |
| Skeletons | paper-200 blocks, no shimmer (respect reduced motion) |

## 7. Motion

Only opacity and colour transitions, 150 to 200ms ease-out. Keep the existing `animate-rise-in`, shortened to 6px travel. Everything respects `prefers-reduced-motion`.

## 8. Page layouts

The old layouts are replaced, not restyled. Grid: 12 columns, max width 1200px (reading pages 720px), gutters 24px desktop and 16px mobile. Every page works from 360px wide upward.

| Page | Layout |
|---|---|
| Home | Editorial masthead: eyebrow, large Playfair headline with one italic word, short lede, two buttons, and on the right a framed "plate" (a course thumbnail or illustration in a thin double frame with a caption in small caps). Below: a band of three numbered principles (I, II, III in Playfair) on paper-100; featured courses as a 3-column catalogue; a section on the AI tutor shown as a reading-desk mockup of a chat with citations; latest articles as a two-column "journal" list with dates in small caps; footer. Section ornaments between bands. |
| Courses catalogue | Library catalogue: page header with double rule, search field and filters (category, level, price) in a left column on desktop and a collapsible panel on mobile; results as cards in a 3-column grid, with result count in small caps. |
| Course detail | Book title page: centred eyebrow (category), Playfair title, instructor "by ..." in italic, level badge and meta row; right column sticky purchase/enrol card with price in tabular figures. Below: "Contents" styled like a table of contents with section numbers in Roman numerals, lesson titles with dotted leaders to the duration, free previews marked in small caps. |
| Lesson (learn) | Reading room: left contents sidebar (collapsible on mobile) with progress, centre reading column at 68ch with lesson title, video in a thin frame, lesson text in `.prose-vintage`; bottom navigation previous/next and "Mark as complete". The AI tutor opens as a side panel styled as a writing desk card. |
| Quiz | One question per fieldset, option rows as described in components, result as a certificate-like card with score in large Playfair figures. |
| Articles list / article | Journal: list with date, title, excerpt, reading time; article page is a single reading column with drop cap, pull quotes in Playfair italic, and the author block at the end. |
| Dashboard | Study ledger: greeting in Playfair, stat cards (lessons finished, streak, time) with big tabular figures, "continue reading" list with progress bars, learning path as a numbered timeline with weeks. |
| AI assistant page | Two columns: conversations list (left, paper-100) and the conversation (right). Messages as described in components; composer at the bottom as a card with a serif textarea; suggested prompts as small-caps chips. |
| Login / Register | Split screen: left a paper-100 panel with a quote in Playfair italic and the logo; right the form card. Mobile: form only. |
| Payment result, 404 | Centred card with ornament, Playfair heading, one action. |
| Studio (teacher/admin) | Same theme, denser: sidebar navigation, page header with double rule, tables and forms per the component table, editors in cards. Keep it calm and efficient; ornaments are not used in Studio. |

## 9. Rebuild contract

The visual layer is rebuilt; behaviour is not touched.

- Keep: routes, `frontend/src/lib/*` (API client, auth, streaming, i18n), hooks, data fetching, form validation, payment, quiz grading flow, SSE chat handling.
- Keep every accessible contract the E2E suite relies on: roles, landmark roles, `aria-label`s, form labels and visible button and heading texts (for example "Ask AI", "Send", "Stop", "Mark as complete", "Submit answers", "Sign In", "Sign Up", "Start learning", dialog names, the `log` and `status` regions). If a test selects by a CSS class (`.card`), keep that class on the equivalent element.
- UI strings stay as they are (language switcher included); only add new strings through the existing i18n mechanism.

## 10. Implementation notes

- Rename the Tailwind palette to the semantic names above (`paper`, `ink`, `primary`, `accent`, `olive`, `danger`) and replace every `teal-*`, `zinc-*`, `stone-*`, `amber-*` class and hard-coded hex colour in `frontend/src` with the matching token. Remove the old scales so nothing falls back to them.
- Shared classes (`.card`, `.btn-primary`, `.btn-secondary`, plus new `.btn-ghost`, `.btn-danger`, `.input`, `.eyebrow`, `.ornament`, `.prose-vintage`) live in `global.css` under `@layer components`.
- Update `index.html` fonts and `theme-color` (#FBF7EF), and `BrandLogo` colours.
- No new npm dependencies.
