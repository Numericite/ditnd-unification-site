// Prépare la base locale (yarn seed:dev) pour les captures du guide :
// médiathèque rangée en dossiers avec des noms de fichiers lisibles, fiche
// pratique « vitrine » qui utilise tous les blocs de l'éditeur, brouillon,
// textes d'exemple réalistes, redirections d'exemple, demandes de contact et
// comptes de démonstration.
// Peut être relancé : chaque étape vérifie ce qui existe déjà.
import { readFileSync } from "node:fs";
import path from "node:path";
import { fileURLToPath } from "node:url";
import { COMPTES, SEED_ADMIN } from "./comptes.mjs";

const here = path.dirname(fileURLToPath(import.meta.url));
const ROOT = path.resolve(here, "../../..");
const BASE = process.env.GUIDE_BASE_URL || "http://localhost:3210";

let token = null;

async function api(method, url, body) {
	const headers = {};
	if (token) headers.Authorization = `JWT ${token}`;
	let payload = body;
	if (body && !(body instanceof FormData)) {
		headers["Content-Type"] = "application/json";
		payload = JSON.stringify(body);
	}
	const res = await fetch(`${BASE}/api${url}`, {
		method,
		headers,
		body: payload,
	});
	const text = await res.text();
	let json;
	try {
		json = JSON.parse(text);
	} catch {
		json = { raw: text };
	}
	if (!res.ok) {
		throw new Error(`${method} ${url} → ${res.status} ${text.slice(0, 400)}`);
	}
	return json;
}

async function login({ email, password }) {
	token = null;
	const res = await fetch(`${BASE}/api/users/login`, {
		method: "POST",
		headers: { "Content-Type": "application/json" },
		body: JSON.stringify({ email, password }),
	});
	if (!res.ok) return false;
	token = (await res.json()).token;
	return true;
}

// --- Lexical (repris de cypress/support/lexical.ts) -------------------------
const FORMAT = { bold: 1, italic: 2 };
const oid = () =>
	Array.from({ length: 24 }, () =>
		Math.floor(Math.random() * 16).toString(16),
	).join("");
const text = (value, format = 0) => ({
	type: "text",
	text: value,
	format,
	detail: 0,
	mode: "normal",
	style: "",
	version: 1,
});
const nodes = (children) =>
	children.map((c) => (typeof c === "string" ? text(c) : c));
const paragraph = (...children) => ({
	type: "paragraph",
	format: "",
	indent: 0,
	version: 1,
	direction: null,
	textFormat: 0,
	textStyle: "",
	children: nodes(children),
});
const heading = (tag, value) => ({
	type: "heading",
	tag,
	format: "",
	indent: 0,
	version: 1,
	direction: null,
	children: [text(value)],
});
const list = (tag, items) => ({
	type: "list",
	tag,
	listType: tag === "ul" ? "bullet" : "number",
	start: 1,
	format: "",
	indent: 0,
	version: 1,
	direction: null,
	children: items.map((children, index) => ({
		type: "listitem",
		value: index + 1,
		format: "",
		indent: 0,
		version: 1,
		direction: null,
		children: nodes(children),
	})),
});
const link = (value, fields) => ({
	type: "link",
	version: 3,
	format: "",
	indent: 0,
	direction: null,
	id: oid(),
	fields: { newTab: false, ...fields },
	children: [text(value)],
});
const horizontalRule = () => ({ type: "horizontalrule", version: 1 });
const upload = (mediaId) => ({
	type: "upload",
	version: 3,
	format: "",
	id: oid(),
	fields: null,
	relationTo: "medias",
	value: mediaId,
});
const relationship = (relationTo, id) => ({
	type: "relationship",
	version: 2,
	format: "",
	relationTo,
	value: id,
});
const table = (rows, colWidths) => ({
	type: "table",
	colWidths,
	version: 1,
	format: "",
	indent: 0,
	direction: null,
	children: rows.map((cells, rowIndex) => ({
		type: "tablerow",
		version: 1,
		format: "",
		indent: 0,
		direction: null,
		children: cells.map((cell) => ({
			type: "tablecell",
			version: 1,
			format: "",
			indent: 0,
			direction: null,
			colSpan: 1,
			rowSpan: 1,
			headerState: rowIndex === 0 ? 1 : 0,
			children: [paragraph(cell)],
		})),
	})),
});
const block = (blockType, fields) => ({
	type: "block",
	version: 2,
	format: "",
	fields: { id: oid(), blockName: "", blockType, ...fields },
});
const inlineBlock = (blockType, fields) => ({
	type: "inlineBlock",
	version: 1,
	fields: { id: oid(), blockName: "", blockType, ...fields },
});
const richText = (...children) => ({
	root: {
		type: "root",
		format: "",
		indent: 0,
		version: 1,
		direction: null,
		children,
	},
});
const accordion = (openMode, items) =>
	block("accordion", {
		openMode,
		items: items.map((item) => ({
			id: oid(),
			title: item.title,
			content: richText(...item.children),
		})),
	});

