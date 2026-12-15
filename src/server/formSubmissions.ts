import type { Payload } from "payload";
import type { FormSubmission } from "~/payload/payload-types";

type SubmissionData = Omit<
	FormSubmission,
	"id" | "createdAt" | "updatedAt" | "deliveryStatus"
>;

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
