[![Piyush Agarwal, Software Engineer. Open the live portfolio.](docs/assets/home.jpg)](https://piyush.dumpydon.workers.dev/)

<p align="center">
  <strong><a href="https://piyush.dumpydon.workers.dev/">Visit the portfolio ↗</a></strong>
  &nbsp; · &nbsp; <a href="https://piyush.dumpydon.workers.dev/#projects">Explore projects</a>
  &nbsp; · &nbsp; <a href="https://github.com/dumpydon/ResumeCV">Résumé</a>
  &nbsp; · &nbsp; <a href="https://www.linkedin.com/in/piyushagarwaliitd/">LinkedIn</a>
  &nbsp; · &nbsp; <a href="mailto:apiyush171@gmail.com">Email</a>
</p>

I’m Piyush, a software engineer in New Delhi. I build tools that help people investigate incidents, explore algorithms, and get work done on a Mac. This portfolio brings together ten projects and the engineering decisions behind them.

## A walk through PathForge

[Draw a maze](https://pathforge.dumpydon.workers.dev/), add a few expensive tiles, and watch A\* and Dijkstra search the same grid. How do you replay a search at a different speed without changing its result?

On the [portfolio](https://piyush.dumpydon.workers.dev/#projects), open **PathForge → Behind the Build** to see how I separated the search algorithm from the animation. Every project has its own notes on what worked, what broke, and what I’d change.

<p align="center">
  <a href="docs/assets/pathforge.jpg"><img src="docs/assets/pathforge.jpg" width="49%" alt="PathForge card with a route traced across a weighted grid"></a>
  <a href="docs/assets/engineering-notes.jpg"><img src="docs/assets/engineering-notes.jpg" width="49%" alt="PathForge engineering notes on deterministic playback and large grids"></a>
</p>

## Selected work

| Project | Try it | Source |
| :--- | :--- | :--- |
| **[TraceLens](https://tracelens-seven.vercel.app/)** | Trace a failure from a deployment to the log lines that explain it. | [Code](https://github.com/dumpydon/TraceLens) |
| **[PathForge](https://pathforge.dumpydon.workers.dev/)** | Compare four search algorithms on terrain you design. | [Code](https://github.com/dumpydon/PathForge) |
| **[Jevon](https://jevon.dumpydon.workers.dev/)** | Inspect which phrases in a customer review trigger an escalation. | [Code](https://github.com/dumpydon/jevon) |
| **[LimitX](https://limitx.dumpydon.workers.dev/)** | Replay a simulated order book and see which order wins a price tie. | [Code](https://github.com/dumpydon/limitx) |
| **[DayPilot](https://daypilot.dumpydon.workers.dev/)** | Review an agent’s proposed changes across apps before approving them. | [Code](https://github.com/dumpydon/daypilot) |
| **[LeetVis](https://leetvis.vercel.app/)** | Find gaps in LeetCode practice by topic and difficulty. | [Code](https://github.com/dumpydon/LeetVis) |
| **[Vigil](https://vigil.dumpydon.workers.dev/)** | Log job applications from the Mac menu bar and track a daily goal. | [Code](https://github.com/dumpydon/vigil) |
| **[Glee](https://glee.dumpydon.workers.dev/)** | Keep a Mac awake for a long build or download. | [Code](https://github.com/dumpydon/glee) |
| **[Cue](https://cue.dumpydon.workers.dev/)** | Ask a question about a screen, live transcript, or notes on macOS. | [Code](https://github.com/dumpydon/cue) |
| **[WoiseX100](https://voice100x.dumpydon.workers.dev/)** | Interview a voice agent about my work by speaking or typing. | [Code](https://github.com/dumpydon/WoiseX100) |

## Inside the portfolio

**Pull the bulb** in the upper right to switch themes. The reveal follows the moving glass, even if you release the cord mid-swing. You can also click the bulb or focus it and press Enter or Space.

<details>
<summary>Preview the light theme</summary>

[![Piyush Agarwal’s homepage in light mode](docs/assets/light.jpg)](https://piyush.dumpydon.workers.dev/)

</details>

- **[Light and motion](components/scene/)** — A WebGL2 shader moves the colored field against the scroll direction behind fixed glass ribs. CSS supplies the fallback. Reduced motion turns off the pendulum, smooth scrolling, animated field, and circular reveal.
- **[Project cards](docs/project-stack-rendering.md)** — Each card uses a pair of glow textures. A small scroll buffer keeps the active glow stable when you reverse direction. Covered videos pause.
- **[Visitor count](docs/visitor-counter.md)** — Cloudflare D1 stores hashes of random browser IDs. The footer counts distinct browser IDs without storing IP addresses in D1.

The background, reverse scroll, and hanging light draw inspiration from [Shashank’s portfolio](https://shashankdev03.me/), adapted with permission.

## Run locally

Use Node.js 22 or newer and npm.

```sh
git clone https://github.com/dumpydon/piyush.git
cd piyush
npm ci
npm run dev
```

Open [localhost:4321](http://localhost:4321/). Local visits stay in memory. Edit [profile links](data/profile.ts) and [project entries](data/projects.ts) to update the content.

## Deployment

**[piyush.dumpydon.workers.dev](https://piyush.dumpydon.workers.dev/)** runs on Cloudflare Workers. [OpenNext](open-next.config.ts) bundles the Next.js application, and [Wrangler](wrangler.jsonc) binds the static assets and the `piyush-visitors` database to the `piyush` Worker.

From a clean checkout of `main`, an authorized maintainer can verify and publish a release with the following commands. Review [pending database migrations](docs/visitor-counter.md#production) first if the schema changed.

```sh
npm ci
npm run lint
npm run typecheck
npm run deploy
```

The deploy script builds and publishes the Worker. For a local production build without publishing, run `npm run build` followed by `npm start`. For a fork, change the Worker name and D1 database in [wrangler.jsonc](wrangler.jsonc). Set `NEXT_PUBLIC_SITE_URL` in your build environment using [.env.example](.env.example) as a guide.
