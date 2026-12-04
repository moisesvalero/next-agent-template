import { describe, expect, it } from "vitest";

import {
  createPageMetadata,
  createSoftwareApplicationJsonLd,
  createWebsiteJsonLd,
} from "./seo";

describe("seo helpers", () => {
  it("creates canonical metadata with locale and robots directives", () => {
    const metadata = createPageMetadata({
      title: "Contact",
      description: "Reach out to the team.",
      path: "/contact",
      locale: "en",
      noIndex: true,
    });

    expect(metadata.alternates?.canonical).toBe(
      "https://next-agent-template.vercel.app/contact",
    );
    expect(metadata.openGraph).toMatchObject({
      url: "https://next-agent-template.vercel.app/contact",
      locale: "en_US",
    });
    expect(metadata.robots).toEqual({
      index: false,
      follow: false,
    });
  });

  it("creates website json-ld respecting locale without dead search action", () => {
    const jsonLd = createWebsiteJsonLd("en");
    expect(jsonLd).toMatchObject({
      "@type": "WebSite",
      inLanguage: "en",
    });
    expect("potentialAction" in jsonLd).toBe(false);
  });

  it("creates software json-ld for answer engines", () => {
    expect(createSoftwareApplicationJsonLd()).toMatchObject({
      "@type": "SoftwareApplication",
      applicationCategory: "DeveloperApplication",
      operatingSystem: "Web",
    });
  });
});
