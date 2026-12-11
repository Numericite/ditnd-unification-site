import { withPayload } from "@payloadcms/next/withPayload";
import {
	LEGACY_UPLOAD_REDIRECTS,
	PAGE_REDIRECTS,
} from "./src/utils/page-redirects.js";
/**
 * Run `build` or `dev` with `SKIP_ENV_VALIDATION` to skip env validation. This is especially useful
 * for Docker builds.
 */

/** @type {import("next").NextConfig} */
const config = {
	reactStrictMode: true,
	webpack: (config) => {
		config.module.rules.push({
			test: /\.woff2$/,
			type: "asset/resource",
		});
		return config;
	},
	transpilePackages: ["@codegouvfr/react-dsfr", "tss-react"],
	i18n: {
		locales: ["fr"],
		defaultLocale: "fr",
	},
	experimental: {
		serverActions: {
			bodySizeLimit: "50mb",
		},
	},
	async redirects() {
		return [
			{
				source: "/:path*",
				has: [{ type: "host", value: "www\\.maisondelautisme\\.gouv\\.fr" }],
				destination: "https://maisondelautisme.gouv.fr/:path*",
				permanent: true,
			},
			...PAGE_REDIRECTS.map((redirect) => ({ ...redirect, permanent: true })),
			// Sitemaps Yoast de l'ancien site WordPress.
			...["/sitemap_index.xml", "/page-sitemap.xml", "/wp-sitemap.xml"].map(
				(source) => ({ source, destination: "/sitemap.xml", statusCode: 301 }),
			),
			// PDF de l'ancien site disparus ou mal recopiés ailleurs. À traiter ici :
			// le rewrite /app/uploads/* vers S3 passe avant les redirections en base.
			...LEGACY_UPLOAD_REDIRECTS.map((redirect) => ({
				...redirect,
				permanent: true,
			})),
		];
	},
	async rewrites() {
		// Médias hérités de l'ancien site WordPress : les URLs /app/uploads/*
		// (backlinkées depuis l'extérieur, notamment ~200 PDF) sont servies depuis
		// le préfixe legacy/ du bucket S3 — voir docs/plan-redirections-seo.md
		return [
			{
				source: "/app/uploads/:path*",
				destination: `https://${process.env.S3_BUCKET || "ditnd-unification"}.s3.${process.env.S3_REGION || "eu-west-3"}.amazonaws.com/legacy/app/uploads/:path*`,
			},
		];
	},
	async headers() {
		if (process.env.NEXT_PUBLIC_NOINDEX !== "true") return [];
		return [
			{
				source: "/:path*",
				headers: [
					{
						key: "X-Robots-Tag",
						value: "noindex, nofollow, noarchive",
					},
				],
			},
		];
	},
};

export default withPayload(config, { devBundleServerPackages: false });
