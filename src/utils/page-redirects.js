// Pages déplacées, redirigées par next.config.js avant tout routage. En JS pour
// être importé par next.config.js ; la validation des slugs les lit aussi, car
// une page ou une rubrique servie sur l'une de ces adresses serait inaccessible.
/** @type {Array<{ source: string; destination: string }>} */
export const PAGE_REDIRECTS = [
	{ source: "/a-propos/cras", destination: "/a-propos/cra" },
	{ source: "/a-propos/glossaire", destination: "/glossaire" },
	{ source: "/gestion-des-cookies", destination: "/donnees-personnelles" },
	{ source: "/se-former", destination: "/presentation-formations-tnd" },
];

const LIVRET_AUTISME_COMPLEXE =
	"/api/medias/file/2026-DITND-Livret-preconisations-autisme-complexe_compressed.pdf";

/** @type {Array<{ source: string; destination: string }>} */
export const LEGACY_UPLOAD_REDIRECTS = [
	{
		source: "/app/uploads/2025/05/Livre-blanchabitation-pour-TSA-complexe",
		destination: LIVRET_AUTISME_COMPLEXE,
	},
	{
		source:
			"/app/uploads/2025/05/Livre-blanchabitation-pour-TSA-complexe_compressed-1.pdf",
		destination: LIVRET_AUTISME_COMPLEXE,
	},
	{
		source: "/app/uploads/2025/11/GNCRA-Brochure-Autisme-",
		destination: "/api/medias/file/GNCRA-Brochure-Autisme-Parentalite.pdf",
	},
	{
		source:
			"/app/uploads/2024/04/DP-strategienationale-TND-2023_2027_compressed.pdf",
		destination:
			"/app/uploads/2024/04/DP-strategie-nationale-TND-2023_2027_compressed.pdf",
	},
	{
		source: "/app/uploads/2026/01/Annuaire-des-formations-TSA-TND-070126.pdf",
		destination:
			"/app/uploads/2026/02/annuaire-des-formations-tsa-tnd-fevrier2026.pdf",
	},
];
