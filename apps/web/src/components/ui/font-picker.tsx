"use client";

import { useState, useMemo, useRef, useEffect, useCallback, type CSSProperties } from "react";
import { List, type RowComponentProps } from "react-window";
import {
	Popover,
	PopoverContent,
	PopoverTrigger,
} from "@/components/ui/popover";
import { Input } from "@/components/ui/input";
import { Button } from "@/components/ui/button";
import { loadFullFont } from "@/fonts/google-fonts";
import { SYSTEM_FONTS } from "@/fonts/system-fonts";
import {
	addCustomFont,
	listCustomFontFamilies,
	removeCustomFont,
} from "@/fonts/custom-fonts";
import { getFavoriteFonts, toggleFavoriteFont } from "@/fonts/favorites";
import type { FontAtlas, FontAtlasEntry } from "@/fonts/types";
import { useFontAtlas } from "@/fonts/use-font-atlas";
import { cn } from "@/utils/ui";
import { ChevronDown, Plus, Search, Star, X } from "lucide-react";
import { HugeiconsIcon } from "@hugeicons/react";
import { TextIcon } from "@hugeicons/core-free-icons";
import { toast } from "sonner";

const FONT_TABS = [
	{ key: "all", label: "All fonts" },
	{ key: "my-fonts", label: "My fonts" },
	{ key: "favorites", label: "Favorites" },
] as const;

type FontTab = (typeof FONT_TABS)[number]["key"];

const ROW_HEIGHT = 40;
const PREVIEW_SCALE = 0.8;
const LIST_WIDTH = 288;
const MAX_LIST_HEIGHT = 288;
const OVERSCAN = 15;

const FONT_FILE_ACCEPT = ".ttf,.otf,.woff,.woff2";

interface FontPickerProps {
	defaultValue?: string;
	onValueChange?: (value: string) => void;
	className?: string;
}

