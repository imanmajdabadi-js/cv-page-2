# REQUEST FOR PROPOSAL (RFP)

## Interactive 3D Scroll-Driven Portfolio & Digital Experience

**Client / Subject:** Iman Majdabadi — Frontend Developer & Creative Engineer  
**Document Version:** 1.0  
**Language:** English (Bilingual Content Readiness: English / Persian)

---

## 1. Executive Summary & Project Vision

### 1.1 Overview

Iman Majdabadi is seeking proposals from qualified creative engineering studios, senior WebGL/3D frontend developers, or specialized digital agencies to design and engineer a custom, interactive 3D personal portfolio website.

The objective is to transform a traditional resume into a continuous, scroll-driven digital narrative. Rather than presenting isolated, static webpage sections, the platform must guide visitors through a cohesive 3D world that dynamically morphs, deepens, and unfolds in response to user scroll and pointer interactions—telling the story of Iman’s transition from International Law to Frontend & Creative Engineering.

### 1.2 Core Design & Experience Principles

- **Unified Visual Motif:** A bespoke central 3D geometric/abstract motif must anchor the entire user journey, morphing continuously across 10 narrative chapters (e.g., abstract structure in the Hero, chronological path in Biography, orbital ring in Career History, modular system layers in Engineering Mindset) without becoming repetitive.
- **Strictly Silent Experience:** **Zero audio** (no background music, sound effects, or audio triggers) shall be used anywhere on the platform. All sensory engagement must rely exclusively on 3D camera choreography, lighting, shadows, depth/perspective, morphing geometry, kinetic typography, parallax, and micro-interactions.
- **User Agency & Zero Scroll-Jacking:** Scroll progression must map directly and reversibly to timeline/camera states (scrubbing forward on scroll down, backward on scroll up). The site must never trap users in unskippable animations or lengthy loading screens.

---

## 2. Scope of Work & Narrative Chapter Architecture

The vendor is responsible for UI/UX direction, 3D asset modeling/shader development, custom frontend engineering, headless CMS integration, performance optimization, and deployment across **10 sequential narrative chapters**:

