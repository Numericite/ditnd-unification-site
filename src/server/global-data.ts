import { getPayload } from "payload";
import payloadConfig from "~/payload/payload.config";
import type { PersonaTile } from "~/components/HomePage/PersonaTiles";
import type { TDH } from "~/state/store";
import type { Home, SeoPage } from "~/payload/payload-types";
import { REFERENCE_POPULATE } from "~/utils/links";
import {
	LOCKED_MENU_ITEMS,
	type LockedMenuItem,
	type NavItem,
	type NavLink,
	resolveLinks,
	resolveLockedItems,
	resolveMenu,
} from "~/utils/menu";
import { DEFAULT_CONTACT_PATH, pagePath } from "~/utils/pages";

export type GlobalData = {
	persons: PersonaTile[];
	professionals: PersonaTile[];
	conditions: TDH[];
	/** Nombre total de thèmes, masqués compris (badge « Tous les thèmes »). */
	themeCount: number;
	footerTitle: string;
	footerLinks: NavLink[];
	homeCMS: Home;
	seoPages: SeoPage;
	menu: NavItem[];
	lockedMenu: LockedMenuItem[];
	contactPath: string;
};

const TTL_MS = 60_000;

let cache: { data: GlobalData; expiresAt: number } | null = null;
let inflight: Promise<GlobalData> | null = null;

async function fetchGlobalData(): Promise<GlobalData> {
	const payload = await getPayload({ config: payloadConfig });

	const [
		personasResult,
		conditionsResult,
		themeCount,
		footer,
		homeCMS,
		seoPages,
		menu,
		contactPath,
	] = await Promise.all([
		payload.find({
			collection: "personas",
			limit: 0,
			select: { updatedAt: false, createdAt: false },
		}),
		payload.find({
			collection: "conditions",
			limit: 0,
			select: { updatedAt: false, createdAt: false },
		}),
		payload.count({ collection: "themes" }).then(({ totalDocs }) => totalDocs),
		payload.findGlobal({
			slug: "footer",
			depth: 2,
			populate: REFERENCE_POPULATE,
		}),
		payload.findGlobal({ slug: "home" }),
		payload.findGlobal({
			slug: "seo-pages",
			depth: 1,
			populate: { medias: { url: true } },
		}),
		payload
			.findGlobal({ slug: "menu", depth: 2, populate: REFERENCE_POPULATE })
			.then((menu) => ({
				items: resolveMenu(menu),
				locked: resolveLockedItems(menu),
			}))
			.catch((err) => {
				console.error("[global-data] menu failed:", err);
				return { items: [] as NavItem[], locked: LOCKED_MENU_ITEMS };
			}),
		payload
			.find({
				collection: "pages",
				where: {
					module: { equals: "contact-particuliers" },
					_status: { equals: "published" },
				},
				draft: false,
				sort: "createdAt",
				limit: 1,
				depth: 1,
				select: { slug: true, section: true },
				populate: { "page-sections": { slug: true } },
			})
			.then(({ docs }) => (docs[0] ? pagePath(docs[0]) : DEFAULT_CONTACT_PATH))
			.catch((err) => {
				console.error("[global-data] contact page failed:", err);
				return DEFAULT_CONTACT_PATH;
			}),
	]);

	const persons: PersonaTile[] = personasResult.docs.map((persona) => ({
		...persona,
		display: "person",
	}));

	const professionals: PersonaTile[] = personasResult.docs
		.filter((persona) => persona.slug.startsWith("pro"))
		.map((persona) => ({ ...persona, display: "afterProfessional" }));

	const conditions: TDH[] = conditionsResult.docs.map((condition) => ({
		...condition,
		display: "condition",
	}));

	return {
		persons,
		professionals,
		conditions,
		themeCount,
		footerTitle: footer.title,
		footerLinks: resolveLinks(footer.bottomLinks),
		homeCMS: homeCMS as Home,
		seoPages,
		menu: menu.items,
		lockedMenu: menu.locked,
		contactPath,
	};
}

export async function getGlobalData(): Promise<GlobalData> {
	if (cache && cache.expiresAt > Date.now()) return cache.data;
	if (inflight) return inflight;

	inflight = fetchGlobalData()
		.then((data) => {
			cache = { data, expiresAt: Date.now() + TTL_MS };
			return data;
		})
		.finally(() => {
			inflight = null;
		});

	return inflight;
}
