import { defineField, defineType } from "sanity";
import { fileType, maxSizeMB, minWidth, requiredText, roughlySquare, shortText } from "./validation";

const req = (r: any) => r.required();

// Show a field only for the kinds that use it. Hiding a field does not delete what is saved in it.
const showFor =
  (...kinds: string[]) =>
  ({ document }: any) =>
    !kinds.includes(document?.tryOnType);

const WORN = [
  "glasses",
  "earrings",
  "necklace",
  "watch",
  "top",
  "dress",
  "bag",
];

export const product = defineType({
  name: "product",
  title: "Product",
  type: "document",
  groups: [
    { name: "basics", title: "1. Basic info", default: true },
    { name: "tryon", title: "2. 3D and Try on" },
    { name: "details", title: "3. Details (optional)" },
  ],
  fields: [
    defineField({
      name: "startup",
      title: "Which startup made it?",
      type: "reference",
      to: [{ type: "startup" }],
      group: "basics",
      validation: req,
    }),
    defineField({
      name: "name",
      title: "Product name",
      type: "localeString",
      group: "basics",
      validation: shortText(60, requiredText),
    }),
    defineField({
      name: "image",
      title: "Product photo",
      type: "image",
      options: { hotspot: true },
      group: "basics",
      description: "A clear, square photo.",
      validation: (r) => [
        r.custom((v: any) => (v?.asset ? true : "Without a photo, visitors cannot see the product.")).warning(),
        r.custom(roughlySquare).warning(),
        r.custom(minWidth(1000)).warning(),
      ],
    }),
    defineField({
      name: "inExhibition",
      title: "Show on the website",
      type: "boolean",
      group: "basics",
      initialValue: true,
    }),
    defineField({
      name: "tryOnType",
      title: "What kind of product is it?",
      type: "string",
      group: "tryon",
      description: "Choose this first. Only the fields you need will appear.",
      options: {
        list: [
          { title: "Carpet or rug", value: "rug" },
          { title: "Furniture or home object", value: "item" },
          { title: "Necklace", value: "necklace" },
          { title: "Earrings", value: "earrings" },
          { title: "Glasses", value: "glasses" },
          { title: "Watch or bracelet", value: "watch" },
          { title: "Top or jacket", value: "top" },
          { title: "Dress or abaya", value: "dress" },
          { title: "Handbag (worn by the visitor)", value: "bag" },
          { title: "No Try on", value: "none" },
        ],
      },
    }),
    defineField({
      name: "model",
      title: "3D file (.glb)",
      type: "file",
      group: "tryon",
      options: { accept: ".glb,model/gltf-binary" },
      validation: (r: any) => [
        r.custom(fileType("a .glb 3D file", "glb")),
        r.custom(maxSizeMB(5)).warning(),
        r
          .custom((v: any, ctx: any) => {
            const { tryOnType, tryOnImage } = ctx.document ?? {};
            if (v?.asset) return true;
            if (tryOnType === "item") return "Try on will not appear until a 3D file is added.";
            if (tryOnType === "rug" && !tryOnImage?.asset)
              return "Try on will not appear until you add a 3D file or a picture without background.";
            return true;
          })
          .warning(),
      ],
      description:
        "Optional. Ask your 3D designer for a .glb in real size (metres), standing as it would in real life, under 5 MB, without Draco compression.",
    }),
    defineField({
      name: "arPlacement",
      title: "Where does it go in the room?",
      type: "string",
      group: "tryon",
      hidden: showFor("rug", "item"),
      initialValue: "auto",
      options: {
        layout: "radio",
        list: [
          { title: "Automatic", value: "auto" },
          { title: "On the floor, a table or a bed", value: "floor" },
          { title: "Hanging on a wall", value: "wall" },
          {
            title: "Floor or wall, visitor chooses (carpets only)",
            value: "both",
          },
        ],
      },
      validation: (r: any) =>
        r.custom((value: any, ctx: any) =>
          value === "both" && ctx.document?.tryOnType === "item"
            ? "This choice works for carpets only."
            : true,
        ),
    }),
    defineField({
      name: "arModel",
      title: "Flat carpet 3D file (.glb)",
      type: "file",
      group: "tryon",
      hidden: showFor("rug"),
      options: { accept: ".glb,model/gltf-binary" },
      description:
        "Optional. The same carpet lying flat. Needed only if the file above shows it standing.",
      validation: (r: any) =>
        [
          r.custom((value: any, ctx: any) =>
            ctx.document?.tryOnType === "rug" && value?.asset && !ctx.document?.model?.asset
              ? "Add the 3D file above first."
              : true,
          ),
          r.custom(fileType("a .glb 3D file", "glb")),
          r.custom(maxSizeMB(5)).warning(),
        ],
    }),
    defineField({
      name: "tryOnImage",
      title: "Picture without background (PNG)",
      type: "image",
      group: "tryon",
      hidden: showFor("rug", ...WORN),
      options: { accept: "image/png,image/webp" },
      validation: (r: any) => [
        r.custom(fileType("a PNG or WebP with a transparent background", "png", "webp")),
        r
          .custom((v: any, ctx: any) =>
            !v?.asset && WORN.includes(ctx.document?.tryOnType)
              ? "Try on will not appear until this picture is added."
              : true,
          )
          .warning(),
      ],
      description:
        "Front view, transparent background, cropped close. Needed for worn items. For earrings, show one earring. For carpets it is an optional backup.",
    }),
    defineField({
      name: "tryOnWidthCm",
      title: "Necklace width in cm",
      type: "number",
      group: "tryon",
      hidden: showFor("necklace"),
      description:
        "Optional. Measure from the far left to the far right of the necklace, usually 10 to 18 cm.",
      validation: (r: any) =>
        r.custom((v: number | undefined, ctx: any) =>
          ctx.document?.tryOnType !== "necklace" || v === undefined || (v >= 3 && v <= 80)
            ? true
            : "Enter a width between 3 and 80 cm.",
        ),
    }),
    defineField({
      name: "tryOnLengthCm",
      title: "Earring length in cm",
      type: "number",
      group: "tryon",
      hidden: showFor("earrings"),
      description: "From the top to the bottom of one earring. A bigger number looks bigger. Empty = 5.5 cm.",
      validation: (r: any) =>
        r.custom((v: number | undefined, ctx: any) =>
          ctx.document?.tryOnType !== "earrings" || v === undefined || (v >= 1 && v <= 20)
            ? true
            : "Enter a length between 1 and 20 cm.",
        ),
    }),
    defineField({
      name: "tryOnFaces",
      title: "Which way is the earring turned in the picture?",
      type: "string",
      group: "tryon",
      hidden: showFor("earrings"),
      initialValue: "left",
      options: {
        layout: "radio",
        list: [
          { title: "To the left", value: "left" },
          { title: "To the right", value: "right" },
        ],
      },
    }),
    defineField({
      name: "desc",
      title: "Description",
      type: "localeText",
      group: "details",
    }),
    defineField({
      name: "material",
      title: "Material",
      type: "localeString",
      group: "details",
    }),
    defineField({
      name: "size",
      title: "Size",
      type: "localeString",
      group: "details",
    }),
    defineField({
      name: "technique",
      title: "How it is made",
      type: "localeString",
      group: "details",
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
