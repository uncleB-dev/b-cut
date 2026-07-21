import { ThemeProvider } from "next-themes";
import "./globals.css";
import { Toaster } from "../components/ui/sonner";
import { ChangelogNotification } from "@/changelog/components/changelog-notification";
import { TooltipProvider } from "../components/ui/tooltip";
import { baseMetaData } from "./metadata";
import { BotIdClient } from "botid/client";
import { Inter, Noto_Sans_KR } from "next/font/google";

const siteFont = Inter({ subsets: ["latin"] });
// Korean glyph coverage for UI text (Inter is latin-only); loaded via
// unicode-range so it only downloads when Hangul is actually rendered.
const koreanFont = Noto_Sans_KR({ subsets: ["latin"] });

export const metadata = baseMetaData;

const protectedRoutes = [
	{
		path: "/none",
		method: "GET",
	},
];

export default function RootLayout({
	children,
}: Readonly<{
	children: React.ReactNode;
}>) {
	return (
		<html lang="en" suppressHydrationWarning>
			<head>
				<BotIdClient protect={protectedRoutes} />
			</head>
			<body
				className="font-sans antialiased"
				style={{
					fontFamily: `${siteFont.style.fontFamily}, ${koreanFont.style.fontFamily}, sans-serif`,
				}}
			>
				<ThemeProvider
					attribute="class"
					defaultTheme="system"
					disableTransitionOnChange={true}
				>
					<TooltipProvider>
						<Toaster />
						{children}
					</TooltipProvider>
				</ThemeProvider>
			</body>
		</html>
	);
}
