# React component libraries (open core)

Eight libraries to borrow components from, checked 2026-12-11. Almost all are **open core**: a free tier
(usually MIT, with a public GitHub repo) plus a paid Pro tier. **Use the free tier unless the owner approves a
purchase**, and check the licence column before using a component in client work.

Most install the shadcn way (`npx shadcn@latest add @<registry>/<name>`, source copied into the project),
so they fit React + Tailwind + shadcn projects. For plain-HTML pages, use **cinematicux** (GSAP, see [motion.md](motion.md))
or the HTML/CSS versions on transitions.dev instead.

| Library | Good for | Free tier | Licence (free) | Install / agent hook | Repo |
|---|---|---|---|---|---|
| [affectUI](https://affectui.com) | **AI-agent UI**: agent trees, tool calls, traces, handoffs, approvals, activity logs; plus SaaS screens | 75 items | MIT | shadcn CLI, MCP server; one file each, no deps | `flohoeller/affectui` |
| [Evil Charts](https://evilcharts.com) | **Animated charts** (Recharts, Apache ECharts) styled for shadcn | all | MIT | copy/paste or shadcn | `legions-developer/evilcharts` |
| [Bencho](https://bencho.dev) | **Micro-interactions**: dials, toggles, sliders you can tweak live; 24 synthesized UI sounds | 41 blocks | MIT | copy a folder; MCP | `cabralorenzo/bencho` |
| [Transitions.dev](https://transitions.dev) | **UI transitions** (48+), HTML/CSS or React; a "motion skill" that teaches an agent the transitions and fixes janky motion | library + skills | own licence: use freely, even commercially; don't resell the library | skill (`transitions-dev`, `transitions-polish`), MCP | `Jakubantalik/transitions.dev` |
| [Kobra](https://kobra.systems) | 120+ **motion components** on Base UI + shadcn, with sound, keyboard support and RTL | 11 components | **personal use only** | shadcn; MCP + skills in Pro | none public |
| [BoardUI](https://boardui.com) | **Dashboards and agent apps**: 105 components, 19 chart cards, React Aria + TanStack Table | Starter set + a chat starter app | MIT | CLI, MCP | `BoardUI/boardui` |
| [Arc UI](https://uiarc.dev) | **Calm-motion** components and blocks (265 / 136), command palette, forms, tables | core set | MIT | `npx shadcn@latest add @uiarc/<name>`, MCP | `kuratlielia/uiarc` |
| [beUI](https://beui.dev) | **Animated components** for React/Next (Framer Motion) **and React Native** (Reanimated) | public library | MIT | `npx shadcn@latest add @beui/<name>`; motion-rules skill `npx skills add starc007/ui-components --skill beui`; MCP | `starc007/ui-components`, `starc007/beui-native` |

Pro prices seen 2026-12-11 (one-time unless noted): affectUI from $249, beUI $249 lifetime, Kobra $249
(solo) or per seat, Arc and BoardUI have Pro tiers too, and Transitions.dev has a Pro plan. Prices change:
check before quoting.

## Which one

- **Admin / backend / dashboard** (your app's admin, a CMS, an ops console): BoardUI for the shell and tables,
  Evil Charts for charts. Pair with a DESIGN.md ([our-apps.md](our-apps.md)) so it reads as one system.
- **Anything showing what an agent did** (runs, tool calls, approvals): affectUI.
- **Motion that feels finished**: Transitions.dev for page and state transitions, Bencho for tactile
  controls, Arc for quiet everyday components, beUI when the app is React Native too.
- Kobra only for personal or internal prototypes unless Pro is bought.

## Rules

1. **Tune to the tokens.** Restyle every borrowed component to the project's DESIGN.md (colour, radius,
   type, motion speed) so it reads native, not like the library's demo site.
2. **Reduced motion and keyboard are the floor.** Check that every animated component has a
   `prefers-reduced-motion` path and real focus states before it ships. Add them if missing.
3. **Sound off by default.** Bencho's and Kobra's interface sounds play only after a user turns them on.
4. **Don't install their skills or MCP servers globally** without a look first: they overlap `/impeccable`
   and each other. Read the skill, then use it for one task.
5. Keep Pro source out of public repos: paid licences like these normally forbid redistributing it (read
   the one you bought).
