import { createServerFeature } from "@payloadcms/richtext-lexical";

export const TableBlockWidthFeature = createServerFeature({
	feature: {
		ClientFeature:
			"./features/tableBlockWidth/client#TableBlockWidthFeatureClient",
	},
	key: "tableBlockWidth",
});
