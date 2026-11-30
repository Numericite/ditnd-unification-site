import config from "@payload-config";
import { type Payload, getPayload } from "payload";
import coursesPageTask from "./tasks/courses-page";
import { coursesPageMedias, createMedia } from "./tasks/medias";

const force = process.argv.includes("--force");

const findOrCreateMedia = async (
	payload: Payload,
	media: (typeof coursesPageMedias)[keyof typeof coursesPageMedias],
) => {
	const stem = media.filename.replace(/\.[^.]+$/, "");
	const { docs } = await payload.find({
		collection: "medias",
		where: { filename: { contains: stem } },
		limit: 1,
		depth: 0,
	});
	return docs[0]?.id ?? createMedia(payload, media);
};

const run = async () => {
	const payload = await getPayload({ config });
	const existing = await payload.findGlobal({
		slug: "courses-page",
		depth: 0,
	});

	if (existing.platforms?.title && !force) {
		console.log(
			"Page Me former : contenu déjà présent, rien à faire (--force pour l'écraser).",
		);
		return;
	}

	const featured = await findOrCreateMedia(payload, coursesPageMedias.featured);
	const left = await findOrCreateMedia(payload, coursesPageMedias.left);
	const right = await findOrCreateMedia(payload, coursesPageMedias.right);
	const header = await findOrCreateMedia(payload, coursesPageMedias.header);
	await coursesPageTask(payload, { featured, left, right, header });
	console.log("Page Me former : contenu par défaut créé.");
};

try {
	await run();
} catch (error) {
	console.error("Seed de la page Se former échoué :", error);
	process.exitCode = 1;
} finally {
	process.exit();
}
