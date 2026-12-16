import { tss } from "tss-react/dsfr";
import { fr } from "@codegouvfr/react-dsfr";
import type { DefaultTypedEditorState } from "@payloadcms/richtext-lexical";
import { RichTextRenderer } from "./RichTextRenderer";

type Props = {
	content: DefaultTypedEditorState;
};

export default function WysiwygContent({ content }: Props) {
	const { classes, cx } = useStyles();

	return (
		<div className={cx(classes.wysiwig)}>
			<RichTextRenderer content={content} />
		</div>
	);
}

const useStyles = tss.withName({ WysiwygContent }).create(() => ({
	wysiwig: {
		".payload-richtext > :is(h2, h3, h4, h5, h6)": {
			marginTop: "3rem",
			marginBottom: "1.5rem",
		},
		"> .payload-richtext > :is(h2, h3, h4, h5, h6):first-child": {
			marginTop: 0,
		},
		".payload-richtext hr": {
			padding: 0,
			margin: "2.5rem 0",
			height: "1px",
		},
		".payload-richtext hr + :is(h2, h3, h4, h5, h6)": {
			marginTop: 0,
		},
		h2: {
			fontSize: "1.75rem",
			lineHeight: "2.25rem",
		},
		h3: {
			fontSize: "1.5rem",
			lineHeight: "2rem",
		},
		h4: {
			fontSize: "1.25rem",
			lineHeight: "1.75rem",
		},
		"h5, h6": {
			fontSize: "1rem",
			lineHeight: "1.5rem",
		},
		"ul:not(.fr-quote__source, [data-carousel])": {
			paddingInlineStart: "2.5rem",
			marginBottom: "1.5rem",
			"li:has(ul)": {
				listStyle: "none",
			},
			ul: {
				li: {
					listStyleType: "circle",
				},
			},
		},
		".fr-callout": {
			marginBottom: "1.5rem",
			".fr-callout__text": {
				fontSize: "1rem",
				lineHeight: "1.5rem",
			},
			".payload-richtext": {
				"--text-spacing": "0 0 1rem",
				"> :last-child": {
					marginBottom: 0,
				},
			},
		},
		".payload-richtext > .fr-table :is(th, td)": {
			whiteSpace: "nowrap",
			img: {
				maxWidth: "12.5rem !important",
			},
		},
		"a:not(.fr-btn)": {
			color: fr.colors.decisions.background.actionHigh.blueFrance.default,
		},
	},
}));
