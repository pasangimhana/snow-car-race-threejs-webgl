# Lambo vs Snowman

![The green Lamborghini on the mountain road](stills/snow-lambo.jpg)

A Christmas racing film drawn in the browser with three.js and hand-written GLSL (WebGL2, no build step). A green Lamborghini chases a red Porsche through the snow in one take, and a snowman stands in the wrong place.

| | |
| --- | --- |
| ![Both cars](stills/snow-side-by-side.jpg) | ![The snowman](stills/snow-snowman.jpg) |
| ![The Lamborghini hits the snowman](stills/snow-hit.jpg) | ![His head lands on the Porsche](stills/snow-head-on.jpg) |
| ![The gear paddle](stills/snow-paddle.jpg) | ![The grey clay part](stills/snow-clay.jpg) |
| ![The Porsche](stills/snow-porsche.jpg) | ![The carrot](stills/snow-carrot.jpg) |

The forest version:

| | |
| --- | --- |
| ![Both cars in the forest](stills/forest-side-by-side.jpg) | ![The Lamborghini in the forest](stills/forest-lambo.jpg) |
| ![The snowman in the forest](stills/forest-snowman.jpg) | ![His head lands on the Porsche](stills/forest-head-on.jpg) |

## The whole film

Snow mountains, first to last:

![The snow mountains film in 91 pictures](stills/snow-whole-film.jpg)

Forest:

![The forest film in 91 pictures](stills/forest-whole-film.jpg)

## The two versions

Each is complete in its own folder:

| Folder | What it is |
| --- | --- |
| `forest/` | the road through the snowy forest, with our own Lamborghini and the snowman ending |
| `snow-mountains/` | the newer one: an Alpine pass over an open valley, same cars, same ending |

## Watch it

    cd forest            # or snow-mountains
    python3 serve.py 5390

Then open http://localhost:5390 in Chrome. Space plays, the arrow keys step one picture, F is full screen, M the sound. The first load takes a while: it reads several hundred MB.

## What is where (in both folders)

- `js/cut.js` the shot list, `js/stage.js` puts a picture together, `js/post.js` lens, blur and colour
- `js/lambo/` our Lamborghini, built in JavaScript; `js/car.js` how both cars and the driver are drawn
- `js/world.js`, `js/plants.js`, `js/trees.js`, `js/alps.js` the land; `js/snowman.js` and `js/man_*.js` the snowman; `js/clay.js` the grey clay part
- `data/` shapes, movement and sky as plain numbers. Files over GitHub's limit lie in pieces (`name.0`, `name.1`), which `js/big.js` joins while loading
- `tools/` `node tools/shoot.mjs 300,1060` draws single pictures, `node tools/export.mjs film.mp4 1636 3840` the whole film (needs `npm install`, Chrome, ffmpeg and the server on port 5390)

`scripts/` holds the Python that shaped the Porsche, the mountains, the sky, the snow banks and the sound. They are here to read; some need source pictures that are not in this repo.

## Before this is made public

- Lamborghini and Porsche names and badges are trademarks.
- The film began as a remake of a post by @hudson_gri on X: credit them.

Three.js is under the MIT licence, see `licences/`. Textures are based on pictures made with Google Flow (Nano Banana); the prompts are in [PROMPTS.md](PROMPTS.md). The old opening's walk (`data/walk.*`) comes from the free Carnegie Mellon motion library.