// --- Médiathèque ------------------------------------------------------------
const DOSSIERS = [
	"Bannières",
	"Illustrations",
	"Images à la une",
	"Modèles de lettres",
	"PDF",
];

// id du seed → nouveau nom de fichier et dossier
const MEDIAS = {
	1: ["amphitheatre-universite.jpg", "Images à la une"],
	2: ["etudiants-en-salle-de-classe.jpg", "Images à la une"],
	3: ["cours-de-mathematiques.jpg", "Illustrations"],
	4: ["enfants-jouant-ensemble.jpg", "Images à la une"],
	5: ["enfant-avec-casque-audio.jpg", "Illustrations"],
	6: ["enfant-en-classe.jpg", "Images à la une"],
	7: ["banniere-parent-enfant-a-table.jpg", "Bannières"],
	8: ["echange-devant-un-ordinateur.jpg", "Illustrations"],
	9: ["logo-campus-gncra.jpg", "Illustrations"],
	10: ["banniere-pere-et-enfant.jpg", "Bannières"],
	11: ["illustration-apprentissages.jpg", "Illustrations"],
};

const PDFS = [
	[
		"aides-proches-aidants-recapitulatif.pdf",
		"Tableau récapitulatif des aides pour les proches aidants",
		"PDF",
	],
	[
		"modele-lettre-demande-aeeh.pdf",
		"Modèle de lettre pour une demande d'AEEH",
		"Modèles de lettres",
	],
];

async function prepareMedias() {
	const { docs: existing } = await api(
		"GET",
		"/payload-folders?limit=100&depth=0",
	);
	const folders = Object.fromEntries(existing.map((f) => [f.name, f.id]));
	for (const name of DOSSIERS) {
		if (folders[name]) continue;
		const { doc } = await api("POST", "/payload-folders", {
			name,
			folderType: ["medias"],
		});
		folders[name] = doc.id;
		console.log(`+ dossier ${name}`);
	}

	for (const [id, [filename, folder]] of Object.entries(MEDIAS)) {
		const media = await api("GET", `/medias/${id}?depth=0`);
		if (media.filename === filename) continue;
		const bytes = readFileSync(path.join(ROOT, "public/seed", media.filename));
		const form = new FormData();
		form.append("file", new Blob([bytes], { type: media.mimeType }), filename);
		form.append(
			"_payload",
			JSON.stringify({ alt: media.alt, folder: folders[folder] }),
		);
		await api("PATCH", `/medias/${id}`, form);
		console.log(`~ média ${id} → ${filename}`);
	}

	const ids = {};
	for (const [filename, alt, folder] of PDFS) {
		const found = await api(
			"GET",
			`/medias?depth=0&where[filename][equals]=${encodeURIComponent(filename)}`,
		);
		if (found.docs[0]) {
			ids[filename] = found.docs[0].id;
			continue;
		}
		const form = new FormData();
		form.append(
			"file",
			new Blob([readFileSync(path.join(here, "demo", filename))], {
				type: "application/pdf",
			}),
			filename,
		);
		form.append("_payload", JSON.stringify({ alt, folder: folders[folder] }));
		const { doc } = await api("POST", "/medias", form);
		ids[filename] = doc.id;
		console.log(`+ média ${filename}`);
	}
	return ids;
}

