import { themes as prismThemes } from "prism-react-renderer";
import type { Config } from "@docusaurus/types";
import type * as Preset from "@docusaurus/preset-classic";

const repoUrl = "https://github.com/AlphaArtrem/unstoppable-poly";

const config: Config = {
  title: "Unstoppable Poly",
  tagline: "A self-hosted Polymarket trading terminal you can reach from wherever the API is open to you.",
  favicon: "img/favicon.ico",

  url: "https://alphaartrem.github.io",
  baseUrl: "/unstoppable-poly/",
  organizationName: "AlphaArtrem",
  projectName: "unstoppable-poly",
  trailingSlash: false,

  // A dead link fails the build.
  onBrokenLinks: "throw",
  onBrokenAnchors: "throw",
  markdown: {
    format: "detect",
    mermaid: true,
    hooks: { onBrokenMarkdownLinks: "throw" },
  },

  i18n: { defaultLocale: "en", locales: ["en"] },
  themes: [
    "@docusaurus/theme-mermaid",
    [
      "@easyops-cn/docusaurus-search-local",
      {
        hashed: true,
        indexBlog: false,
        docsRouteBasePath: "/",
        highlightSearchTermsOnTargetPage: true,
      },
    ],
  ],

  presets: [
    [
      "classic",
      {
        docs: {
          routeBasePath: "/",
          sidebarPath: "./sidebars.ts",
          editUrl: `${repoUrl}/tree/main/website/`,
        },
        blog: false,
        theme: { customCss: "./src/css/custom.css" },
      } satisfies Preset.Options,
    ],
  ],

  themeConfig: {
    image: "img/social-card.png",
    colorMode: { defaultMode: "dark", respectPrefersColorScheme: false },
    navbar: {
      title: "Unstoppable Poly",
      logo: { alt: "Unstoppable Poly mark", src: "img/logo.svg" },
      items: [
        { type: "docSidebar", sidebarId: "docs", position: "left", label: "Docs" },
        { to: "/ai-prompts", label: "AI prompts", position: "left" },
        { href: repoUrl, label: "GitHub", position: "right" },
      ],
    },
    footer: {
      style: "dark",
      copyright:
        "Independent project, not affiliated with or endorsed by Polymarket. MIT licensed. No telemetry.",
    },
    prism: {
      theme: prismThemes.github,
      darkTheme: prismThemes.dracula,
      additionalLanguages: ["bash", "ini", "json"],
    },
    mermaid: { theme: { light: "neutral", dark: "dark" } },
  } satisfies Preset.ThemeConfig,
};

export default config;