export function FontPicker({
	defaultValue,
	onValueChange,
	className,
}: FontPickerProps) {
	const [open, setOpen] = useState(false);
	const [search, setSearch] = useState("");
	const [activeTab, setActiveTab] = useState<FontTab>("all");
	const [customFamilies, setCustomFamilies] = useState<string[]>([]);
	const [favoriteFonts, setFavoriteFonts] = useState<Set<string>>(
		() => new Set(),
	);
	const searchInputRef = useRef<HTMLInputElement>(null);
	const fileInputRef = useRef<HTMLInputElement>(null);
	const { atlas, status, fontNames, retry: handleRetry } = useFontAtlas({ open });

	useEffect(() => {
		if (!open) return;
		let cancelled = false;
		listCustomFontFamilies().then((families) => {
			if (!cancelled) setCustomFamilies(families);
		});
		setFavoriteFonts(getFavoriteFonts());
		return () => {
			cancelled = true;
		};
	}, [open]);

	const customFontSet = useMemo(
		() => new Set(customFamilies),
		[customFamilies],
	);

	const allFonts = useMemo(() => {
		const merged = new Set([...fontNames, ...customFamilies]);
		return [...merged].sort((a, b) => a.localeCompare(b));
	}, [fontNames, customFamilies]);

	const tabFonts = useMemo(() => {
		if (activeTab === "my-fonts") return customFamilies;
		if (activeTab === "favorites") {
			return allFonts.filter((name) => favoriteFonts.has(name));
		}
		return allFonts;
	}, [activeTab, allFonts, customFamilies, favoriteFonts]);

	const filteredFonts = useMemo(() => {
		if (!search) return tabFonts;
		const query = search.toLowerCase();
		return tabFonts.filter((name) => name.toLowerCase().includes(query));
	}, [tabFonts, search]);

	const listHeight = Math.min(
		MAX_LIST_HEIGHT,
		filteredFonts.length * ROW_HEIGHT,
	);

	const handleSelect = useCallback(
		async ({ family }: { family: string }) => {
			if (!SYSTEM_FONTS.has(family) && !customFontSet.has(family)) {
				try {
					await loadFullFont({ family });
				} catch {
					// ignore load failure, font will fall back to system default
				}
			}
			onValueChange?.(family);
			setOpen(false);
		},
		[onValueChange, customFontSet],
	);

	const handleToggleFavorite = useCallback(
		({ family }: { family: string }) => {
			setFavoriteFonts(toggleFavoriteFont({ family }));
		},
		[],
	);

	const handleRemoveCustom = useCallback(
		async ({ family }: { family: string }) => {
			try {
				await removeCustomFont({ family });
				setCustomFamilies(await listCustomFontFamilies());
			} catch {
				toast.error(`Failed to remove "${family}"`);
			}
		},
		[],
	);

	const handleAddFontFiles = useCallback(
		async ({ files }: { files: FileList | null }) => {
			if (!files || files.length === 0) return;
			const results = await Promise.allSettled(
				[...files].map((file) => addCustomFont({ file })),
			);
			for (const result of results) {
				if (result.status === "rejected") {
					toast.error(
						result.reason instanceof Error
							? result.reason.message
							: "Failed to add font",
					);
				}
			}
			const addedCount = results.filter(
				(result) => result.status === "fulfilled",
			).length;
			if (addedCount > 0) {
				toast.success(
					addedCount === 1 ? "Font added" : `${addedCount} fonts added`,
				);
				setCustomFamilies(await listCustomFontFamilies());
			}
		},
		[],
	);

	useEffect(() => {
		if (!open) {
			setSearch("");
			setActiveTab("all");
		}
	}, [open]);

	const activeTabLabel =
		FONT_TABS.find((t) => t.key === activeTab)?.label.toLowerCase() ?? "";
	const isMyFontsTab = activeTab === "my-fonts";
	const showAtlasStates = !isMyFontsTab;
	const showList =
		filteredFonts.length > 0 && (isMyFontsTab || (status === "idle" && atlas));

	return (
		<Popover open={open} onOpenChange={setOpen}>
			<PopoverTrigger
				className={cn(
					"border-border bg-accent flex h-7 w-full cursor-pointer items-center justify-between gap-1 rounded-md border px-2.5 text-sm whitespace-nowrap focus-visible:border-primary focus-visible:ring-0 focus:outline-hidden",
					className,
				)}
			>
				<div className="flex min-w-0 items-center gap-1.5">
					<span className="text-muted-foreground [&_svg]:size-3.5 shrink-0">
						<HugeiconsIcon icon={TextIcon} />
					</span>
					<span className="truncate" style={{ fontFamily: defaultValue }}>
						{defaultValue ?? "Select a font"}
					</span>
				</div>
				<ChevronDown className="size-3 shrink-0 opacity-50" />
			</PopoverTrigger>
			<PopoverContent
				className="w-72 p-0 overflow-hidden"
				align="start"
				side="left"
				onOpenAutoFocus={(event) => {
					event.preventDefault();
					searchInputRef.current?.focus();
				}}
				onCloseAutoFocus={(event) => {
					event.preventDefault();
					event.stopPropagation();
				}}
			>
				<div className="relative px-3 py-1.5">
					<Search className="absolute left-3 top-1/2 -translate-y-1/2 size-3.5 shrink-0 opacity-50" />
					<Input
						ref={searchInputRef}
						placeholder={`Search ${activeTabLabel}...`}
						value={search}
						onChange={(event) => setSearch(event.target.value)}
						size="xs"
						className="w-full pl-5 bg-transparent border-none! shadow-none!"
					/>
				</div>
				<div className="flex border-b px-3">
					{FONT_TABS.map((tab) => (
						<button
							key={tab.key}
							type="button"
							className={cn(
								"px-3 py-1.5 text-xs border-b-2 -mb-px",
								activeTab === tab.key
									? "border-foreground text-foreground"
									: "border-transparent text-muted-foreground hover:text-foreground",
							)}
							onClick={() => setActiveTab(tab.key)}
						>
							{tab.label}
						</button>
					))}
				</div>
				{isMyFontsTab && (
					<div className="border-b px-3 py-2">
						<Button
							variant="outline"
							size="sm"
							className="w-full"
							onClick={() => fileInputRef.current?.click()}
						>
							<Plus className="size-3.5" />
							Add font (.ttf, .otf, .woff)
						</Button>
						<input
							ref={fileInputRef}
							type="file"
							hidden
							multiple
							accept={FONT_FILE_ACCEPT}
							data-testid="custom-font-input"
							onChange={(event) => {
								void handleAddFontFiles({ files: event.currentTarget.files });
								event.currentTarget.value = "";
							}}
						/>
					</div>
				)}
				{showAtlasStates && status === "loading" && (
					<div className="py-8 text-center text-sm text-muted-foreground">
						Loading fonts...
					</div>
				)}
				{showAtlasStates && status === "error" && (
					<div className="flex flex-col items-center gap-3 py-8 px-4">
						<p className="text-sm text-muted-foreground text-center">
							Failed to load font previews.
						</p>
						<Button variant="outline" size="sm" onClick={handleRetry}>
							Retry
						</Button>
					</div>
				)}
				{isMyFontsTab && customFamilies.length === 0 && (
					<div className="py-6 px-4 text-center text-sm text-muted-foreground">
						No custom fonts yet. Add font files to use them in your videos.
					</div>
				)}
				{activeTab === "favorites" &&
					status === "idle" &&
					tabFonts.length === 0 && (
						<div className="py-6 px-4 text-center text-sm text-muted-foreground">
							No favorites yet. Click the star next to a font to pin it here.
						</div>
					)}
				{status === "idle" &&
					tabFonts.length > 0 &&
					filteredFonts.length === 0 && (
						<div className="py-6 text-center text-sm text-muted-foreground">
							No fonts found.
						</div>
					)}
				{showList && (
					<List
						rowCount={filteredFonts.length}
						rowHeight={ROW_HEIGHT}
						overscanCount={OVERSCAN}
						rowComponent={FontRow}
						rowProps={{
							atlas,
							filteredFonts,
							selectedFont: defaultValue,
							favoriteFonts,
							customFonts: customFontSet,
							isMyFontsTab,
							onFontSelect: handleSelect,
							onToggleFavorite: handleToggleFavorite,
							onRemoveCustom: handleRemoveCustom,
						}}
						style={{ height: listHeight, width: LIST_WIDTH }}
					/>
				)}
			</PopoverContent>
		</Popover>
	);
}

