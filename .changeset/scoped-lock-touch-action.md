---
'@arshad-shah/detent': minor
'@arshad-shah/detent-react': minor
---

Two options for hosts that must not have the library write outside the element they bound.

- `touchAction: false` writes no inline `touch-action`, so the element's own stylesheet decides (for example `pan-y` on a horizontal slider, so a vertical swipe still scrolls the page). The default stays `'none'`.
- `lockTarget` moves the drag lock, `user-select: none` and the `data-detent-dragging` attribute, from `<body>` to the element you name. With it set nothing on `<body>` changes during a drag, and text outside that element stays selectable. Locks are counted per element. The default stays `document.body`.

Both are accepted by `bindPointer`, `draggable` and `sortable`, and passed through by `useDraggable` and `useSortable`.
