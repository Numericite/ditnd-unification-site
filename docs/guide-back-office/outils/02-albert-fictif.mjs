// API Albert fictive pour les captures du guide (aucun appel extérieur, aucune
// clé réelle). Adaptée de cypress/mocks/albert.mjs : seule différence, la
// « simplification » renvoie un texte facile à lire réaliste, pour que les
// captures de la version simplifiée ressemblent à la vraie fonctionnalité.
//
//   node docs/guide-back-office/outils/02-albert-fictif.mjs
//   puis, dans le .env local : ALBERT_API_URL=http://127.0.0.1:4010
import { createServer } from "node:http";

const PORT = Number(process.env.ALBERT_MOCK_PORT) || 4010;
const DIMENSIONS = 1024;

const tokenize = (text) =>
	text
		.toLowerCase()
		.normalize("NFD")
		.replace(/[̀-ͯ]/g, "")
		.split(/[^a-z0-9]+/)
		.filter((token) => token.length > 2);

const hash = (token) => {
	let value = 2166136261;
	for (const char of token) {
		value ^= char.charCodeAt(0);
		value = Math.imul(value, 16777619);
	}
	return (value >>> 0) % DIMENSIONS;
};

const embed = (text) => {
	const vector = new Array(DIMENSIONS).fill(0);
	for (const token of tokenize(text)) vector[hash(token)] += 1;
	const norm = Math.hypot(...vector);
	if (norm === 0) {
		vector[0] = 1;
		return vector;
	}
	return vector.map((value) => value / norm);
};

const cosine = (a, b) =>
	a.reduce((sum, value, index) => sum + value * b[index], 0);

const SIMPLIFIED = `## L'essentiel

L'AEEH est une aide financière.
Elle aide les parents d'un enfant en situation de handicap.

## Qui peut demander cette aide ?

Vous pouvez demander l'AEEH si :

- votre enfant a moins de 20 ans,
- votre enfant vit en France,
- le handicap de votre enfant est reconnu par la MDPH.

## Comment faire la demande ?

1. Remplissez le formulaire de demande.
2. Ajoutez le certificat médical de votre enfant.
3. Envoyez le dossier à la MDPH de votre département.

La MDPH vous répond en **4 mois environ**.

## Besoin d'aide ?

Vous pouvez appeler Autisme Info Service au 0 800 71 40 40.
L'appel est gratuit.`;

const completion = ({ messages = [], response_format }) => {
	const system =
		messages.find((message) => message.role === "system")?.content ?? "";
	const user =
		messages.findLast((message) => message.role === "user")?.content ?? "";

	if (response_format?.type === "json_object") {
		return system.includes('"keywords"')
			? JSON.stringify({
					targetSources: ["guides", "courses"],
					keywords: tokenize(user).slice(0, 5).join(", ") || "autisme",
				})
			: JSON.stringify({ content: "En résumé, voici une réponse de test." });
	}
	return SIMPLIFIED;
};

const routes = {
	"/v1/embeddings": ({ input }) => ({
		object: "list",
		data: (Array.isArray(input) ? input : [input]).map((text, index) => ({
			object: "embedding",
			index,
			embedding: embed(String(text)),
		})),
	}),
	"/v1/rerank": ({ query, documents = [] }) => {
		const target = embed(String(query));
		return {
			data: documents.map((document, index) => ({
				index,
				score: cosine(target, embed(String(document))),
			})),
		};
	},
	"/v1/chat/completions": (body) => ({
		id: "albert-mock",
		object: "chat.completion",
		choices: [
			{
				index: 0,
				finish_reason: "stop",
				message: { role: "assistant", content: completion(body) },
			},
		],
	}),
};

createServer((req, res) => {
	let raw = "";
	req.on("data", (chunk) => {
		raw += chunk;
	});
	req.on("end", () => {
		const route = routes[req.url?.split("?")[0] ?? ""];
		if (req.method !== "POST" || !route) {
			res.writeHead(404).end();
			return;
		}
		try {
			const payload = route(raw ? JSON.parse(raw) : {});
			res.writeHead(200, { "Content-Type": "application/json" });
			res.end(JSON.stringify(payload));
		} catch (error) {
			res.writeHead(400, { "Content-Type": "application/json" });
			res.end(JSON.stringify({ error: String(error) }));
		}
	});
}).listen(PORT, "127.0.0.1", () => {
	console.log(`API Albert fictive : http://127.0.0.1:${PORT}`);
});
