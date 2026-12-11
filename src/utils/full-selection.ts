export const ALL_PERSONAS_LABEL = "Tout public";

export const ALL_THEMES_LABEL = "Tous les thèmes";

/**
 * Vrai quand un contenu est relié à l'intégralité des éléments d'une
 * taxonomie (troubles, thèmes…) : on affiche alors un seul badge
 * (« Tous TND », « Tous les thèmes »…) plutôt que la liste complète.
 */
export const isFullSelection = (
	items: { id?: number | null }[],
	total: number,
) => total > 0 && new Set(items.map((item) => item.id)).size >= total;
