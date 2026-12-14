# Moments by Solal Haimovici

A static site for Solal’s private dinners, supper clubs and events. No build step or external JavaScript dependencies. Serve this directory with `python3 -m http.server 4173` for a local preview. GitHub Pages serves the root of the repository.

## Updating the page

- The invitation, email links, social profiles and gallery live in `index.html`. The next Italian supper club has no confirmed date or location. “Join the list” opens an email to Solal.
- Photos are local copies of the existing Moments images from ImageKit and Stepzach/moments. The small and expanded gallery views share the same image. Update both the image source and its enclosing link when replacing one. The old `images.js` file is unused.
- The opening place setting and dishes are AI-generated illustrations of a possible dinner, separate from the gallery. They do not document Solal’s cooking or promise a fixed menu. The landscape and portrait backgrounds are `assets/table.webp` and `assets/table-portrait.webp`. The plate centre and size are set in `styles.css`.
- `assets/courses.webp` is a two-by-two image on white, with starter and pasta above dessert and crumbs. Each quadrant blends into the plate. The steps and accessible captions are in the same order in `index.html`. The final caption and crumbs share the last step.
- The top-level anchors from the previous design still work. The former process section is now part of Experiences.

## Interaction checks

Run `node --check script.js` and `git diff --check`. Check the following in both portrait and landscape layouts.

- Scroll in both directions, jump to a course, use the arrows and skip directly to a section. With reduced motion or on short landscape screens, change course with the controls instead of scrolling.
- Open the menu on a phone. Check Tab, Shift+Tab, Escape and focus after choosing a section. Switch the colour theme and reload.
- Open each experience, swipe the gallery, and check full-size photos with arrow keys and Escape. Verify the two types of enquiry and the supper club email link.