| Chapter | Scene Name                      | Narrative Goal & Visual Direction                                                                                                                                                                                                 | Key Interactive & Camera Mechanics                                                                                                                                                                                                                                                                                                                                                                  |
| :------ | :------------------------------ | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- | :-------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------------- |
| **01**  | **The Digital Entrance**        | Full-viewport deep 3D space featuring a bespoke, brand-aligned central 3D object (geometric forms, digital lines, translucent layers—no generic stock models). Header integrated natively into the scene.                         | Subtle idle animation, cinematic camera angle, dynamic ambient lighting shifts, multi-depth background elements. Instant load (no blocking preloader).                                                                                                                                                                                                                                              |
| **02**  | **The Hero Identity**           | Brand anchor displaying **IMAN MAJDABADI** (_Frontend Developer / Creative Engineer_) with a concise positioning statement. Real portrait photography layered spatially into the 3D scene (not trapped in a flat card).           | Oversized custom typography, kinetic lines, and depth. **Desktop pointer interaction:** subtle camera tilt, object reaction, parallax shift, and reactive lighting.                                                                                                                                                                                                                                 |
| **03**  | **First Scroll Transformation** | Seamless cinematic transition out of the Hero into the biographical narrative without hard section cuts.                                                                                                                          | Camera pulls back smoothly; central 3D form begins morphing; typography deconstructs; portrait shifts into spatial depth; digital lines expand outward.                                                                                                                                                                                                                                             |
| **04**  | **From Law to Logic**           | Visualizes academic background in Law & International Law transitioning into Software & UI Engineering. Avoids clichés (no literal gavels/scales unless deeply abstracted).                                                       | Close-up camera pulls back as an ordered, rigid geometric structure (law/frameworks) unfolds into fluid digital networks and code grids, revealing _Frontend Developer_.                                                                                                                                                                                                                            |
| **05**  | **The Bootcamp Moment**         | Highlights graduating **1st in class** at **Bamdad Bootcamp** as the launchpad of the engineering career.                                                                                                                         | Spatial elements (code lines, geometric forms, real photography) converge along a motion path; camera zooms toward center; distinct visual badge/motif for 1st-place achievement.                                                                                                                                                                                                                   |
| **06**  | **Professional Orbit**          | Replaces standard timelines with an interactive 3D circular orbital system centered around Iman’s name/portrait.                                                                                                                  | Scroll rotates the 3D orbit sequentially through real company logos: **Danesh va Fanavari Bamdad**, **Golpakhsh Aval / Golrang Industrial Group**, **Nami Gasht Iranian**, and **Rashin Teb Salamat**. Floating detail panel displays roles/achievements. **Direct interaction:** Clicking or keyboard-selecting any logo smoothly focuses the camera on that node without forcing long animations. |
| **07**  | **The Project Universe**        | Showcases flagship products as spatial 3D panels/objects rather than repetitive grid cards: **Legal Office Management System**, **IDICorp**, **Peygirino Client Dashboard**, **Rooz Persian ToDo**, and **Advanced Sticky Note**. | Panels sit at varied Z-depths and move/rotate toward the camera on scroll. Selecting a project expands an inspection view with real screenshots, problem statement, role, tech stack, architecture notes, and live demo/repo links.                                                                                                                                                                 |
| **08**  | **The Engineering Layers**      | Demonstrates full-stack product thinking beyond surface UI.                                                                                                                                                                       | Exploded-view 3D multi-layered architecture separating into **UI Layer**, **State Layer**, **Data Layer**, **API Layer**, **Architecture**, **Performance**, and **Accessibility** as the camera navigates between them, before reassembling into a unified system.                                                                                                                                 |
| **09**  | **The Human Side**              | Shifts tone to a calmer, human-centric editorial layout featuring high-resolution personal photography.                                                                                                                           | Editorial typography paired with large photography, restrained Z-depth layering, and gentle motion to establish personal authenticity.                                                                                                                                                                                                                                                              |
| **10**  | **The Final Connection**        | Converges all prior visual paths, orbits, and lines into the central 3D motif’s final resolved form as the camera pulls back.                                                                                                     | Closing CTA (_"Let's Build Something Meaningful."_ or localized Persian equivalent), direct links (**Email, LinkedIn, GitHub**), and a functional **Contact Form** with real validation, submission states, success confirmation, and error handling.                                                                                                                                               |

---

## 3. Technical & Architectural Requirements

### 3.1 Headless CMS & Content Architecture (WordPress)

- **Decoupled Architecture:** WordPress shall be utilized strictly as a **Headless CMS** (via WPGraphQL or custom REST API endpoints) to manage structured content without dictating frontend markup, styling, or templates.
- **Manageable Content Types:** The CMS schema must allow the site owner to independently create, update, and reorder:
  1. Personal bio & Hero metadata
  2. Work experience entries (roles, dates, responsibilities, company logos)
  3. Portfolio projects (descriptions, problem/solution, architecture highlights, tech tags, screenshots, demo/GitHub URLs)
  4. Engineering layers & technical skills
  5. Editorial articles / blog posts (future-ready schema)
  6. Photography & media assets
  7. Contact details & form submission logs

### 3.2 Frontend & 3D Engineering Standards

- **Custom Engineering & Lean Dependencies:** The frontend must be built from scratch using a modern component framework (e.g., Next.js / React) paired with purpose-selected WebGL/3D and animation libraries (e.g., Three.js / React Three Fiber, GSAP / ScrollTrigger, Lenis). Third-party libraries must be justified by technical necessity—no bloated UI kits or trend-driven dependencies.
- **Dual Theme Support (Dark & Light Modes):** Both modes must be engineered as first-class visual experiences with smooth, interpolated transitions across CSS variables, 3D scene background colors, fog, material shaders, and directional/ambient lighting:
  - _Dark Mode:_ Deep spatial atmosphere, cinematic rim/ambient lighting, high-contrast 3D form definition.
  - _Light Mode:_ Bright, airy spatial environment, natural soft shadows, crisp typographic legibility, and preserved brand identity.
