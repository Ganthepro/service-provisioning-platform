import type { Metadata } from "next";
import { IBM_Plex_Mono, IBM_Plex_Sans, Zilla_Slab } from "next/font/google";
import { connection } from "next/server";
import "./globals.css";
import { Providers } from "./providers";
import { RUNTIME_CONFIG_KEY } from "@/lib/api/runtime-config";
import { serverRuntimeConfig } from "@/lib/api/server-config";

// None of these three are variable fonts, so next/font/google requires an
// explicit weight list. These are exactly the weights the design requests.
const zillaSlab = Zilla_Slab({
  variable: "--font-zilla-slab",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const ibmPlexSans = IBM_Plex_Sans({
  variable: "--font-ibm-plex-sans",
  subsets: ["latin"],
  weight: ["400", "500", "600", "700"],
  display: "swap",
});

const ibmPlexMono = IBM_Plex_Mono({
  variable: "--font-ibm-plex-mono",
  subsets: ["latin"],
  weight: ["400", "500", "600"],
  display: "swap",
});

export const metadata: Metadata = {
  title: process.env.SERVICE_NAME ?? "Provisioning Console",
  description:
    "Operator console for the service provisioning platform: microservices, templates, users and pipeline jobs.",
};

export default async function RootLayout({
  children,
}: Readonly<{
  children: React.ReactNode;
}>) {
  // Stop prerendering here. Without this, `serverRuntimeConfig()` would be
  // called while the page is prerendered at build time and its value frozen
  // into the HTML — which is the same trap as `NEXT_PUBLIC_`, just later in the
  // pipeline. Every console screen fetches its data from the browser anyway,
  // so nothing is lost by rendering per request.
  await connection();
  const config = serverRuntimeConfig();

  return (
    <html
      lang="en"
      className={`${zillaSlab.variable} ${ibmPlexSans.variable} ${ibmPlexMono.variable} h-full antialiased`}
    >
      <head>
        {/* Defines the global before any bundle runs. `<` is escaped so a
            value containing `</script>` cannot close this tag early. */}
        <script
          dangerouslySetInnerHTML={{
            __html: `window.${RUNTIME_CONFIG_KEY}=${JSON.stringify(
              config,
            ).replace(/</g, "\\u003c")}`,
          }}
        />
      </head>
      <body className="bg-canvas text-ink flex min-h-full flex-col">
        <Providers>{children}</Providers>
      </body>
    </html>
  );
}
