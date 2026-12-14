# Mason's Apartment Editor

**[Open the apartment](https://masonspong.com/projects/aster-row/)** · [Download for offline use](https://github.com/mason-spong/masons-apartment-editor/releases/latest/download/Masons-Apartment-Editor.html) · [First visit](docs/first-visit.md) · [Build locally](#build-locally)

Move a chair, measure the gap behind it, then walk through the room to see how it feels. Open the clock and choose **Lamplight** to see the living room at 9:30 PM.

[![The apartment in 3D View, with the roof cut away to show the furnished rooms and the editor's layer, room and measuring controls](docs/apartment.jpg)](https://masonspong.com/projects/aster-row/)

## Explore

- **Try a layout.** In **Plan**, choose **Move** and drag a piece of furniture. Use **Measure** to check the space between two points. The setting is fictional and dimensions are approximate.
- **Step inside.** Choose **Walk**. On a phone, drag the lower-left stick to move, swipe elsewhere to look and tap a nearby object to use it. Choose **Menu** to return. On desktop, use WASD and the mouse, **E** to interact and **Esc** to return.
- **Keep a copy.** Edits stay in this browser. In **Layouts**, export JSON to keep editing elsewhere, GLB for the visible 3D model or PNG for a picture.
- **Go offline.** Open the single HTML file from [Releases](https://github.com/mason-spong/masons-apartment-editor/releases) in a recent browser with WebGL 2. No server or account is required.

## Inside the editor

| Question | Start here |
| --- | --- |
| How are the rooms and furniture built? | [Geometry helpers](src/kit.js), [walls and doors](src/architecture.js), [living room](src/living.js) |
| How does the camera see through walls? | [Views](src/view.js) and [cutaway](src/cutaway.js) |
| What changes as the sun moves? | [Sun path](src/solar.js), [lighting](src/lighting.js) and [wall switches](src/wallSwitches.js) |
| How close do I need to be to open a drawer? | [Reach and collisions](src/navigation.js) and [Walk controls](src/walk.js) |
| Where do layouts and exports live? | [Editor actions](src/main.js) |

## Build locally

Use Node.js 22.12 or newer and npm. From the repository root, run

```sh
npm ci
npm test
npm run build
```

Run `npm run dev` for a local preview. The build produces two versions.

- Open `dist/offline/index.html` directly for the standalone editor.
- Serve the contents of `dist/site/` together over HTTP for the website. Preserve the relative asset paths and use a trailing slash for the directory URL.

## License

The original code is available under the [MIT License](LICENSE), including the code that generates the apartment, furniture and game environments. You can use, modify, distribute and sell it, including in commercial projects. Keep the copyright and permission notice with copies or substantial portions of the code.

This license excludes standalone media such as images, textures and audio recordings. Third-party software, fonts and assets retain their own terms. See [NOTICES.txt](NOTICES.txt) for details.
