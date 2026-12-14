import { block, richText } from "../support/lexical";

// Seeded guide (src/payload/seed/tasks/practical-guides.ts).
const LINKED_GUIDE = {
	id: 2,
	slug: "ou-trouver-du-soutien-et-du-repit-en-tant-que-proche-aidant",
};

const button = (fields: Record<string, unknown>) => block("button", fields);

// Drafts skip the Albert simplification and are rendered by /draft/[slug].
describe("Button block", () => {
	before(() => {
		cy.loginAsAdmin();
		cy.createPracticalGuide({ _status: "draft" }).then((draftTarget) => {
			const content = richText(
				button({
					label: "Lire la fiche sur le répit",
					linkType: "internal",
					doc: { relationTo: "practical-guides", value: LINKED_GUIDE.id },
				}),
				button({
					label: "Site officiel",
					linkType: "custom",
					url: "https://www.service-public.fr",
					newTab: true,
					priority: "secondary",
				}),
				button({
					label: "Fiche non publiée",
					linkType: "internal",
					doc: { relationTo: "practical-guides", value: draftTarget.id },
				}),
			);
			cy.createPracticalGuide({ content, _status: "draft" }).then((doc) => {
				cy.wrap(doc.slug).as("slug");
			});
		});
	});

	beforeEach(function () {
		cy.loginAsAdmin();
		cy.visit(`/draft/${this.slug}`);
		cy.waitForHydration();
	});

	it("links to a published guide", () => {
		cy.contains("a.fr-btn", "Lire la fiche sur le répit")
			.should("have.attr", "href", `/fiches-pratiques/${LINKED_GUIDE.slug}`)
			.and("not.have.class", "fr-btn--secondary")
			.then(($button) => {
				// `not.have.attr` sans valeur remplacerait le sujet par undefined.
				expect($button).not.to.have.attr("target");
				const style = getComputedStyle($button[0]);
				expect(style.color).not.to.equal(style.backgroundColor);
			});
	});

	it("opens a custom URL in a new tab with an explicit title", () => {
		cy.contains("a.fr-btn", "Site officiel")
			.should("have.attr", "href", "https://www.service-public.fr")
			.and("have.class", "fr-btn--secondary")
			.and("have.attr", "target", "_blank")
			.and("have.attr", "rel", "noopener noreferrer")
			.and("have.attr", "title", "Site officiel, nouvelle fenêtre");
	});

	it("hides a button whose target is not published", () => {
		cy.contains("Fiche non publiée").should("not.exist");
	});
});
