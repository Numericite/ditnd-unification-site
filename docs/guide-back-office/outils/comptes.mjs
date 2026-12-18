// Comptes de démonstration utilisés pour les captures du guide.
// Ils n'existent que dans la base locale jetable (yarn seed:dev) : les deux
// premiers sont ceux du seed, renommés ; le troisième est créé par
// 01-donnees-demo.mjs. Ne jamais réutiliser ces valeurs ailleurs.
export const SEED_ADMIN = { email: "admin@test.test", password: "12345" };

export const COMPTES = {
	admin: {
		id: 1,
		email: "camille.martin@example.org",
		password: "12345",
		firstName: "Camille",
		lastName: "Martin",
		role: "admin",
	},
	editor: {
		id: 2,
		email: "thomas.bernard@example.org",
		password: "1234",
		firstName: "Thomas",
		lastName: "Bernard",
		role: "editor",
	},
	coursesTeam: {
		email: "ines.petit@example.org",
		password: process.env.GUIDE_DEMO_PASSWORD || "guide-demo-local",
		firstName: "Inès",
		lastName: "Petit",
		role: "courses-team",
	},
};