// --- Comptes ----------------------------------------------------------------
async function prepareUsers() {
	for (const key of ["admin", "editor"]) {
		const { id, email, firstName, lastName } = COMPTES[key];
		await api("PATCH", `/users/${id}`, { email, firstName, lastName });
	}
	const { email, password, firstName, lastName, role } = COMPTES.coursesTeam;
	const found = await api(
		"GET",
		`/users?where[email][equals]=${encodeURIComponent(email)}`,
	);
	if (!found.docs[0]) {
		await api("POST", "/users", { email, password, firstName, lastName, role });
		console.log(`+ utilisateur ${email}`);
	}
}

// --- Fiches pratiques -------------------------------------------------------
const VITRINE_SLUG =
	"demander-l-allocation-d-education-de-l-enfant-handicape-aeeh";

const vitrineContent = (pdfId) =>
	richText(
		heading("h2", "L'essentiel"),
		paragraph(
			"L'",
			text("allocation d'éducation de l'enfant handicapé (AEEH)", FORMAT.bold),
			" est une aide financière versée aux parents. Elle aide à ",
			text("compenser les frais", FORMAT.italic),
			" liés au handicap de leur enfant.",
		),
		block("highlight", {
			content: richText(
				paragraph(
					"La demande d'AEEH se fait auprès de la maison départementale des personnes handicapées (MDPH).",
				),
			),
			size: "default",
		}),
		heading("h2", "Qui peut en bénéficier ?"),
		list("ul", [
			["Votre enfant a moins de 20 ans."],
			["Il réside en France de façon permanente."],
			["Son taux d'incapacité est reconnu par la MDPH."],
		]),
		block("callout", {
			title: "À retenir",
			titleAs: "h3",
			content: richText(
				paragraph("L'AEEH est versée sans condition de ressources."),
			),
			iconId: "fr-icon-information-line",
			colorVariant: "blue-ecume",
		}),
		heading("h2", "Comment faire la demande ?"),
		list("ol", [
			["Remplissez le formulaire de demande auprès de la MDPH."],
			["Joignez le certificat médical rempli par votre médecin."],
			["Déposez votre dossier à la MDPH de votre département."],
		]),
		table(
			[
				["Démarche", "À qui s'adresser ?"],
				["Déposer le dossier", "MDPH de votre département"],
				["Recevoir l'allocation", "CAF ou MSA"],
			],
			[240, 320],
		),
		paragraph(
			"Pour en savoir plus, consultez le site ",
			link("Mon Parcours Handicap", {
				linkType: "custom",
				url: "https://www.monparcourshandicap.gouv.fr",
				newTab: true,
			}),
			" ou notre fiche sur le ",
			link("droit du proche aidant", {
				linkType: "internal",
				doc: { relationTo: "practical-guides", value: 6 },
			}),
			".",
		),
		upload(pdfId),
		heading("h2", "Témoignage"),
		block("citation", {
			quote:
				"Grâce à cette aide, nous avons pu financer les séances de psychomotricité de notre fils.",
			author: "Un parent",
			source: "Témoignage (exemple)",
			size: "medium",
		}),
		block("image", {
			image: 8,
			size: "small",
			altType: "nonDecorative",
			alt: "Un parent échange avec un conseiller devant un ordinateur",
		}),
		block("youtube", {
			url: "https://www.youtube.com/watch?v=EXEMPLE0001",
			thumbnail: 2,
			transcription:
				"Dans cette vidéo, une conseillère de la MDPH explique les étapes de la demande d'AEEH.",
			sizeUnit: "percent",
			sizeValue: 60,
		}),
		heading("h2", "Questions fréquentes"),
		accordion("single", [
			{
				title: "Peut-on cumuler l'AEEH avec d'autres aides ?",
				children: [
					paragraph(
						"Oui, sous certaines conditions. Renseignez-vous auprès de votre CAF ou de la MDPH.",
					),
				],
			},
			{
				title: "Combien de temps dure l'étude du dossier ?",
				children: [paragraph("Le délai varie selon les départements.")],
			},
			{
				title: "Que faire en cas de refus ?",
				children: [
					paragraph("Vous pouvez déposer un recours auprès de la MDPH."),
				],
			},
		]),
		paragraph("Vous n'avez pas trouvé la réponse à votre question ?"),
		block("button", {
			label: "Poser une question à notre équipe",
			linkType: "internal",
			doc: { relationTo: "pages", value: 4 },
			priority: "primary",
			newTab: false,
		}),
		paragraph(
			"Certaines méthodes d'accompagnement portent un nom anglais, comme l'ABA (",
			inlineBlock("lang", { text: "Applied Behavior Analysis", lang: "en" }),
			").",
		),
		horizontalRule(),
		heading("h2", "Trouver une structure près de chez vous"),
		block("map", { map: 1, height: 480 }),
		heading("h2", "À lire aussi"),
		relationship("practical-guides", 2),
		block("carousel", {
			title: "Pour aller plus loin",
			titleAs: "h3",
			items: [
				{ relationTo: "practical-guides", value: 4 },
				{ relationTo: "practical-guides", value: 6 },
				{ relationTo: "courses", value: 1 },
			],
		}),
	);

