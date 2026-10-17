# St. Mark Christian School website, V6 design package

This folder holds everything needed to build the design sandbox of the new St. Mark Christian School website in WordPress. The design is finished; the sandbox reproduces it. Questions about anything in the package go to the school, not to the mockups' authors.

## What is in the folder

- **The V6 Design Directive (.docx)**: the specification. It governs where anything here seems to disagree with it. Part 2 gives the palette and type, Part 6 the page rhythm, Part 8 the homepage and the block library, the page specifications follow, and the appendices give the open items and the notes for the production build.
- **mockups/**: one self-contained HTML page per site page, twenty-five in all, plus `home-pill-header.html`, an alternate header kept for reference only (the site uses the full-width bar seen on every other page). Open any page in a browser; `assets/` holds the one stylesheet and the one script, `images/` the images the pages use. The pages are responsive: narrow the window to see the phone layout, and the directive states the mobile behaviour of every block.
- **content/**: the text of every page as a plain-text file, one per page, in the order the page shows it, with each block named. This is the copy to enter; it is exact, including punctuation.
- **block-inventory.md**: every block the site is built from, with the fields each takes, its mobile rule and the pages that use it. Build each block once and reuse it; the school's production build migrates the site block by block from this inventory.

## Things to know before building

- **The fonts** are Cormorant Garamond, EB Garamond and Source Sans 3 (Google Fonts). The mockups load them from Google; the production site will self-host them.
- **Marks that read `[[CONFIRM: ...]]`** are facts the school is still confirming. Build the page with the mark's surrounding text as given; the school supplies the final wording before launch. Do not guess a value.
- **The "Mockup notes" panel** at the foot of every page, and the captions under photographs that begin "Final shot," are review aids for the school. Leave them out of the build.
- **Every photograph is provisional.** The school is commissioning photography; the images here fix the crop, the placement and the mood, not the final picture.
- **The pages are marked noindex.** The sandbox must never be reachable by search engines or the public.
- **Nothing is to be re-worded.** The copy has been written to rules the school holds to (one example: the word "method" is never used). Where a block cannot hold the text as given, ask the school rather than shortening it.
- **Accessibility**: the design meets WCAG 2.2 AA for colour contrast as built; keep the text colours and grounds exactly as the stylesheet sets them.

## Contact

St. Mark Christian School, 15W455 79th St., Burr Ridge, IL 60527, (630) 986-1100.
