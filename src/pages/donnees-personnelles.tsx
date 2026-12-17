import { fr } from "@codegouvfr/react-dsfr";
import Breadcrumb from "@codegouvfr/react-dsfr/Breadcrumb";
import type { GetServerSideProps } from "next";
import { getPayload } from "payload";
import type { DefaultTypedEditorState } from "@payloadcms/richtext-lexical";
import CmsPageLayout from "~/components/ui/CmsPage/CmsPageLayout";
import { EmptyScreenZone } from "~/components/ui/EmptyScreenZone";
import PageContent from "~/components/ui/PageContent";
import SeoMeta, { type SeoMetaGroup } from "~/components/ui/SeoMeta";
import payloadConfig from "~/payload/payload.config";
import type { Footer } from "~/payload/payload-types";

type Props = {
	title: string;
	content: DefaultTypedEditorState;
	meta: SeoMetaGroup | null;
};

export default function CookiesManagement({ title, content, meta }: Props) {
	if (!content) return <EmptyScreenZone>Contenu manquant</EmptyScreenZone>;

	return (
		<>
			<SeoMeta
				meta={meta}
				title={title}
				description="Informations sur les cookies utilisés par le site Maison de l'autisme et gestion de vos préférences."
				pathname="/donnees-personnelles"
			/>
			<div className={fr.cx("fr-container", "fr-pb-10v")}>
				<Breadcrumb
					currentPageLabel={title}
					homeLinkProps={{ href: "/" }}
					segments={[]}
				/>
				<PageContent>
					<CmsPageLayout title={title} content={content}>
						<button
							type="button"
							className={fr.cx("fr-btn", "fr-mt-2w")}
							aria-controls="fr-consent-modal"
							data-fr-opened={false}
						>
							Gérer mes préférences de cookies
						</button>
					</CmsPageLayout>
				</PageContent>
			</div>
		</>
	);
}

export const getServerSideProps: GetServerSideProps<Props> = async () => {
	const payload = await getPayload({ config: payloadConfig });
	const footer = (await payload.findGlobal({ slug: "footer" })) as Footer;

	return {
		props: {
			title: footer.personalData.title,
			meta: footer.personalDataMeta ?? null,
			content: footer.personalData
				.content as unknown as DefaultTypedEditorState,
		},
	};
};
