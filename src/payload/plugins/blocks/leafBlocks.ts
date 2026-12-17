import type { Block } from "payload";
import { ButtonBlock } from "./ButtonBlock";
import { CarouselBlock } from "./CarouselBlock";
import { CitationBlock } from "./CitationBlock";
import { CustomImageBlock } from "./CustomImageBlock";
import { MapBlock } from "./MapBlock";
import { YouTubeBlock } from "./YouTubeBlock";

// Blocs sans contenu riche : insérables dans n'importe quel bloc sans créer d'import circulaire.
export const leafBlocks: Block[] = [
	CustomImageBlock,
	YouTubeBlock,
	CitationBlock,
	MapBlock,
	CarouselBlock,
	ButtonBlock,
];