function FontSpritePreview({ entry }: { entry: FontAtlasEntry }) {
	return (
		<div
			className="shrink-0"
			style={{
				width: entry.w,
				height: ROW_HEIGHT,
				backgroundColor: "currentColor",
				WebkitMaskImage: `url(/fonts/font-chunk-${entry.ch}.avif)`,
				WebkitMaskPosition: `-${entry.x}px -${entry.y}px`,
				WebkitMaskRepeat: "no-repeat",
				maskImage: `url(/fonts/font-chunk-${entry.ch}.avif)`,
				maskPosition: `-${entry.x}px -${entry.y}px`,
				maskRepeat: "no-repeat",
				transform: `scale(${PREVIEW_SCALE})`,
				transformOrigin: "left center",
			}}
		/>
	);
}

type FontRowProps = {
	atlas: FontAtlas | null;
	filteredFonts: string[];
	selectedFont: string | undefined;
	favoriteFonts: Set<string>;
	customFonts: Set<string>;
	isMyFontsTab: boolean;
	onFontSelect: (params: { family: string }) => void;
	onToggleFavorite: (params: { family: string }) => void;
	onRemoveCustom: (params: { family: string }) => void;
};

function FontRow({
	index,
	style,
	atlas,
	filteredFonts,
	selectedFont,
	favoriteFonts,
	customFonts,
	isMyFontsTab,
	onFontSelect,
	onToggleFavorite,
	onRemoveCustom,
}: RowComponentProps<FontRowProps>) {
	const fontName = filteredFonts[index];
	const entry = atlas?.fonts[fontName];
	const isSelected = fontName === selectedFont;
	const isFavorite = favoriteFonts.has(fontName);
	const isCustom = customFonts.has(fontName);

	return (
		<div
			role="option"
			aria-selected={isSelected}
			aria-label={fontName}
			tabIndex={0}
			style={style as CSSProperties}
			className={cn(
				"group/font-row flex w-full cursor-pointer items-center gap-2 px-3 outline-hidden hover:bg-popover-hover",
				isSelected && "bg-popover-hover",
			)}
			onClick={() => onFontSelect({ family: fontName })}
			onKeyDown={(event) => {
				if (event.key === "Enter" || event.key === " ") {
					event.preventDefault();
					onFontSelect({ family: fontName });
				}
			}}
		>
			<div className="min-w-0 flex-1 overflow-hidden">
				{entry ? (
					<FontSpritePreview entry={entry} />
				) : (
					<span
						className="text-xl text-foreground/85"
						style={{ fontFamily: `"${fontName}"` }}
					>
						{fontName}
					</span>
				)}
			</div>
			{isCustom && isMyFontsTab && (
				<button
					type="button"
					aria-label={`Remove ${fontName}`}
					title="Remove font"
					className="shrink-0 rounded p-1 text-muted-foreground opacity-0 transition-opacity group-hover/font-row:opacity-100 hover:text-destructive"
					onClick={(event) => {
						event.stopPropagation();
						onRemoveCustom({ family: fontName });
					}}
				>
					<X className="size-3.5" />
				</button>
			)}
			<button
				type="button"
				aria-label={
					isFavorite ? `Unfavorite ${fontName}` : `Favorite ${fontName}`
				}
				title={isFavorite ? "Remove from favorites" : "Add to favorites"}
				className={cn(
					"shrink-0 rounded p-1 transition-opacity",
					isFavorite
						? "text-yellow-500 opacity-100"
						: "text-muted-foreground opacity-0 group-hover/font-row:opacity-100 hover:text-foreground",
				)}
				onClick={(event) => {
					event.stopPropagation();
					onToggleFavorite({ family: fontName });
				}}
			>
				<Star
					className="size-3.5"
					fill={isFavorite ? "currentColor" : "none"}
				/>
			</button>
		</div>
	);
}
