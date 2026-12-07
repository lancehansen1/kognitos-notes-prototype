# Kognitos Notes: Hi-Fi Prototype

Interactive high-fidelity prototype from our UCSC HCI capstone with Kognitos: notes from people and AI agents (Quill, Astral, Hermes) that live on the steps of an automation.

**Try it:** open `index.html`, or the GitHub Pages link for this repo.

The whole prototype is one static page. Every visitor gets their own independent copy, so any number of people can use it at the same time, and a reload starts the scenario over.

## Optional switches (add to the end of the link)

| Add | What it does |
| --- | --- |
| `?dark=1` | Dark mode |
| `?blank=1` | Start with no notes |
| `?annotations=1` | Show the numbered design annotations |

## Publish on GitHub Pages

1. Create a new public repository on GitHub, for example `kognitos-notes-prototype`.
2. Upload everything in this folder (Add file › Upload files), including `.nojekyll`, then Commit.
3. Settings › Pages › Build and deployment: Source **Deploy from a branch**, Branch **main**, folder **/ (root)**, Save.
4. After a minute or two the link appears at the top of that page: `https://<your-username>.github.io/kognitos-notes-prototype/`.

## Updating it

The design lives in our Claude Design canvas, "Kognitos Hi-Fi v6: Notes in Lattice". After changing the canvas, rebuild from its artboard file:

```
cd tools
python3 build.py N1-NotesMode.dc.html ..
```

`tools/runtime.js` is a small interpreter for the canvas's component markup, built on Preact (MIT license, in `tools/vendor/`).
