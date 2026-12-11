"use client";

import { CheckboxInput, useConfig, useField } from "@payloadcms/ui";
import type { RelationshipFieldClientProps } from "payload";
import { useCallback, useEffect, useState } from "react";

type Props = RelationshipFieldClientProps & {
	/** Libellé de la case, par ex. « Tous TND ». */
	label: string;
};

type RelationValue = number | string | { id: number | string };

const toId = (value: RelationValue) =>
	typeof value === "object" ? value.id : value;

/**
 * Case à cocher placée au-dessus d'un champ relation `hasMany` : cochée, elle
 * remplit le champ avec tous les documents de la collection liée ; décochée,
 * elle le vide. Elle se coche d'elle-même quand tout est déjà sélectionné.
 */
export default function SelectAllRelation({
	field,
	path,
	label,
	readOnly,
}: Props) {
	const { value, setValue, disabled } = useField<RelationValue[] | null>({
		path,
	});
	const {
		config: {
			serverURL,
			routes: { api },
		},
	} = useConfig();

	const relationTo = Array.isArray(field.relationTo)
		? null
		: (field.relationTo ?? null);

	const [allIds, setAllIds] = useState<(number | string)[] | null>(null);

	useEffect(() => {
		if (!relationTo) return;
		const controller = new AbortController();

		fetch(`${serverURL}${api}/${relationTo}?limit=0&depth=0&select[id]=true`, {
			credentials: "include",
			signal: controller.signal,
		})
			.then((res) => (res.ok ? res.json() : Promise.reject(res.status)))
			.then((data: { docs: { id: number | string }[] }) =>
				setAllIds(data.docs.map((doc) => doc.id)),
			)
			.catch((err) => {
				if (!controller.signal.aborted)
					console.error(`[SelectAllRelation] ${relationTo}:`, err);
			});

		return () => controller.abort();
	}, [api, relationTo, serverURL]);

	const selected = new Set((value ?? []).map(toId));
	const isAllSelected =
		!!allIds?.length && allIds.every((id) => selected.has(id));

	const onToggle = useCallback(
		(event: React.ChangeEvent<HTMLInputElement>) => {
			if (!allIds) return;
			setValue(event.target.checked ? allIds : []);
		},
		[allIds, setValue],
	);

	if (!relationTo || field.hasMany !== true) return null;

	return (
		<div style={{ marginBottom: "0.5rem" }}>
			<CheckboxInput
				id={`field-${path.replace(/\./g, "__")}-select-all`}
				name={`${path}-select-all`}
				label={label}
				checked={isAllSelected}
				partialChecked={!isAllSelected && selected.size > 0}
				readOnly={!allIds || readOnly || disabled || field.admin?.readOnly}
				onToggle={onToggle}
			/>
		</div>
	);
}
