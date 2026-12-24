import { defineField, defineType } from "sanity";

const req = (r: any) => r.required();

// Show a field only for the kinds that use it. Kind left empty = auto-detected, so everything stays visible.
const onlyFor =
  (...kinds: string[]) =>
  ({ document }: any) =>
    Boolean(document?.tryOnType) && !kinds.includes(document.tryOnType);

export const product = defineType({
  name: "product",
  title: "Product",
  type: "document",
  fields: [
    defineField({
      name: "startup",
      title: "Startup / Workshop",
      type: "reference",
      to: [{ type: "startup" }],
      description:
        "The craft is taken from the workshop, so there is nothing else to pick.",
      validation: req,
    }),
    defineField({
      name: "inExhibition",
      title: "Show on the site",
      type: "boolean",
      initialValue: true,
    }),
    defineField({
      name: "name",
      title: "Name",
      type: "localeString",
      validation: req,
    }),
    defineField({ name: "desc", title: "Description", type: "localeText" }),
    defineField({
      name: "image",
      title: "Photo",
      type: "image",
      options: { hotspot: true },
      description: "4:3 or 1:1, about 1000px.",
    }),
    defineField({
      name: "tryOnType",
      title: "Kind of item",
      type: "string",
      description: "Pick this first: it decides which fields you see. Leave empty to detect rugs and wearables from the English name or craft.",
      options: {
        list: [
          { title: "Rug (floor preview)", value: "rug" },
          { title: "Glasses", value: "glasses" },
          { title: "Earrings", value: "earrings" },
          { title: "Necklace", value: "necklace" },
          { title: "Watch / bracelet", value: "watch" },
          { title: "Top / jacket", value: "top" },
          { title: "Dress / abaya", value: "dress" },
          { title: "Bag", value: "bag" },
          { title: "Furniture / home item (table, vase, box, bag…)", value: "item" },
          { title: "No try-on", value: "none" },
        ],
      },
    }),
    defineField({
      name: "model",
      title: "3D model (optional)",
      type: "file",
      options: { accept: ".glb,model/gltf-binary" },
      description:
        "A .glb file, NOT Draco-compressed, ideally under 5 MB. When present, the product shows a 3D button. Furniture and items: real size in metres, standing upright. This is the model visitors turn around on the website, so a carpet can be STANDING here. The camera try-on on computers also uses it (it lays it flat by itself).",
    }),
    defineField({
      name: "arModel",
      hidden: onlyFor("rug"),
      title: "Carpet AR model - lying flat (optional)",
      type: "file",
      options: { accept: ".glb,model/gltf-binary" },
      description:
        "Carpets only. The same carpet as a .glb LYING FLAT on the floor (Y-up, flat on the ground, in METRES, NOT Draco-compressed, ideally under 5 MB). Phones place THIS file on the visitor's floor in AR. Leave empty to use the 3D model above for the AR (then that one must already lie flat).",
      validation: (r: any) =>
        r.custom((value: any, ctx: any) =>
          value?.asset && !ctx.document?.model?.asset
            ? "Add the 3D model above first: the 3D button needs it."
            : true,
        ),
    }),
    defineField({
      name: "arPlacement",
      hidden: onlyFor("rug", "item"),
      title: "Place in your room: where?",
      type: "string",
      initialValue: "auto",
      options: {
        layout: "radio",
        list: [
          {
            title:
              "Automatic (floor; floor + wall if a flat AR model is added)",
            value: "auto",
          },
          { title: "Floor only", value: "floor" },
          {
            title: "Wall only (the 3D model above must be the STANDING carpet)",
            value: "wall",
          },
          { title: "Floor or wall (visitor chooses)", value: "both" },
        ],
      },
      description:
        "Furniture and home items: choose Automatic or Floor (also for tables), or Wall. Rugs: Floor: AR uses the flat AR model (or the 3D model). Wall: AR uses the 3D model above, which must stand upright (Y-up, front facing +Z, origin at the middle of its back, in metres). Floor or wall: the visitor picks, flat AR model for the floor and the 3D model for the wall.",
    }),
    defineField({
      name: "tryOnImage",
      hidden: onlyFor("rug", "glasses", "earrings", "necklace", "watch", "top", "dress", "bag"),
      title: "Try-on cut-out (optional)",
      type: "image",
      options: { accept: "image/png,image/webp" },
      description:
        "Front view on a TRANSPARENT background, cropped tight (rug: flat top view; earrings: one earring). Required for everything except rugs.",
    }),
    defineField({
      name: "tryOnWidthCm",
      hidden: onlyFor("necklace"),
      title: "Try-on: real width of the cut-out, in cm (necklaces)",
      type: "number",
      description:
        "Measure the piece as it appears in the cut-out, from its leftmost to its rightmost point, in centimetres (a necklace is usually 10-18 cm). The try-on then draws it at its real size on every visitor. A cut-out photographed as worn (on a neck bust) looks most natural. Leave empty to size it from the visitor's face instead.",
      validation: (r: any) => r.min(3).max(80),
    }),
    defineField({ name: "material", title: "Material", type: "localeString" }),
    defineField({ name: "size", title: "Size", type: "localeString" }),
    defineField({
      name: "technique",
      title: "Technique",
      type: "localeString",
    }),
  ],
  preview: {
    select: {
      ar: "name.ar",
      en: "name.en",
      startup: "startup.name.en",
      model: "model.asset._ref",
      arModel: "arModel.asset._ref",
      media: "image",
    },
    prepare: ({ ar, en, startup, model, arModel, media }: any) => ({
      title: en || ar || "Untitled product",
      subtitle: [startup, model ? "3D ✓" : "", arModel ? "AR ✓" : ""]
        .filter(Boolean)
        .join(" · "),
      media,
    }),
  },
});
