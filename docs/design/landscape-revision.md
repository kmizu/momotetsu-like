# Landscape board revision

User correction: 「もっと拡大して、日本列島の風景もだして桃鉄風に。ベクタグラフィクスで」

The previous board presented a national railway overview with a separate corner illustration. Replace that default with a close, toy-like travel landscape drawn directly on the islands. Keep real station positions, connections and game rules. Default desktop zoom at least 3.5×, current train followed during movement and on player changes. A small national inset and explicit overview button preserve orientation. Manual dragging disengages following; current-location button restores it.

Use original SVG: raised coastlines, green hills, mountain chains, seasonal woodland, planted paddies, farms, towns, detailed regional landmarks, boats and station platforms. Render scenery behind tracks and trains; nameplates and route choices stay legible and clickable. Avoid a single decorative image substituting for geography. Keep artwork as reusable vector symbols and memoize static terrain. No raster assets or new runtime dependencies.

Verification: camera geometry tests, production build, browser interactions with tracking/zoom/overview, and screenshots of the Kanto scene, Kansai scene and mobile viewport. Check clipping, obstructed routes, nameplate collisions and app errors. Update existing PR.