// État de référence de la fiche vitrine : sert à la créer, puis à la remettre
// à zéro après les captures qui la modifient.
const vitrineData = (pdfId) => ({
	title: "Demander l'allocation d'éducation de l'enfant handicapé (AEEH)",
	simplifiedTitle: "Demander l'AEEH",
	description:
		"Une aide financière pour compenser les frais liés au handicap de votre enfant : conditions et démarches.",
	content: vitrineContent(pdfId),
	image: 10,
	imageBanner: 7,
	conditions: [1, 2, 3, 4],
	persona: [1],
	themes: [7],
	"practical-guides": [2, 6],
	courses: [1],
	_status: "published",
});

async function waitSimplification(id) {
	for (let i = 0; i < 100; i++) {
		const guide = await api("GET", `/practical-guides/${id}?depth=0`);
		if (["ready", "failed"].includes(guide.simplifiedGenerationStatus)) {
			return guide.simplifiedGenerationStatus;
		}
		await new Promise((r) => setTimeout(r, 300));
	}
	return "timeout";
}

async function prepareGuides(pdfIds) {
	const out = {};
	const bySlug = async (slug) =>
		(
			await api(
				"GET",
				`/practical-guides?depth=0&draft=true&where[slug][equals]=${slug}`,
			)
		).docs[0];

	let vitrine = await bySlug(VITRINE_SLUG);
	if (!vitrine) {
		({ doc: vitrine } = await api(
			"POST",
			"/practical-guides?depth=0",
			vitrineData(pdfIds["modele-lettre-demande-aeeh.pdf"]),
		));
		console.log(`+ fiche vitrine ${vitrine.id}`);
	} else if (process.env.GUIDE_FORCE) {
		await api(
			"PATCH",
			`/practical-guides/${vitrine.id}?depth=0`,
			vitrineData(pdfIds["modele-lettre-demande-aeeh.pdf"]),
		);
		console.log(`~ fiche vitrine ${vitrine.id} remise à zéro`);
	}
	console.log(`  version simplifiée : ${await waitSimplification(vitrine.id)}`);
	out.vitrine = vitrine.id;

	const draftSlug = "preparer-la-rentree-scolaire-de-son-enfant";
	let draft = await bySlug(draftSlug);
	if (!draft) {
		({ doc: draft } = await api(
			"POST",
			"/practical-guides?depth=0&draft=true",
			{
				title: "Préparer la rentrée scolaire de son enfant",
				description:
					"Les étapes clés pour préparer la rentrée avec l'école et les professionnels.",
				content: richText(
					heading("h2", "Avant la rentrée"),
					paragraph("Prenez contact avec l'établissement dès le mois de juin."),
				),
				image: 6,
				conditions: [4],
				persona: [1],
				themes: [8],
				_status: "draft",
			},
		));
		console.log(`+ fiche brouillon ${draft.id}`);
	}
	out.draft = draft.id;

	// Images à la une des formations du seed (sinon vignette vide sur le site).
	for (const [id, image] of [
		[1, 4],
		[2, 5],
		[3, 3],
	]) {
		const course = await api("GET", `/courses/${id}?depth=0`);
		if (!course.image)
			await api("PATCH", `/courses/${id}?depth=0`, {
				image,
				_status: "published",
			});
	}

	// Un « texte par trouble » d'exemple sur le premier parcours.
	const journey = await api("GET", "/journeys/1?depth=0");
	if (!journey.conditionTexts?.length) {
		await api("PATCH", "/journeys/1?depth=0", {
			conditionTexts: [
				{
					condition: 4,
					title: "Vous accompagnez un proche autiste",
					description:
						"Retrouvez ici les fiches pratiques et les formations pour comprendre l'autisme et accompagner votre proche au quotidien.",
				},
			],
		});
		console.log("+ texte par trouble (parcours 1)");
	}
	return out;
}

