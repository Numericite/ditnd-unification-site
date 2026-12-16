"use client";

import { createClientFeature } from "@payloadcms/richtext-lexical/client";
import { TableBlockWidthPlugin } from "./TableBlockWidthPlugin";

export const TableBlockWidthFeatureClient = createClientFeature({
	plugins: [{ Component: TableBlockWidthPlugin, position: "normal" }],
});
