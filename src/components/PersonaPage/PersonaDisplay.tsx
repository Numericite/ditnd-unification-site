import { fr } from "@codegouvfr/react-dsfr";
import { SearchBarUI } from "../ui/SearchPage/SearchBarUI";
import { useMemo, useState } from "react";
import { courseQuery, practicalGuideQuery, slugify } from "~/utils/tools";
import type { AugmentedJourney } from "~/server/api/routers/journeys";
import { useRouter } from "next/router";
import { tss } from "tss-react/dsfr";
import SummaryContent from "../ui/CmsPage/SummaryContent";
import { useSearchParams } from "next/navigation";
import { EmptyScreenZone } from "../ui/EmptyScreenZone";
import PersonaContent from "../ui/PersonaPage/PersonaContent";
import InfoOrCoursesTabs from "../ui/PersonaPage/InfoOrCoursesTabs";

export default function PersonaDisplay({
	journey,
	from,
}: {
	journey: AugmentedJourney;
	from?: string;
}) {
	const { classes, cx } = useStyles();
	const [viewCourses, setViewCourses] = useState<boolean>(false);

	const searchParams = useSearchParams();
	const search = searchParams?.get("search");

	const router = useRouter();
	const routerCondition = router.query.condition as string;

	const [query, setQuery] = useState<string>(search ?? "");

	const filteredChapters = useMemo(() => {
		const loweredQuery = query.toLowerCase();

		return journey.chapter.map((chap) => ({
			name: chap["chapter-name"],
			guides: chap["practical-guides"].filter((guide) =>
				practicalGuideQuery(guide, routerCondition, loweredQuery),
			),
			courses:
				chap.courses?.filter((course) =>
					courseQuery(course, routerCondition, loweredQuery),
				) ?? [],
		}));
	}, [query]);

	const courses = filteredChapters.filter((chap) => chap.courses.length > 0);

	const guides = filteredChapters.filter((chap) => chap.guides.length > 0);

	const showTabs = useMemo(() => courses.length !== 0, []);

	if (!filteredChapters || filteredChapters.length === 0)
		return <EmptyScreenZone>Parcours introuvable</EmptyScreenZone>;

	const currentList = viewCourses ? courses : guides;

	const chapterLinks = currentList.map((chap) => ({
		linkProps: {
			href: `#${slugify(chap.name)}`,
		},
		text: chap.name,
	}));

	const journeyContent = (
		<>
			<h2>{`${viewCourses ? "Formations" : "Fiches pratiques"}`}</h2>
			{(viewCourses
				? journey.courseDescription
				: journey.practicalGuideDescription) && (
				<p className={cx(fr.cx("fr-text--md"), classes.tabDescription)}>
					{viewCourses
						? journey.courseDescription
						: journey.practicalGuideDescription}
				</p>
			)}
			<div className={fr.cx("fr-grid-row", "fr-grid-row--gutters")}>
				<SummaryContent
					className={cx(classes.whiteSummarySticky)}
					title="Chapitrages"
					menuLinks={chapterLinks ?? []}
					as="h3"
				/>
				<div className={fr.cx("fr-col-12", "fr-col-lg-8")}>
					<SearchBarUI value={query} onClick={(query) => setQuery(query)} />
					<div aria-live="polite" aria-atomic="false">
						{viewCourses
							? currentList.map((chap) => (
									<div key={`Course ${chap.name}`}>
										<PersonaContent
											courses={chap.courses}
											chapterName={chap.name}
											viewCourse={viewCourses}
										/>
									</div>
								))
							: currentList.map((chap) => (
									<div key={`Guides ${chap.name}`}>
										<PersonaContent
											guides={chap.guides}
											chapterName={chap.name}
											viewCourse={viewCourses}
											from={from}
										/>
									</div>
								))}
						{chapterLinks.length === 0 && (
							<div
								className={fr.cx("fr-my-2w")}
								role="alert"
								aria-live="assertive"
							>{`Aucune ${viewCourses ? "formation" : "fiche pratique"} trouvée`}</div>
						)}
					</div>
				</div>
			</div>
		</>
	);

	return (
		<div className={fr.cx("fr-container", "fr-py-4w")}>
			{showTabs ? (
				<InfoOrCoursesTabs
					viewCourses={viewCourses}
					setViewCourses={setViewCourses}
				>
					{journeyContent}
				</InfoOrCoursesTabs>
			) : (
				journeyContent
			)}
		</div>
	);
}

const useStyles = tss.withName({ PersonaDisplay }).create(() => ({
	tabDescription: {
		whiteSpace: "pre-line",
	},
	whiteSummarySticky: {
		position: "sticky",
		top: "var(--sticky-top)",
		".fr-summary__link:before": {
			visibility: "hidden",
		},
		backgroundColor: fr.colors.decisions.background.default.grey.default,
	},
}));
