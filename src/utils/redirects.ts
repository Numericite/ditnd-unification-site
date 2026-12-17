// Legacy sections with no equivalent page: redirected to the closest section
// of the new site. Past events of the dropped news sections go to the agenda.
// Shared by src/server/redirects.ts and the page slug validation.
export const SECTION_FALLBACKS: Array<[prefix: string, target: string]> = [
	["/fiches-pratiques-autisme", "/fiches-pratiques"],
	["/accueil-se-former-tnd", "/presentation-formations-tnd"],
	["/accueil", "/reseau-tnd"],
	["/evenements-maison-de-l-autisme", "/ressources/evenements-actualites"],
	["/evenements", "/ressources/evenements-actualites"],
];
