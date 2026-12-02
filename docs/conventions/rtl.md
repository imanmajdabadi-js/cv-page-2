# RTL conventions (en LTR / fa RTL)

Every chapter and component must follow these rules. See foundations §2 rule 6.

## 1. Logical utilities only

Use `ms-* me-* ps-* pe-* start-* end-* text-start text-end` (and `border-s/e`, `rounded-s/e`, `inset-s/e`). Never `ml- mr- pl- pr- left- right- text-left text-right`.
ESLint (`no-restricted-syntax` in `eslint.config.mjs`) fails on these inside string and template literals in `src/`.

## 2. Directional icons and motion

- Flip icons with the `rtl:` variant (e.g. `rtl:-scale-x-100`), or
- call `useDirection()` from `src/lib/rtl.ts`: it returns `{ dir: 'ltr' | 'rtl', sign: 1 | -1 }`. Multiply horizontal offsets (GSAP `x`, transforms, camera x) by `sign`.
- Server code can use `getDirection(locale)` from the same module.

## 3. No letter-spacing on Persian

Persian letters join; tracking breaks shaping. `src/app/rtl.css` forces `letter-spacing: 0` under `[lang='fa']`, which overrides every `tracking-*` utility. Do not work around it.

## 4. Mixed-direction text

Wrap Latin brand names or numbers inside Persian copy in `<bdi>`. For user-supplied text use `dir="auto"`.

## 5. Numbers and dates

Always go through `src/content/format.ts` (task 03). Never call `toLocaleString` or `Intl.*` ad hoc.

## 6. Fonts

`<html>` sets `--font-display` / `--font-body`: Space Grotesk + Inter for `en`, Vazirmatn for `fa`. Use the `font-display` / `font-body` utilities, never a font family directly.
