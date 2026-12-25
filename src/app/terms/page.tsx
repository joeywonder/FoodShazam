import type { Metadata } from "next";
import { OutsideLink, TextPage } from "@/components/text-page";

export const metadata: Metadata = { title: "Terms | Aduanipa" };

export default function TermsPage() {
  return (
    <TextPage
      title="Terms"
      sections={[
        {
          heading: "Dish results can be wrong",
          body: "An AI suggests what a dish is from your photo. Treat the answer as a good guess, not a fact.",
        },
        {
          heading: "Don’t rely on this for allergies",
          body: "We can’t tell you what is in a dish or whether it is safe for you. Always ask the restaurant.",
        },
        {
          heading: "Places might not serve the dish",
          body: "We list places that are likely to, but we don’t check menus. Hours, prices and ratings come from Google and can be out of date.",
        },
        {
          heading: "Your photos",
          body: "Only upload photos you have the right to use.",
        },
        {
          heading: "Google Maps",
          body: (
            <>
              By using the places and maps in this app, you also agree to the{" "}
              <OutsideLink href="https://maps.google.com/help/terms_maps/">
                Google Maps terms
              </OutsideLink>{" "}
              and the{" "}
              <OutsideLink href="https://policies.google.com/privacy">
                Google Privacy Policy
              </OutsideLink>
              .
            </>
          ),
        },
      ]}
    />
  );
}
