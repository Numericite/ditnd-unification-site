import type { Payload } from "payload";
import type { FormSubmission } from "~/payload/payload-types";
import type { ContactParticuliersInput } from "~/utils/contactParticuliers";
import {
	type ContactProsCraInput,
	PROFILE_LABELS,
	WISH_LABELS,
} from "~/utils/contactProsCra";

type SubmissionData = Omit<
	FormSubmission,
	"id" | "createdAt" | "updatedAt" | "deliveryStatus"
>;

export function toProsCraSubmission(
	input: ContactProsCraInput,
): SubmissionData {
	return {
		form: "contact-pros-cra",
		firstName: input.firstName,
		lastName: input.lastName,
		email: input.email,
		phone: input.phone || null,
		profile: PROFILE_LABELS[input.profile],
		craName: input.craName,
		craRole: input.craRole,
		wish: WISH_LABELS[input.wish],
		message: input.message,
	};
}

export function toParticuliersSubmission(
	input: ContactParticuliersInput,
): SubmissionData {
	return {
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
	};
}

// A failure to record must never block the submission itself: it is only logged.
export async function recordFormSubmission(
	payload: Payload,
	data: SubmissionData,
): Promise<FormSubmission["id"] | undefined> {
	try {
		const doc = await payload.create({
			collection: "form-submissions",
			data: { ...data, deliveryStatus: "pending" },
		});
		return doc.id;
	} catch (err) {
		payload.logger.error(
			{ err, form: data.form },
			"Failed to record form submission",
		);
		return undefined;
	}
}

export async function updateFormSubmissionDelivery(
	payload: Payload,
	id: FormSubmission["id"] | undefined,
	data: Pick<FormSubmission, "deliveryStatus" | "gravityFormsEntryId">,
): Promise<void> {
	if (id === undefined) return;
	try {
		await payload.update({ collection: "form-submissions", id, data });
	} catch (err) {
		payload.logger.error(
			{ err, id },
			"Failed to update form submission delivery status",
		);
	}
}
