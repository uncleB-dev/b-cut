const STORAGE_KEY = "opencut-favorite-fonts";

function readStoredFavorites(): string[] {
	if (typeof localStorage === "undefined") return [];
	try {
		const raw = localStorage.getItem(STORAGE_KEY);
		if (!raw) return [];
		const parsed: unknown = JSON.parse(raw);
		if (!Array.isArray(parsed)) return [];
		return parsed.filter((item): item is string => typeof item === "string");
	} catch {
		return [];
	}
}

export function getFavoriteFonts(): Set<string> {
	return new Set(readStoredFavorites());
}

export function toggleFavoriteFont({
	family,
}: {
	family: string;
}): Set<string> {
	const next = getFavoriteFonts();
	if (next.has(family)) {
		next.delete(family);
	} else {
		next.add(family);
	}
	if (typeof localStorage !== "undefined") {
		localStorage.setItem(STORAGE_KEY, JSON.stringify([...next]));
	}
	return next;
}
