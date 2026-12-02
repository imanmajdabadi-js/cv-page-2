# Content checklist (owned by the site owner)

The code ships with placeholders (foundations §5.4). This list covers everything only Iman can supply. Run `pnpm content:check` to see every remaining `TODO:` in the YAML. Before launch, `CONTENT_STRICT=1 pnpm build` must pass.

## Facts already confirmed by the RFP (seeded as real content)

- Name: **Iman Majdabadi**. Titles: **Frontend Developer / Creative Engineer**
- Background in **Law & International Law**, moving into software/UI engineering
- Graduated **1st in class at Bamdad Bootcamp**
- Companies: **Danesh va Fanavari Bamdad**, **Golpakhsh Aval / Golrang Industrial Group**, **Nami Gasht Iranian**, **Rashin Teb Salamat**
- Projects: **Legal Office Management System**, **IDICorp**, **Peygirino Client Dashboard**, **Rooz Persian ToDo**, **Advanced Sticky Note**
- Engineering layers: UI, State, Data, API, Architecture, Performance, Accessibility
- Closing CTA: _"Let's Build Something Meaningful."_

## Text to supply (`content/en/*.yaml`, then `content/fa/*.yaml`)

- [ ] Hero positioning statement (1–2 sentences)
- [ ] Law → Logic narrative copy (university, years, what made you switch)
- [ ] Bootcamp copy (year, cohort size if you want to say it)
- [ ] For each of the 4 companies: role title(s), start/end (`YYYY-MM`), 2–4 responsibilities/achievements, company website (optional)
- [ ] For each of the 5 projects: tagline, problem, solution, your role, tech stack, 2–4 architecture notes, year, demo URL, repo URL (or `null` if private)
- [ ] Engineering layers: a short description and the skills/tools for each of the 7 layers
- [ ] Human Side: editorial copy (interests, values, what you're like to work with)
- [ ] Contact: email address, LinkedIn URL, GitHub URL
- [ ] SEO: meta description (en + fa) and the share-image text

## Persian (`content/fa/*.yaml`)

- [ ] Native review of **every** `fa` file. They start as `_meta: { status: draft }`. Change it to `status: reviewed` once checked
- [ ] Confirm the Persian spelling of your name and titles
- [ ] Persian CTA equivalent of "Let's Build Something Meaningful."

## Images (put the files in `public/images/`, then update `content/shared/media.yaml`)

| Asset                                                | Used in  | Suggested spec                                                    |
| ---------------------------------------------------- | -------- | ----------------------------------------------------------------- |
| Portrait (hero), with background removed if possible | Ch 02–03 | PNG/AVIF, ≥ 2000px tall, transparent background preferred         |
| 3–6 editorial/personal photos                        | Ch 09    | ≥ 2400px long edge, landscape + portrait mix                      |
| Optional bootcamp photo                              | Ch 05    | ≥ 1600px                                                          |
| 4 company logos                                      | Ch 06    | SVG preferred (monochrome-friendly), else transparent PNG ≥ 512px |
| Screenshots, 2–4 per project                         | Ch 07    | 16:10, ≥ 1920px wide, PNG/AVIF                                    |
| Open Graph share image                               | SEO      | 1200×630 (one per locale, optional)                               |
| Favicon / app icon source                            | Site     | SVG or 1024px PNG                                                 |

Every image needs **alt text in both languages** (`content/en/media.yaml`, `content/fa/media.yaml`).

## Accounts / secrets (for deployment, task 21)

- [ ] Resend account, verified sending domain, and `RESEND_API_KEY`
- [ ] Inbox that receives contact messages (`CONTACT_TO_EMAIL`)
- [ ] Optional: Upstash Redis for rate limiting (`UPSTASH_REDIS_REST_URL`, `UPSTASH_REDIS_REST_TOKEN`)
- [ ] Domain name and Vercel project
- [ ] Later (task 20): WordPress URL with WPGraphQL + ACF installed
