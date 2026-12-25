"use client";

import Link from "next/link";
import { useEffect, useRef, useState } from "react";
import { Button } from "./button";
import { CameraIcon, ImageIcon, LinkIcon } from "./icons";
import { Plate } from "./plate";
import { useScan } from "./scan-provider";

export function HomeScreen({ demoPanel }: { demoPanel: React.ReactNode }) {
  const { photoUrl, status, scan, retry, reset } = useScan();
  const cameraInput = useRef<HTMLInputElement>(null);
  const uploadInput = useRef<HTMLInputElement>(null);
  const [linkOpen, setLinkOpen] = useState(false);

  const onFile = (event: React.ChangeEvent<HTMLInputElement>) => {
    const file = event.target.files?.[0];
    event.target.value = ""; // so choosing the same file again still fires
    if (file) {
      setLinkOpen(false);
      scan(file);
    }
  };

  const problem = getProblem(status);
  const scanning = status.state === "scanning";
  const showPhoto = scanning || problem !== null;

  return (
    <main className="flex-1 bg-plantain">
      <div className="mx-auto flex w-full max-w-md flex-col px-5 pt-6 pb-8">
        <p className="font-display text-lg font-extrabold">Aduanipa</p>

        <input
          ref={cameraInput}
          type="file"
          accept="image/*"
          capture="environment"
          onChange={onFile}
          className="hidden"
          data-testid="camera-input"
          aria-label="Take a photo"
        />
        <input
          ref={uploadInput}
          type="file"
          accept="image/*"
          onChange={onFile}
          className="hidden"
          data-testid="upload-input"
          aria-label="Upload a photo"
        />

        {showPhoto ? (
          <div className="mt-6">
            <Plate
              photoUrl={photoUrl}
              alt="Your photo"
              scanning={scanning}
              className="mx-auto w-full max-w-88"
            />
            {scanning && (
              <div className="mt-6 text-center">
                <p role="status" className="font-display text-xl font-bold">
                  Looking at your photo
                </p>
                <Button variant="quiet" className="mt-2 text-shito hover:text-shito" onClick={reset}>
                  Cancel
                </Button>
              </div>
            )}
            {problem && (
              <Problem
                {...problem}
                canRetry={problem.canRetry && photoUrl !== null}
                onRetry={retry}
                onCamera={() => cameraInput.current?.click()}
                onUpload={() => uploadInput.current?.click()}
              />
            )}
          </div>
        ) : (
          <>
            <h1 className="mt-6 font-display text-3xl leading-tight font-extrabold text-balance">
              What’s on this plate?
            </h1>
            <button
              type="button"
              onClick={() => cameraInput.current?.click()}
              className="mx-auto mt-6 block w-full max-w-84 rounded-full transition-transform active:scale-[0.98]"
            >
              <Plate>
                <span className="flex flex-col items-center gap-3 p-4">
                  <CameraIcon className="size-16" />
                  <span className="font-display text-xl font-bold">Take a photo</span>
                </span>
              </Plate>
            </button>
            <div className="mt-7 grid gap-3">
              <Button variant="secondary" onClick={() => uploadInput.current?.click()}>
                <ImageIcon />
                Upload an image
              </Button>
              <Button
                variant="secondary"
                aria-expanded={linkOpen}
                aria-controls="link-help"
                onClick={() => setLinkOpen((open) => !open)}
              >
                <LinkIcon />
                Paste a TikTok or Instagram link
              </Button>
              {linkOpen && (
                <p id="link-help" className="rounded-2xl bg-white p-5">
                  Links don’t work yet. For now, take a screenshot of the post and upload it
                  as an image.
                </p>
              )}
            </div>
          </>
        )}

        <div className="mt-8" hidden={scanning}>{demoPanel}</div>
        <nav aria-label="Legal" className="mt-4 flex justify-center gap-6">
          {[["/privacy", "Privacy"], ["/terms", "Terms"]].map(([href, label]) => (
            <Link key={href} href={href} className="inline-flex min-h-12 items-center underline underline-offset-4">
              {label}
            </Link>
          ))}
        </nav>
      </div>
    </main>
  );
}

type ProblemInfo = { title: string; body: string; canRetry: boolean };

function getProblem(status: ReturnType<typeof useScan>["status"]): ProblemInfo | null {
  if (status.state === "error") {
    return { title: "That scan didn’t work", body: status.message, canRetry: true };
  }
  if (status.state !== "done") return null;
  if (status.result.status === "not_food") {
    return {
      title: "No food in this photo",
      body: "Point the camera at the dish and fill most of the frame with it.",
      canRetry: false,
    };
  }
  if (status.result.status === "blurry") {
    return {
      title: "This photo is too blurry",
      body: "Hold still, tap the dish to focus, and find some more light.",
      canRetry: false,
    };
  }
  return null;
}

function Problem({
  title,
  body,
  canRetry,
  onRetry,
  onCamera,
  onUpload,
}: ProblemInfo & { onRetry: () => void; onCamera: () => void; onUpload: () => void }) {
  const heading = useRef<HTMLHeadingElement>(null);
  useEffect(() => heading.current?.focus(), []);
  return (
    <div className="mt-6">
      <h1 ref={heading} tabIndex={-1} className="font-display text-2xl leading-tight font-bold">
        {title}
      </h1>
      <p className="mt-2">{body}</p>
      <div className="mt-5 grid gap-3">
        {canRetry && <Button onClick={onRetry}>Try again</Button>}
        <Button variant={canRetry ? "secondary" : "primary"} onClick={onCamera}>
          <CameraIcon />
          Take another photo
        </Button>
        <Button variant="secondary" onClick={onUpload}>
          <ImageIcon />
          Upload an image
        </Button>
      </div>
    </div>
  );
}
