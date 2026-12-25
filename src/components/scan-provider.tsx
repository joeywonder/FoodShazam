"use client";

import { useRouter } from "next/navigation";
import {
  createContext,
  useCallback,
  useContext,
  useEffect,
  useMemo,
  useRef,
  useState,
} from "react";
import { messageFor, requestScan } from "@/lib/api-client";
import { NO_CHOICE, type Choice } from "@/lib/flow";
import { preparePhoto } from "@/lib/prepare-photo";
import type { PlacesScenario, ScanScenario } from "@/lib/scenarios";
import type { Clue, Identification } from "@/lib/schema/dish";

type ScanStatus =
  | { state: "idle" }
  | { state: "scanning" }
  | { state: "error"; message: string }
  | { state: "done"; result: Identification; demo: boolean };

type ScanContextValue = {
  photoUrl: string | null;
  status: ScanStatus;
  choice: Choice;
  setChoice: (choice: Choice) => void;
  clues: Clue[];
  scan: (file: File) => void;
  retry: () => void;
  reset: () => void;
  demo: { scan: ScanScenario; places: PlacesScenario };
  setDemo: (demo: { scan: ScanScenario; places: PlacesScenario }) => void;
};

const ScanContext = createContext<ScanContextValue | null>(null);

export function useScan() {
  const value = useContext(ScanContext);
  if (!value) throw new Error("useScan must be used inside ScanProvider");
  return value;
}

/** Holds one scan across the home, dish and places screens. */
export function ScanProvider({ children }: { children: React.ReactNode }) {
  const router = useRouter();
  const [photo, setPhoto] = useState<{ blob: Blob; url: string } | null>(null);
  const [status, setStatus] = useState<ScanStatus>({ state: "idle" });
  const [choice, setChoice] = useState<Choice>(NO_CHOICE);
  const [demo, setDemo] = useState<ScanContextValue["demo"]>({
    scan: "confident",
    places: "normal",
  });
  const request = useRef<AbortController | null>(null);

  // Free the previous photo's memory whenever it's replaced.
  useEffect(() => {
    if (photo) return () => URL.revokeObjectURL(photo.url);
  }, [photo]);

  const run = useCallback(
    async (getBlob: () => Promise<Blob>) => {
      request.current?.abort();
      const controller = new AbortController();
      request.current = controller;
      const { signal } = controller;
      setChoice(NO_CHOICE);
      setStatus({ state: "scanning" });
      try {
        const blob = await getBlob();
        if (signal.aborted) return;
        const { identification, demo: isDemo } = await requestScan(blob, demo.scan, signal);
        if (signal.aborted) return;
        setStatus({ state: "done", result: identification, demo: isDemo });
        if (identification.status === "dish" || identification.status === "multiple_dishes") {
          router.push("/dish");
        }
      } catch (err) {
        if (!signal.aborted) setStatus({ state: "error", message: messageFor(err) });
      }
    },
    [demo.scan, router],
  );

  const scan = useCallback(
    (file: File) => {
      setPhoto(null);
      void run(async () => {
        const blob = await preparePhoto(file);
        setPhoto({ blob, url: URL.createObjectURL(blob) });
        return blob;
      });
    },
    [run],
  );

  const retry = useCallback(() => {
    if (photo) void run(async () => photo.blob);
  }, [photo, run]);

  const reset = useCallback(() => {
    request.current?.abort();
    setPhoto(null);
    setChoice(NO_CHOICE);
    setStatus({ state: "idle" });
  }, []);

  const value = useMemo<ScanContextValue>(() => {
    const result = status.state === "done" ? status.result : null;
    return {
      photoUrl: photo?.url ?? null,
      status,
      choice,
      setChoice,
      clues: result && "clues" in result ? result.clues : [],
      scan,
      retry,
      reset,
      demo,
      setDemo,
    };
  }, [photo, status, choice, scan, retry, reset, demo]);

  return <ScanContext value={value}>{children}</ScanContext>;
}
