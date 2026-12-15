import { TRPCError } from "@trpc/server";
import { createTRPCRouter, publicProcedure } from "~/server/api/trpc";
import {
	createGravityFormsEntry,
	getGravityFormsConfig,
	sendGravityFormsNotifications,
	toGravityFormsEntry,
} from "~/server/gravityForms";
import {
	recordFormSubmission,
	updateFormSubmissionDelivery,
} from "~/server/formSubmissions";
import { contactParticuliersSchema } from "~/utils/contactParticuliers";
import {
	contactProsCraSchema,
	PROFILE_LABELS,
	WISH_LABELS,
} from "~/utils/contactProsCra";

const escapeHtml = (str: string) =>
	str
		.replace(/&/g, "&amp;")
		.replace(/</g, "&lt;")
		.replace(/>/g, "&gt;")
		.replace(/"/g, "&quot;")
		.replace(/'/g, "&#39;");

export const contactRouter = createTRPCRouter({
	submitProsCra: publicProcedure
		.input(contactProsCraSchema)
		.mutation(async ({ ctx, input }) => {
			if (input.website && input.website.trim() !== "") {
				ctx.payload.logger.warn(
					{ honeypot: input.website },
					"Contact pros CRA: honeypot filled, dropping submission",
				);
				return { ok: true };
			}

			const profileLabel = PROFILE_LABELS[input.profile];
			const wishLabel = WISH_LABELS[input.wish];

			const submissionId = await recordFormSubmission(ctx.payload, {
				form: "contact-pros-cra",
				firstName: input.firstName,
				lastName: input.lastName,
				email: input.email,
				phone: input.phone || null,
				profile: profileLabel,
				craName: input.craName,
				craRole: input.craRole,
				wish: wishLabel,
				message: input.message,
			});

			const recipient = process.env.CONTACT_PROS_CRA_RECIPIENT;

			if (!recipient) {
				await updateFormSubmissionDelivery(ctx.payload, submissionId, {
					deliveryStatus: "failed",
				});
				ctx.payload.logger.error(
					"CONTACT_PROS_CRA_RECIPIENT env var is not set; cannot send contact email",
				);
				throw new TRPCError({
					code: "INTERNAL_SERVER_ERROR",
					message: "Email recipient not configured.",
				});
			}

			const phoneLine = input.phone ? input.phone : "Non renseigné";

			const subject = `[Contact pros CRA] ${input.firstName} ${input.lastName} — ${wishLabel}`;

			const text = [
				`Profil : ${profileLabel}`,
				`Nom : ${input.firstName} ${input.lastName}`,
				`CRA : ${input.craName}`,
				`Fonction : ${input.craRole}`,
				`Demande : ${wishLabel}`,
				`Email : ${input.email}`,
				`Téléphone : ${phoneLine}`,
				"",
				"Message :",
				input.message,
			].join("\n");

			const html = `
				<h2>Nouveau message du formulaire de contact des professionnels des CRA</h2>
				<ul>
					<li><strong>Profil :</strong> ${escapeHtml(profileLabel)}</li>
					<li><strong>Nom :</strong> ${escapeHtml(input.firstName)} ${escapeHtml(input.lastName)}</li>
					<li><strong>CRA :</strong> ${escapeHtml(input.craName)}</li>
					<li><strong>Fonction :</strong> ${escapeHtml(input.craRole)}</li>
					<li><strong>Demande :</strong> ${escapeHtml(wishLabel)}</li>
					<li><strong>Email :</strong> <a href="mailto:${escapeHtml(input.email)}">${escapeHtml(input.email)}</a></li>
					<li><strong>Téléphone :</strong> ${escapeHtml(phoneLine)}</li>
				</ul>
				<h3>Message</h3>
				<p>${escapeHtml(input.message).replace(/\n/g, "<br />")}</p>
			`;

			try {
				await ctx.payload.sendEmail({
					to: recipient,
					replyTo: input.email,
					subject,
					text,
					html,
				});
			} catch (err) {
				await updateFormSubmissionDelivery(ctx.payload, submissionId, {
					deliveryStatus: "failed",
				});
				ctx.payload.logger.error(
					{ err },
					"Failed to send contact-pros-cra email",
				);
				throw new TRPCError({
					code: "INTERNAL_SERVER_ERROR",
					message: "Failed to send email.",
				});
			}

			await updateFormSubmissionDelivery(ctx.payload, submissionId, {
				deliveryStatus: "sent",
			});

			return { ok: true };
		}),

	submitParticuliers: publicProcedure
		.input(contactParticuliersSchema)
		.mutation(async ({ ctx, input }) => {
			if (input.website && input.website.trim() !== "") {
				ctx.payload.logger.warn(
					{ honeypot: input.website },
					"Contact particuliers: honeypot filled, dropping submission",
				);
				return { ok: true };
			}

			const submissionId = await recordFormSubmission(ctx.payload, {
				form: "contact-particuliers",
				firstName: input.firstName,
				lastName: input.lastName,
				email: input.email,
				civility: input.civility ?? null,
				objet: input.objet,
				classification: input.classification,
				departement: input.departement ?? null,
				sexe: input.sexe ?? null,
				ageRange: input.ageRange ?? null,
				message: input.message,
				newsletter: input.newsletter ?? false,
				consent: input.consent,
			});

			const config = getGravityFormsConfig();

			if (!config) {
				await updateFormSubmissionDelivery(ctx.payload, submissionId, {
					deliveryStatus: "failed",
				});
				ctx.payload.logger.error(
					"GRAVITY_FORMS_* env vars are not set; cannot send contact-particuliers entry",
				);
				throw new TRPCError({
					code: "INTERNAL_SERVER_ERROR",
					message: "Gravity Forms not configured.",
				});
			}

			let entryId: number | undefined;
			try {
				entryId = await createGravityFormsEntry(
					config,
					toGravityFormsEntry(input),
				);
				ctx.payload.logger.info(
					{ entryId },
					"Contact particuliers: Gravity Forms entry created",
				);
			} catch (err) {
				await updateFormSubmissionDelivery(ctx.payload, submissionId, {
					deliveryStatus: "failed",
				});
				ctx.payload.logger.error(
					{ err },
					"Failed to create contact-particuliers Gravity Forms entry",
				);
				throw new TRPCError({
					code: "INTERNAL_SERVER_ERROR",
					message: "Failed to send message.",
				});
			}

			await updateFormSubmissionDelivery(ctx.payload, submissionId, {
				deliveryStatus: "sent",
				gravityFormsEntryId: entryId ?? null,
			});

			if (entryId === undefined) {
				ctx.payload.logger.error(
					"Contact particuliers: Gravity Forms returned no entry id, notifications not sent",
				);
				return { ok: true };
			}

			// The entry is already saved in the WP back-office, so a notification failure must not report the message as lost.
			try {
				await sendGravityFormsNotifications(config, entryId);
			} catch (err) {
				ctx.payload.logger.error(
					{ err, entryId },
					"Failed to send contact-particuliers Gravity Forms notifications",
				);
			}

			return { ok: true };
		}),
});
