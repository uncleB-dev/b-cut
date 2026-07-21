const DB_NAME = "opencut-custom-fonts";
const DB_VERSION = 1;
const STORE_NAME = "fonts";

const FONT_FILE_EXTENSIONS = [".ttf", ".otf", ".woff", ".woff2"] as const;

export interface CustomFontRecord {
	family: string;
	fileName: string;
	data: ArrayBuffer;
	addedAt: number;
}

// family -> registered FontFace, so re-registration and removal are idempotent
const registeredFaces = new Map<string, FontFace>();

let registerPromise: Promise<Set<string>> | null = null;

function openDatabase(): Promise<IDBDatabase> {
	return new Promise((resolve, reject) => {
		const request = indexedDB.open(DB_NAME, DB_VERSION);
		request.onupgradeneeded = () => {
			const db = request.result;
			if (!db.objectStoreNames.contains(STORE_NAME)) {
				db.createObjectStore(STORE_NAME, { keyPath: "family" });
			}
		};
		request.onsuccess = () => resolve(request.result);
		request.onerror = () =>
			reject(request.error ?? new Error("Failed to open custom fonts DB"));
	});
}

function runTransaction<T>({
	mode,
	operation,
}: {
	mode: IDBTransactionMode;
	operation: (store: IDBObjectStore) => IDBRequest<T>;
}): Promise<T> {
	return openDatabase().then(
		(db) =>
			new Promise<T>((resolve, reject) => {
				const tx = db.transaction(STORE_NAME, mode);
				const request = operation(tx.objectStore(STORE_NAME));
				request.onsuccess = () => resolve(request.result);
				request.onerror = () =>
					reject(request.error ?? new Error("Custom font DB request failed"));
				tx.oncomplete = () => db.close();
			}),
	);
}

function listCustomFontRecords(): Promise<CustomFontRecord[]> {
	return runTransaction<CustomFontRecord[]>({
		mode: "readonly",
		operation: (store) => store.getAll() as IDBRequest<CustomFontRecord[]>,
	});
}

async function registerFace({
	family,
	data,
}: {
	family: string;
	data: ArrayBuffer;
}): Promise<void> {
	const existing = registeredFaces.get(family);
	if (existing) {
		document.fonts.delete(existing);
		registeredFaces.delete(family);
	}
	const face = new FontFace(family, data);
	await face.load();
	document.fonts.add(face);
	registeredFaces.set(family, face);
}

export function familyFromFileName({ fileName }: { fileName: string }): string {
	const base = fileName.replace(/\.[^.]+$/, "");
	return base.replace(/[-_]+/g, " ").trim();
}

export function isSupportedFontFile({ fileName }: { fileName: string }): boolean {
	const lower = fileName.toLowerCase();
	return FONT_FILE_EXTENSIONS.some((ext) => lower.endsWith(ext));
}

async function loadStoredFontsOnce(): Promise<Set<string>> {
	const records = await listCustomFontRecords();
	const failures: string[] = [];
	for (const record of records) {
		try {
			if (!registeredFaces.has(record.family)) {
				await registerFace({ family: record.family, data: record.data });
			}
		} catch {
			failures.push(record.family);
		}
	}
	if (failures.length > 0) {
		// Keep going with the fonts that did load; report the rest.
		console.warn(`Failed to register custom fonts: ${failures.join(", ")}`);
	}
	return new Set(registeredFaces.keys());
}

/**
 * Registers every stored custom font with document.fonts.
 * The IndexedDB read happens once; the returned set always reflects the
 * currently registered families (including fonts added after startup).
 */
export async function registerCustomFonts(): Promise<Set<string>> {
	if (typeof indexedDB === "undefined") {
		return new Set();
	}
	if (!registerPromise) {
		registerPromise = loadStoredFontsOnce().catch(() => new Set<string>());
	}
	await registerPromise;
	return new Set(registeredFaces.keys());
}

export async function addCustomFont({
	file,
}: {
	file: File;
}): Promise<CustomFontRecord> {
	if (!isSupportedFontFile({ fileName: file.name })) {
		throw new Error(
			`Unsupported font file "${file.name}". Use .ttf, .otf, .woff, or .woff2.`,
		);
	}

	const family = familyFromFileName({ fileName: file.name });
	if (!family) {
		throw new Error(`Could not derive a font name from "${file.name}".`);
	}

	const data = await file.arrayBuffer();
	await registerFace({ family, data });

	const record: CustomFontRecord = {
		family,
		fileName: file.name,
		data,
		addedAt: Date.now(),
	};
	await runTransaction({
		mode: "readwrite",
		operation: (store) => store.put(record),
	});
	return record;
}

export async function removeCustomFont({
	family,
}: {
	family: string;
}): Promise<void> {
	await runTransaction({
		mode: "readwrite",
		operation: (store) => store.delete(family),
	});
	const face = registeredFaces.get(family);
	if (face) {
		document.fonts.delete(face);
		registeredFaces.delete(family);
	}
}

export async function listCustomFontFamilies(): Promise<string[]> {
	const families = await registerCustomFonts();
	return [...families].sort((a, b) => a.localeCompare(b));
}
