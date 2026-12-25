/**
 * An enamel plate with a green rim. It's the camera button on the home screen,
 * the progress indicator during a scan, and the photo frame afterwards.
 */
export function Plate({
  photoUrl,
  alt = "",
  scanning = false,
  className = "",
  children,
}: {
  photoUrl?: string | null;
  alt?: string;
  scanning?: boolean;
  className?: string;
  children?: React.ReactNode;
}) {
  return (
    <div
      className={`relative aspect-square overflow-hidden rounded-full bg-leaf p-[4.5%] ${className}`}
    >
      {scanning && (
        <div aria-hidden="true" className="rim-sweep absolute inset-0 animate-rim rounded-full" />
      )}
      <div className="relative size-full rounded-full bg-white p-[5%]">
        <div className="relative flex size-full items-center justify-center overflow-hidden rounded-full ring-2 ring-leaf/25">
          {photoUrl ? (
            // eslint-disable-next-line @next/next/no-img-element -- local blob URL
            <img src={photoUrl} alt={alt} className="size-full object-cover" />
          ) : (
            children
          )}
        </div>
      </div>
    </div>
  );
}