// --- Redirections -----------------------------------------------------------
async function prepareRedirects(guides) {
	const { totalDocs } = await api("GET", "/redirects?limit=1");
	if (totalDocs) return;
	const redirects = [
		{
			from: "/aides/allocation-education-enfant-handicape",
			legacyTitle: "L'AEEH",
			to: {
				type: "reference",
				reference: { relationTo: "practical-guides", value: guides.vitrine },
			},
		},
		{
			from: "/se-former/catalogue-des-formations",
			legacyTitle: "Catalogue des formations",
			to: { type: "custom", url: "/formations" },
		},
		{
			from: "/annuaire/associations",
			legacyTitle: "Annuaire des associations",
			to: { type: "reference" },
		},
	];
	for (const redirect of redirects) {
		await api("POST", "/redirects", redirect);
		console.log(`+ redirection ${redirect.from}`);
	}
}

// --- Textes d'exemple ---------------------------------------------------------
// Le seed du projet contient des textes provisoires (« Description d'un parent
// ou d'un proche », lorem ipsum…) : on les remplace par des textes réalistes,
// plus parlants dans les captures.
const PERSONAS = {
	pp: {
		description:
			"Vous accompagnez un enfant ou un proche concerné par un trouble du neurodéveloppement.",
		displayName: "un parent ou un proche",
		journeyIntro: "Je suis un parent ou un proche intéressé par le",
	},
	pe: {
		description:
			"Vous êtes concerné par un trouble du neurodéveloppement, avec ou sans diagnostic.",
		displayName: "une personne concernée",
		journeyIntro: "Je suis une personne concernée par le",
	},
	"pro-m": {
		description:
			"Vous accompagnez des personnes concernées dans un établissement ou un service médico-social.",
		displayName: "un professionnel du médico-social",
	},
	"pro-e": {
		description:
			"Vous enseignez ou accompagnez des élèves concernés par un trouble du neurodéveloppement.",
		displayName: "un professionnel de l'éducation",
	},
	"pro-a-tnd": {
		description:
			"Vous recrutez ou encadrez des salariés concernés par un trouble du neurodéveloppement.",
		displayName: "un employeur",
	},
	"pro-e-tnd": {
		description:
			"Vous recevez du public et souhaitez mieux accueillir les personnes concernées.",
		displayName: "un professionnel accueillant du public",
	},
	gp: {
		description:
			"Vous souhaitez mieux comprendre l'autisme et les troubles du neurodéveloppement.",
		displayName: "curieux d'en savoir plus",
	},
};

const THEMES = {
	sco: "Scolarisation, aménagements et accompagnement à l'école",
	dr: "Droits, aides et démarches administratives",
	diag: "Repérage, bilans et parcours de diagnostic",
	def: "Comprendre les troubles du neurodéveloppement",
	pg: "Méthodes et outils d'apprentissage",
	sr: "Particularités sensorielles et aménagements",
	cm: "Outils et méthodes de communication",
	sb: "Faire connaître les troubles et changer le regard",
};

const craContent = () =>
	richText(
		heading("h2", "Les Centres Ressources Autisme"),
		paragraph(
			"Les Centres Ressources Autisme (CRA) sont des structures médico-sociales présentes dans chaque région. Ils s'adressent aux personnes autistes, à leurs proches et aux professionnels qui les accompagnent.",
		),
		paragraph(
			"Leur équipe réunit des professionnels de plusieurs disciplines : médecins, psychologues, éducateurs, documentalistes…",
		),
		heading("h2", "Missions des CRA"),
		paragraph(
			"Les CRA accueillent, informent et orientent les personnes concernées et leurs familles. Ils apportent leur appui à la réalisation des diagnostics et des évaluations les plus complexes.",
		),
		paragraph(
			"Ils organisent également des actions de sensibilisation et de formation, et animent un réseau régional d'acteurs de l'autisme.",
		),
		heading("h2", "Implantation territoriale"),
		paragraph(
			"Il existe un CRA dans chaque région, en métropole comme en outre-mer. Certains disposent d'antennes départementales afin d'être au plus près des personnes.",
		),
		heading("h2", "Accéder à un CRA près de chez vous"),
		paragraph(
			"Les coordonnées de chaque CRA sont disponibles dans l'annuaire du site. Vous pouvez contacter directement le centre de votre région.",
		),
	);

