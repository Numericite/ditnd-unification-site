import config from "@payload-config";
import { getPayload } from "payload";
import { seedConditions } from "./tasks/conditions";
import { seedThemes } from "./tasks/themes";
import { seedPracticalGuides } from "./tasks/practical-guides";
import { seedCourses } from "./tasks/courses";
import { seedJourneys } from "./tasks/journeys";
import { seedMedia } from "./tasks/medias";
import homeTask from "./tasks/home";
import footerTask from "./tasks/footer";
import menuTask from "./tasks/menu";
import aboutTask from "./tasks/about";
import coursesPageTask from "./tasks/courses-page";
import { seedCommissions } from "./tasks/commissions";
import contactTask from "./tasks/contact";
import { seedPersonas } from "./tasks/personas";
import { seedNews } from "./tasks/news";
import { seedGlossary } from "./tasks/glossary";
import { seedCartography } from "./tasks/cartography";

const seedData = async () => {
	try {
		const payload = await getPayload({
			config,
		});

		await payload.create({
			collection: "users",
			data: {
				email: "admin@test.test",
				firstName: "Admin",
				lastName: "Admin",
				password: "12345",
				role: "admin",
			},
		});

		await payload.create({
			collection: "users",
			data: {
				email: "user@test.test",
				firstName: "User",
				lastName: "Test",
				password: "1234",
				role: "editor",
			},
		});
		await homeTask(payload);
		await footerTask(payload);
		await menuTask(payload);
		await seedThemes(payload);
		await seedMedia(payload);
		await aboutTask(payload);
		await coursesPageTask(payload);
		await contactTask(payload);
		await seedConditions(payload);
		await seedPersonas(payload);
		await seedNews(payload);
		await seedCommissions(payload);
		await seedCourses(payload);
		await seedPracticalGuides(payload);
		await seedJourneys(payload);
		await seedGlossary(payload);
		await seedCartography(payload);
	} catch (e) {
		console.error(e);
	} finally {
		process.exit();
	}
};

await seedData();
