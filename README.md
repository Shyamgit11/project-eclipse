# Project Eclipse: The Last Frequency

A third-person, open-world mystery that runs in the browser. It is 2049. For a moment at 17:42 the network that runs the city of Novara held its breath, and 3,114 people were gone when it let go. One of them is Lena Cross. Her brother Aiden has the radio she built, and it can hear what the network kept.

This first chapter is one full district, **Novara Central**.

**[Play it in your browser](https://shyamgit11.github.io/project-eclipse/)** on a computer with a keyboard and mouse.

![Aiden Cross facing the memorial ring in Novara at night](public/share.jpg)

## Run it

```
npm install
npm run dev       # development server
npm run build     # static site in dist/
npm run preview   # serve the build
npm run build:crazygames   # build for CrazyGames, in dist-crazygames/
```

You need Node 22 or newer and a desktop browser with WebGL 2. The build uses relative paths, so `dist/` works on any static host, including GitHub Pages.

## What is in it

- **City**: 81 blocks streamed in around the player, with procedural facades, parallax room interiors, a harbour, a market, a garden block and four rooms you can enter. Street objects are solid: collision is generated from the same shapes that are drawn
- **Story**: five missions, three endings, three side stories and 12 echoes to find with the receiver
- **People**: 48 residents with names, jobs, moods, daily routines and memory of what you said, plus seven story characters
- **Driving**: three cars on ray-cast suspension, traffic that obeys signals
- **Systems**: day and night, five kinds of weather, stealth against drones, shops, prices that move, property, a business share, nine skills, saves
- **Rendering**: HDR pipeline with planar reflections, soft shadows, ambient occlusion, bloom, depth of field, motion blur, ACES tone mapping and grading

## Controls

| Key | Action |
| --- | --- |
| W A S D, mouse | Move, look |
| Shift, Space, C | Sprint, jump or handbrake, crouch |
| E | Interact |
| F and mouse wheel | Listen and tune the receiver |
| G | Throw a decoy pinger |
| Tab, M, J, K | Inventory, map, journal, skills |
| R | Right the car |
| Esc or P | Pause |

## Code map

| Folder | What it does |
| --- | --- |
| `src/game.ts` | Game director: loop, camera, missions, saving |
| `src/world` | City, interiors, sky and weather, physics |
| `src/actors` | Player, residents, cars, traffic, drones |
| `src/gfx` | Materials, textures, post-processing |
| `src/data/story.ts` | Dialogue, missions, echoes, items, endings |
| `src/systems` | Sound (all synthesised), saves and settings |
| `src/ui` | React interface |

I built this using AI for assistance.

Third-party work is listed in [CREDITS.md](CREDITS.md).
