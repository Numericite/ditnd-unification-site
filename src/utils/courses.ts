// Valeurs des champs « Format » et « Durée » de la collection « Formations ».
// Partagées entre la config Payload et le front (badges, filtres). Les valeurs
// sont des slugs : elles servent telles quelles dans l'URL de recherche.

export const COURSE_FORMATS = [
	{ label: "Présentiel", value: "pres" },
	{ label: "Distanciel", value: "dist" },
	{ label: "Mixte", value: "mixte" },
] as const;

export type CourseFormat = (typeof COURSE_FORMATS)[number]["value"];

export const COURSE_DURATIONS = [
	{ label: "Inférieur à 1j", value: "lt1j" },
	{ label: "Entre 1 et 3j", value: "1-3j" },
	{ label: "Supérieur à 3j", value: "gt3j" },
] as const;

export type CourseDuration = (typeof COURSE_DURATIONS)[number]["value"];

export const isCourseFormat = (value: string): value is CourseFormat =>
	COURSE_FORMATS.some((format) => format.value === value);

export const isCourseDuration = (value: string): value is CourseDuration =>
	COURSE_DURATIONS.some((duration) => duration.value === value);

// Libellés des formats d'une formation, dans l'ordre des options (le champ
// accepte plusieurs valeurs).
export const courseFormatLabels = (
	values: readonly string[] | null | undefined,
) =>
	COURSE_FORMATS.filter((format) => values?.includes(format.value)).map(
		(format) => format.label,
	);

export const courseDurationLabel = (value: string | null | undefined) =>
	COURSE_DURATIONS.find((duration) => duration.value === value)?.label;

export const courseCardDescription = (course: {
	description?: string | null;
	showDescriptionOnCard?: boolean | null;
}) =>
	course.showDescriptionOnCard === false
		? undefined
		: (course.description ?? undefined);
