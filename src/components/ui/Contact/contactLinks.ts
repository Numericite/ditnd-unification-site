import type { HomeContactSection } from "~/payload/payload-types";
import { contactPathStore } from "~/state/store";

export const DEFAULT_PHONE_NUMBER = "0 800 71 40 40";

export const toTelHref = (phoneNumber: string) =>
	`tel:${phoneNumber.replace(/\s/g, "")}`;

export const getContactFormHref = (
	contactForm: HomeContactSection["contactForm"] | undefined,
) => contactForm?.url ?? contactPathStore.get();