async function prepareTexts() {
	const { docs: personas } = await api("GET", "/personas?limit=50&depth=0");
	for (const persona of personas) {
		const wanted = PERSONAS[persona.slug];
		if (
			!wanted ||
			Object.entries(wanted).every(([key, value]) => persona[key] === value)
		)
			continue;
		await api("PATCH", `/personas/${persona.id}?depth=0`, wanted);
		console.log(`~ persona ${persona.slug}`);
	}
	const { docs: themes } = await api("GET", "/themes?limit=50&depth=0");
	for (const theme of themes) {
		const description = THEMES[theme.slug];
		if (!description || theme.description === description) continue;
		await api("PATCH", `/themes/${theme.id}?depth=0`, { description });
		console.log(`~ thème ${theme.slug}`);
	}
	const cra = (await api("GET", "/pages?depth=0&where[slug][equals]=cra"))
		.docs[0];
	if (cra && JSON.stringify(cra.content).includes("Lorem ipsum")) {
		await api("PATCH", `/pages/${cra.id}?depth=0`, {
			content: craContent(),
			_status: "published",
		});
		console.log("~ page CRA");
	}
	// Image d'en-tête du premier parcours (sinon un pictogramme vide sur le site).
	const journey = await api("GET", "/journeys/1?depth=0");
	if (!journey.image) {
		await api("PATCH", "/journeys/1?depth=0", { image: 7 });
		console.log("~ image du parcours 1");
	}
}

// --- Modalités de sélection ---------------------------------------------------
// Une modalité avec un cartouche distinct de son nom et un lien « En savoir
// plus » : c'est celle de la formation montrée dans les captures.
async function prepareSelection() {
	const { docs } = await api(
		"GET",
		"/commissions?depth=0&where[slug][equals]=commission-des-reperes",
	);
	const [commission] = docs;
	if (!commission || commission.showLink) return;
	await api("PATCH", `/commissions/${commission.id}?depth=0`, {
		badgeLabel: "Repères nationaux",
		showLink: true,
		link: {
			type: "internal",
			internalUrl: "/presentation-formations-tnd#selection",
		},
	});
	console.log(`~ modalité de sélection ${commission.id} : cartouche et lien`);
}

