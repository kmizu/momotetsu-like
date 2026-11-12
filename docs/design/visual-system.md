# Visual system and verification

The initial generated concept is `concept.png`. The user subsequently explicitly requested vector graphics. All shipped illustrations, locomotives, die faces, station markers, icons and landscapes are original SVG/React elements. The geographic outline derives from public-domain Natural Earth 1:50m data. No generated raster art is shipped.

Tokens: paper #f7f5ec, ink #293f35, forest #234b43, vermilion #c4563e, sea #d7e9eb, land #cbd7ab. Japanese Mincho titles with system Japanese sans UI. Ticket-paper panels, fine borders, rail dashes, restrained brass locomotive detailing.

## Intentional adaptations from the concept

- Accurate national coastline and 89 real station positions replace the concept's approximate island silhouette and invented geographic layout.
- Vector artwork follows the user's later instruction. Colors, spacious map, four-player rail, right-side destination/actions and hand remain the composition's anchors.
- Property stations are ivory with a green edge, blue is income, red is expense, yellow is cards and purple is a shop. The live legend is authoritative.
- The starter hand and scoreboard show actual game data, not the illustrative concept's arbitrary numbers/cards.
- Rules, asset details, targets, shop and result dialogs are required functional states. On mobile the action controls precede the board to keep them reachable.
- The latest render was inspected at 1536×1024 and 390×844 using Playwright Chrome. Browser skill was not supplied in this session; Playwright was used as the available testing route.

## Comparison ledger

| Check       | Reference                                         | Implementation / repair                                                                                                     |
| ----------- | ------------------------------------------------- | --------------------------------------------------------------------------------------------------------------------------- |
| Composition | Scores above map; destination/actions beside it   | Preserved on desktop, vertically reordered on mobile                                                                        |
| Palette     | Cream paper, green land, blue sea, forest actions | Locked CSS tokens; no remote fonts or texture images                                                                        |
| Typography  | Japanese display titles, readable UI labels       | Mincho heading family; explicit control sizes and mobile breakpoints                                                        |
| Artwork     | Locomotive, rail board, travel accents            | Original detailed SVG locomotive and poster, reusable vector die/card icons                                                 |
| Interaction | Obvious roll/card actions                         | Exact legal paths, target dialog, property/shop purchase, dice and live log                                                 |
| SVG sizing  | Small train tokens                                | Browser found oversized nested SVG; replaced board SVG roots with scaled drawing groups and added size regression assertion |
| Mobile      | Same game system at small viewport                | 390px without document overflow; scrollable scores and enlarged local movement view                                         |
| Copy        | Game labels and example state                     | Live state replaces examples; additions are game controls and rules required by the request                                 |

The generated concept and latest desktop/mobile renders were inspected directly with the image viewer. Verification assesses the vector adaptation above, rather than claiming pixel identity to a raster concept that the user's later direction superseded.

## User-directed close-up landscape revision

The user's later request supersedes the national overview as the default. See `landscape-revision.md`. The actual islands now carry the SVG scenery, rather than relying on the separate corner poster. Default magnification is 3.8× desktop and 6.2× mobile; the train is followed and a national inset gives orientation.

Comparison points checked against that direction: closer framing; terrain integrated with the coastline; towns and fields adjoining routes; distinct Fuji/Tokyo/Kansai/Hokkaido landmarks; seasonal trees; readable station plaques; square colored station platforms; enlarged train tokens; continued legal move interactions; and mobile label sizes. The engine remains unchanged. A reviewer-discovered wide-screen overview crop was fixed with a red/green camera test and confirmed in the browser.
