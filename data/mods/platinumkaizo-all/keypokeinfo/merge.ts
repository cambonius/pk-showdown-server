export function mergeTables<T extends { [id: string]: any }>(generated: T, custom: T): T {
	const out: { [id: string]: any } = { ...generated };
	for (const id in custom) {
		const c = custom[id];
		out[id] = c && generated[id] ? { ...generated[id], ...c } : c;
	}
	return out as T;
}
