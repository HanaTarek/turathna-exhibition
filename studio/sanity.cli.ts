import { defineCliConfig } from "sanity/cli";
import { projectId, dataset, studioHost } from "./project";

export default defineCliConfig({
  api: { projectId, dataset },
  studioHost,
  deployment: {
    appId: "z3myem60lv63nl8nouj1u6vx",
  },
});