// --- Demandes des formulaires de contact --------------------------------------
// Envoyées comme le ferait un visiteur, via les formulaires du site : elles ne
// peuvent pas être créées depuis le back-office. Les services fictifs de
// 03-contact-fictif.mjs doivent tourner, sinon toutes apparaissent en « Échec ».
// Seule la demande envoyée avec FAILING_EMAIL est refusée, pour illustrer ce statut.
const FAILING_EMAIL = "p.lefevre@exemple.fr";
const DEMANDES = [
	[
		"submitParticuliers",
		{
			civility: "Madame",
			firstName: "Sophie",
			lastName: "Bernard",
			email: "sophie.bernard@exemple.fr",
			departement: "35 - Ille-et-Vilaine",
			objet: "Diagnostic",
			classification: "Parent d’un enfant concerné",
			sexe: "Masculin",
			ageRange: "De 4 à 12 ans",
			message:
				"Bonjour, l'école nous conseille de faire un bilan pour notre fils de 6 ans. Vers qui pouvons-nous nous tourner dans notre département ?",
			newsletter: false,
			consent: true,
		},
	],
	[
		"submitProsCra",
		{
			profile: "pro-cra",
			firstName: "Camille",
			lastName: "Roux",
			email: "camille.roux@exemple.fr",
			craName: "CRA Bretagne",
			craRole: "Chargée de communication",
			wish: "propose-content",
			message:
				"Bonjour, nous venons de publier un livret sur l'accès aux soins et souhaitons vous le proposer.",
		},
	],
	[
		"submitParticuliers",
		{
			civility: "Monsieur",
			firstName: "Karim",
			lastName: "Haddad",
			email: "karim.haddad@exemple.fr",
			departement: "69 - Rhône",
			objet: "Droit",
			classification: "Proche d'une personne concernée",
			message:
				"Bonjour, mon frère est autiste et vient d'avoir 20 ans. Quelles aides peut-il demander maintenant ?",
			consent: true,
		},
	],
	[
		"submitParticuliers",
		{
			civility: "Madame",
			firstName: "Pauline",
			lastName: "Lefèvre",
			email: FAILING_EMAIL,
			departement: "31 - Haute-Garonne",
			objet: "Éducation",
			classification: "Enseignant",
			message:
				"Bonjour, je cherche des ressources pour accueillir un élève autiste dans ma classe de CE1.",
			consent: true,
		},
	],
	[
		"submitProsCra",
		{
			profile: "pro-cra",
			firstName: "Thomas",
			lastName: "Girard",
			email: "thomas.girard@exemple.fr",
			craName: "CRA Occitanie",
			craRole: "Psychologue",
			wish: "newsletter",
			message:
				"Bonjour, pourriez-vous m'inscrire à la newsletter destinée aux professionnels des CRA ?",
		},
	],
	[
		"submitParticuliers",
		{
			civility: "Madame",
			firstName: "Jeanne",
			lastName: "Morel",
			email: "jeanne.morel@exemple.fr",
			departement: "13 - Bouches-du-Rhône",
			objet: "Accompagnement",
			classification: "Usager concerné",
			sexe: "Féminin",
			ageRange: "De 26 à 50 ans",
			message:
				"Bonjour, j'ai reçu un diagnostic d'autisme à l'âge adulte. Existe-t-il des groupes d'échange près de chez moi ?",
			newsletter: true,
			consent: true,
		},
	],
];

async function prepareSubmissions() {
	const { totalDocs } = await api("GET", "/form-submissions?limit=1");
	if (totalDocs) return;
	for (const [procedure, json] of DEMANDES) {
		const res = await fetch(`${BASE}/api/trpc/contact.${procedure}`, {
			method: "POST",
			headers: { "Content-Type": "application/json" },
			body: JSON.stringify({ json }),
		});
		if (!res.ok && json.email !== FAILING_EMAIL)
			throw new Error(
				`Demande ${json.email} → ${res.status} : 03-contact-fictif.mjs tourne-t-il ? ${(await res.text()).slice(0, 300)}`,
			);
		console.log(`+ demande ${json.email} (${res.ok ? "envoyée" : "échec"})`);
		// Une seconde d'écart : la liste est triée par date de la demande. Toutes
		// portent la date du jour ; pour la capture du guide, celles des cinq
		// premières ont été reculées de quelques jours directement en base
		// (colonnes created_at et updated_at de la table form_submissions).
		await new Promise((r) => setTimeout(r, 1000));
	}
}

// --- Préférences d'affichage (colonnes de la liste des médias) ---------------
async function prepareColumns() {
	const columns = [
		{ accessor: "filename", active: true },
		{ accessor: "alt", active: true },
		{ accessor: "folder", active: true },
		{ accessor: "updatedAt", active: true },
	];
	for (const compte of Object.values(COMPTES)) {
		if (!(await login(compte)))
			throw new Error(`Connexion impossible : ${compte.email}`);
		await api("POST", "/payload-preferences/collection-medias", {
			value: { columns },
		});
	}
}

// ---------------------------------------------------------------------------
if (!(await login(COMPTES.admin)) && !(await login(SEED_ADMIN))) {
	throw new Error(
		"Connexion administrateur impossible : la base a-t-elle été seedée ?",
	);
}
const pdfIds = await prepareMedias();
await prepareUsers();
const guides = await prepareGuides(pdfIds);
await prepareTexts();
await prepareRedirects(guides);
await prepareSelection();
await prepareSubmissions();
await prepareColumns();
console.log("Données de démonstration prêtes.", JSON.stringify(guides));
