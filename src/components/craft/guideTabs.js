// PLACE AT: src/components/craft/guideTabs.js  (NEW FILE)
/** Which tabs of the informative section have anything to show (so an empty one is never offered). */
export function guideTabs(guide) {
  const tabs = [];
  if (guide.about) tabs.push("about");
  if (guide.materials.length || guide.tools.length) tabs.push("materials");
  if (guide.stages.length) tabs.push("stages");
  return tabs;
}
