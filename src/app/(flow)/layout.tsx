import { ScanProvider } from "@/components/scan-provider";

export default function FlowLayout({ children }: { children: React.ReactNode }) {
  return <ScanProvider>{children}</ScanProvider>;
}
