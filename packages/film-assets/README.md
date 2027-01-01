# Film assets

The characters, places and scenes made for Lucas's short films. This folder is their home. [lucaszanoni.com/studio](https://lucaszanoni.com/studio/) shows every asset in it.

## Add an asset

Make one folder here. The site finds it by itself and publishes it on the next push to `main`.

| File                                                  | Needed           | What it holds                                                                                                               |
| ----------------------------------------------------- | ---------------- | --------------------------------------------------------------------------------------------------------------------------- |
| `about.json`                                          | Yes              | Title, text, place in the gallery and credits                                                                               |
| `poster.jpg`                                          | Yes              | The gallery picture, 1600x1000                                                                                              |
| `stage.ts`                                            | For a live asset | A default function that draws into `room.box`; see `kit/room.ts`                                                            |
| `film.mp4`                                            | For a film       | Plays when there is no `stage.ts`, or when a browser cannot draw it                                                         |
| `look.json`, `curtain.png`, `cover.jpg`, `frames.jpg` | Yes              | The page's colours, curtain and moving thumbnail. `python3 look.py FOLDER` draws them all from the film, or from the poster |

`"plays": true` in `about.json` marks a live piece that is a film with an end: it stands among the films, by its `order`.

Look at `astolfo/stage.ts` for a model file, `girl/stage.ts` for a character built by code and `heron/stage.ts` for a drawn scene.

This repository is public. Add only what we made or may share, and name every author in `about.json`.

The other films, `references/` and `pictures/` come from the private video library, written here by its `sessions/showcase/publish.py`. Change them there. It also sets the `order` of every film, best first, from its `sessions/showcase/films.json`. `references/list.json` holds post numbers only: X plays the posts. The small pictures in `references/styles/` are from [Lemo Opuscar](https://github.com/lemomo-ai/lemo-opuscar), MIT.

## Shared code

- `kit/`: buttons, the drawing loop and the canvas player.
- `pilot/`: skeleton, head and hands from [anime-pilot](https://github.com/andrewtdiz/anime-pilot) by andrewtdiz, MIT. Its licence is in the folder.
- `clearing/` starts from [anime-meadow](https://github.com/andrewtdiz/anime-meadow) by andrewtdiz, MIT. Its licence is in the folder.

`astolfo/astolfo.glb` is "Astolfo School uniform" by [Dystopia](https://sketchfab.com/3d-models/astolfo-school-uniform-0eb42d074fd34932be56fe92ab693cfd), CC BY 4.0, changed by us. The character belongs to TYPE-MOON.

## See it

```bash
corepack pnpm --filter @platform/studio dev
```
