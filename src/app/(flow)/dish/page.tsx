import type { Metadata } from "next";
import { DishScreen } from "@/components/dish-screen";

export const metadata: Metadata = { title: "Your dish | Aduanipa" };

export default function DishPage() {
  return <DishScreen />;
}
