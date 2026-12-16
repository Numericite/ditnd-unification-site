"use client";

import {
	$computeTableMap,
	$getTableNodeFromLexicalNodeOrThrow,
	TableCellNode,
} from "@lexical/table";
import {
	$isDecoratorNode,
	type LexicalNode,
} from "@payloadcms/richtext-lexical/lexical";
import { useLexicalComposerContext } from "@payloadcms/richtext-lexical/lexical/react/LexicalComposerContext";
import { useEffect } from "react";

// Payload fixe chaque colonne à 92 px : un bloc (image, vidéo…) inséré dans une
// cellule y est écrasé et ses boutons deviennent inclicables.
const MIN_BLOCK_COLUMN_WIDTH = 360;

const $isBlockLevelDecorator = (node: LexicalNode) =>
	$isDecoratorNode(node) && !node.isInline();

export function TableBlockWidthPlugin() {
	const [editor] = useLexicalComposerContext();

	useEffect(() => {
		if (!editor.hasNodes([TableCellNode])) return;

		return editor.registerNodeTransform(
			TableCellNode,
			(cell: TableCellNode) => {
				if (!cell.getChildren().some($isBlockLevelDecorator)) return;

				const table = $getTableNodeFromLexicalNodeOrThrow(cell);
				const colWidths = table.getColWidths();
				if (!colWidths) return;

				const [, cellMap] = $computeTableMap(table, cell, cell);
				const span = cell.getColSpan();
				const minWidth = Math.ceil(MIN_BLOCK_COLUMN_WIDTH / span);
				const columns = Array.from(
					{ length: span },
					(_, i) => cellMap.startColumn + i,
				);

				if (columns.every((col) => (colWidths[col] ?? 0) >= minWidth)) return;

				const next = [...colWidths];
				for (const col of columns) {
					next[col] = Math.max(next[col] ?? 0, minWidth);
				}
				table.setColWidths(next);
			},
		);
	}, [editor]);

	return null;
}
