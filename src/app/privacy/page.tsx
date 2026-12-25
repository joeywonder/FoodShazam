import type { Metadata } from "next";
import { OutsideLink, TextPage } from "@/components/text-page";

export const metadata: Metadata = { title: "Privacy | Aduanipa" };

/** Keep this true: update it whenever the app handles data differently. */
export default function PrivacyPage() {
  return (
    <TextPage
      title="Privacy"
      sections={[
        {
          heading: "Your photos",
          body: "We remove hidden details such as where a photo was taken before it leaves your phone. The photo then goes through our server to Anthropic, whose AI identifies the dish. We don’t keep a copy. Anthropic may keep it for a limited time under its own policies.",
        },
        {
          heading: "Your location",
          body: "We ask for it only when you look for places, and you can type a city instead. We round it to about 100 metres, send it to Google to search nearby, and don’t save it.",
        },
        {
          heading: "Your internet address",
          body: "We use it for a few minutes to limit how many scans and searches one person can make. Our hosting provider may also keep it in its logs.",
        },
        {
          heading: "Google Maps",
          body: (
            <>
              Places and maps come from Google Maps. Google handles data under the{" "}
              <OutsideLink href="https://policies.google.com/privacy">
                Google Privacy Policy
              </OutsideLink>
              , which applies when you use those parts of the app.
            </>
          ),
        },
      ]}
    />
  );
}