- **Bilingual / RTL Readiness:** Architecture should cleanly support English typography and potential Persian (RTL) content blocks or localized copy without breaking spatial layouts.

### 3.3 Responsive & Adaptive Experience Strategy

- **Desktop:** Full 3D scene depth, complex shader/lighting effects, multi-axis camera choreography, and subtle pointer-driven parallax/tilt.
- **Tablet:** Simplified camera paths, reduced concurrent scene geometry, and touch-adapted interactions.
- **Mobile:** Dedicated lightweight mobile experience preserving the 10-chapter scroll narrative while eliminating hover dependencies, constraining camera motion, substituting heavy 3D meshes with optimized geometries or hybrid 2D/2.5D layered fallbacks where necessary to guarantee smooth 60fps scrolling and crisp readability.

### 3.4 Non-Functional Requirements (Performance, Accessibility, SEO)

- **Performance:** Target Lighthouse Performance score ≥ 85 on desktop and ≥ 75 on mobile; smooth 60fps frame pacing during scroll scrubbing; compressed 3D assets (Draco/KTX2) and progressive asset streaming so First Contentful Paint (FCP) is immediate.
- **Accessibility (a11y):** Full keyboard navigation (specifically across Chapter 06 Orbital nodes, Chapter 07 Project inspection views, theme switcher, and contact form); semantic HTML overlay synchronized with WebGL canvas; support for `prefers-reduced-motion` (providing a low-motion/static spatial fallback).
- **SEO & Metadata:** Server-side rendered (SSR) or statically generated (SSG) semantic DOM layer ensuring search engines can index all project details, work history, and biographical text despite the WebGL canvas.

---

## 4. Deliverables

1. **Creative Direction & Interactive Prototype:** Moodboards, 3D motif concept renders, lighting studies (Dark/Light), and interactive scroll-pacing wireframes/prototypes.
2. **Custom 3D Assets & Shaders:** Source files (`.blend`/`.glb`) and custom GLSL shaders optimized for real-time web rendering.
3. **Frontend Application Codebase:** Clean, modular, documented source code repository (Git) with TypeScript support and responsive implementations.
4. **Headless WordPress Setup:** Custom post types, ACF/custom fields, API endpoints, and CMS user guide for content management.
5. **QA, Optimization & Deployment:** Cross-browser/cross-device testing report, performance profiling audit, and production deployment configuration.

---

## 5. Proposal Submission Guidelines & Evaluation Criteria

### 5.1 Required Proposal Contents

Interested vendors must submit:

1. **Relevant Portfolio:** 2–3 live examples of custom WebGL, Three.js, or scroll-driven interactive websites engineered by the team.
2. **Technical Approach:** Proposed frontend stack, 3D rendering strategy, mobile fallback plan, and WordPress headless integration method.
3. **Project Timeline & Milestones:** Phased schedule covering Design/3D Prototyping, Core Engineering, CMS Integration, QA/Optimization, and Launch.
4. **Cost Breakdown:** Fixed-price or milestone-based quote detailing design, 3D asset creation, frontend development, and CMS setup.

### 5.2 Evaluation Criteria

- **Creative & Motion Execution (35%):** Ability to deliver bespoke, cinematic scroll choreography without relying on templates.
- **WebGL & Frontend Performance Engineering (30%):** Demonstrated mastery of 60fps rendering, asset optimization, and mobile responsiveness.
- **Architectural Cleanliness (20%):** Maintainable codebase and clean headless WordPress decoupling.
- **Timeline & Budget Alignment (15%):** Realistic delivery milestones and transparent pricing.
