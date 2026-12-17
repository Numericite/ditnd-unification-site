import type { BasePayload } from "payload";

export default async function coursesPageTask(
	payload: BasePayload,
	images: { featured: number; left: number; right: number; header: number } = {
		featured: 8,
		left: 9,
		header: 10,
		right: 11,
	},
) {
	await payload.updateGlobal({
		slug: "courses-page",
		data: {
			header: {
				title: "Se former sur l'autisme et les troubles du neurodéveloppement",
				description:
					"Des formations fiables, répondant aux recommandations de bonnes pratiques professionnelles, sélectionnées par une commission d'experts, pour les personnes concernées, les proches et les professionnels.",
				image: images.header,
				primaryLink: {
					label: "Les formations",
					link: { type: "internal", internalUrl: "/formations" },
				},
				secondaryLink: {
					label: "Critères de sélection",
					link: { type: "internal", internalUrl: "/formations" },
				},
			},
			platforms: {
				title: "Les offres de formation",
				description:
					"Trois portes d'entrée pour vous former : notre catalogue de formations sélectionnées par notre commission, et les plateformes de nos partenaires.",
				cards: [
					{
						badge: null,
						title: "Les formations référencées",
						image: images.featured,
						description:
							"Des formations proposées par des organismes de formation et évaluées par une commission. Filtrez-les par trouble, thématique, public et format.",
						link: {
							label: "Voir les formations",
							url: "/formations",
						},
					},
					{
						badge: null,
						title: "Les formations conformes aux repères nationaux",
						image: images.right,
						description:
							"Les Repères nationaux de la formation dans le champ des TND fixent des critères communs, clairs et transparents pour apprécier la qualité des formations. Une commission animée par la DITND, qui réunit notamment les centres d'excellence TND, le GNCRA, le GIS TND, Atypie Friendly, le Lillab et des personnes concernées, examine les formations déposées par les organismes. Celles qui sont jugées conformes aux Repères sont valorisées pour trois ans.",
						link: {
							label: "Découvrir les formations associées",
							url: "/formations?commissions=commission-des-reperes",
						},
					},
					{
						badge: null,
						title: "Le Campus du GNCRA",
						image: images.left,
						description:
							"Comprendre, apprendre et mieux accompagner. Des formations sur l'autisme et les troubles du neurodéveloppement, conçues avec des experts nationaux. Campus est une plateforme en ligne, créée par le GNCRA. Vous y trouverez des modules de formation à destination des différents publics concernés par les TND.",
						link: {
							label: "Accéder au Campus",
							url: "https://campus.gncra.fr/",
						},
					},
				],
			},
			selection: {
				title: "Comment sont sélectionnées nos formations ?",
				description:
					"Avant d'être référencée sur notre site, chaque formation est évaluée en trois étapes.",
				steps: [
					{
						title: "L'organisme propose sa formation à référencer",
						description:
							"L'organisme de formation soumet l'ensemble des pièces à la commission.",
					},
					{
						title: "Les membres de la commission l'évaluent",
						description:
							"Chaque membre de la commission analyse via une grille de repère.",
					},
					{
						title: "La commission délibère et arbitre",
						description: "La formation est ensuite référencée sur le site.",
					},
				],
				link: {
					label: "En savoir plus sur les critères de sélection",
					url: "/formations",
				},
			},
			catalogue: {
				title: "Catalogue des formations",
				intro:
					"Des formations sur l'autisme et les troubles du neurodéveloppement, proposées par des organismes de formation et évaluées par une commission. Filtrez-les par trouble, thématique, public, format ou commission.",
				moreLink: {
					label: "Comment sont sélectionnées les formations ?",
					link: {
						type: "internal",
						internalUrl: "/presentation-formations-tnd#selection",
					},
				},
			},
			catalogueMeta: {
				description:
					"Découvrez les formations sur l'autisme et ses troubles associés : sensibilisation, accompagnement, pratiques professionnelles.",
			},
		},
	});

	payload.logger.info("Courses page content seeded successfully");
}
