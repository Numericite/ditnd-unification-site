// Services fictifs des formulaires de contact pour les captures du guide (aucun
// envoi réel) : un serveur SMTP qui accepte tous les messages, pour le
// formulaire « professionnels des CRA », et une API Gravity Forms, pour le
// formulaire « particuliers ». Les demandes de démonstration apparaissent
// ainsi avec le statut « Envoyée » dans le back-office.
//
//   node docs/guide-back-office/outils/03-contact-fictif.mjs
//   puis, dans le .env local :
//     SMTP_HOST=localhost
//     SMTP_PORT=1025
//     CONTACT_PROS_CRA_RECIPIENT=contact@maisondelautisme.test
//     GRAVITY_FORMS_API_URL=http://127.0.0.1:4011
//     GRAVITY_FORMS_CONSUMER_KEY=cle-fictive
//     GRAVITY_FORMS_CONSUMER_SECRET=secret-fictif
//     GRAVITY_FORMS_FORM_ID=2
import { createServer as createHttpServer } from "node:http";
import { createServer as createTcpServer } from "node:net";

const SMTP_PORT = Number(process.env.SMTP_MOCK_PORT) || 1025;
const GRAVITY_PORT = Number(process.env.GRAVITY_MOCK_PORT) || 4011;

// Une demande envoyée avec cet e-mail est refusée : elle illustre le statut
// « Échec ». La même adresse figure dans 01-donnees-demo.mjs.
const FAILING_EMAIL = "p.lefevre@exemple.fr";

// --- SMTP : le strict nécessaire pour qu'un client termine son envoi -----------
createTcpServer((socket) => {
	let buffer = "";
	let inData = false;
	socket.on("error", () => {});
	socket.write("220 smtp.fictif ESMTP\r\n");
	socket.on("data", (chunk) => {
		buffer += chunk.toString("latin1");
		for (;;) {
			if (inData) {
				const end = buffer.indexOf("\r\n.\r\n");
				if (end === -1) return;
				buffer = buffer.slice(end + 5);
				inData = false;
				socket.write("250 OK\r\n");
				continue;
			}
			const eol = buffer.indexOf("\r\n");
			if (eol === -1) return;
			const command = buffer.slice(0, eol).toUpperCase();
			buffer = buffer.slice(eol + 2);
			if (command.startsWith("DATA")) {
				inData = true;
				socket.write("354 End data with <CR><LF>.<CR><LF>\r\n");
			} else if (command.startsWith("QUIT")) {
				socket.end("221 Bye\r\n");
				return;
			} else {
				socket.write("250 OK\r\n");
			}
		}
	});
}).listen(SMTP_PORT, "127.0.0.1", () => {
	console.log(`SMTP fictif : 127.0.0.1:${SMTP_PORT}`);
});

// --- Gravity Forms : création d'une entrée, puis envoi des notifications --------
let lastEntryId = 4127;

createHttpServer((req, res) => {
	let raw = "";
	req.on("data", (chunk) => {
		raw += chunk;
	});
	req.on("end", () => {
		const pathname = req.url?.split("?")[0] ?? "";
		const send = (status, body) => {
			res.writeHead(status, { "Content-Type": "application/json" });
			res.end(JSON.stringify(body));
		};
		if (req.method === "POST" && pathname === "/entries") {
			if (raw.includes(FAILING_EMAIL)) {
				send(500, { message: "Refus de démonstration" });
				return;
			}
			lastEntryId += 1;
			send(201, { id: lastEntryId });
			return;
		}
		if (
			req.method === "POST" &&
			/^\/entries\/\d+\/notifications$/.test(pathname)
		) {
			send(200, {});
			return;
		}
		send(404, {});
	});
}).listen(GRAVITY_PORT, "127.0.0.1", () => {
	console.log(`API Gravity Forms fictive : http://127.0.0.1:${GRAVITY_PORT}`);
});
