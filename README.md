# All Media

**[Open All Media on my site](https://teejmcgovern.com/#all-media)** · [Try the eight-print demo](https://thomasjmcgovern.github.io/all-media/) · [See my projects](https://teejmcgovern.com/work)

I wanted to browse my work the way I sort through a stack of prints. The full gallery brings together photos, websites and films. For this repo I picked eight images from five projects, starting with Giovanni’s rack of hand-dyed jackets.

<p align="center">
  <a href="https://teejmcgovern.com/#all-media"><img src="https://teejmcgovern.com/studio/media/grid-imp-of-the-perverse.webp" width="28%" alt="Hand-dyed jackets from Imp of the Perverse"></a>
  <a href="https://teejmcgovern.com/#all-media"><img src="https://teejmcgovern.com/studio/media/grid-talk-to-tj.webp" width="35.6%" alt="Talk to TJ voice portfolio"></a>
  <a href="https://teejmcgovern.com/#all-media"><img src="https://teejmcgovern.com/studio/media/grid-amelia-mcgovern.webp" width="33.2%" alt="Amelia McGovern’s industrial design portfolio"></a>
</p>

## Try interrupting the opening

In the [eight-print demo](https://thomasjmcgovern.github.io/all-media/), swipe left while the prints are flying in. Switch to **Grid** halfway through the move. The image you just selected stays marked. Pick any image to bring it forward again, or use **View project** to read the case study.

In Float, drag sideways, scroll or tap a nearby print. Jump to any shot using the thumbnail strip. The arrow keys work in both views. Up and down move a full row in Grid.

## How I kept the selection stable

Three shots come from the same storefront. Saving a project name would lose which photograph you picked. Instead, both views share a single image index. The [layout functions](./model.mjs) turn that index and the available space into positions, sizes and rotations for the same eight buttons.

I used CSS perspective so each image stays a regular browser element. The [interaction code](./gallery.mjs) lets a gesture cancel the entrance immediately. A trackpad burst advances one image, and reduced motion skips the fly-in and animated transitions.

## Run locally

The demo uses plain HTML, CSS and JavaScript modules. All images ship with it. No package installation, account or credentials are needed.

```sh
python3 -m http.server 8080 --bind 127.0.0.1
```

Open [localhost on port 8080](http://127.0.0.1:8080/). Run `node --test` with Node.js 20 or newer to check navigation, gestures, asset references and layout across screen sizes.

The [Outfit typeface](./assets/outfit-OFL.txt) is included under the SIL Open Font License.
