import config from "@payload-config";
import { getPayload } from "payload";
import { seedCommissions } from "./tasks/commissions";

try {
	const payload = await getPayload({ config });
	await seedCommissions(payload);
	console.log("Commissions créées ou mises à jour.");
} catch (error) {
	console.error("Seed des commissions échoué :", error);
	process.exitCode = 1;
} finally {
	process.exit();
}
