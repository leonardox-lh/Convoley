import { useEffect, useState } from "react";

export interface PreviewImage {
  /** The route the image came from, to tell a stale preview from the current one. */
  url: string;
  file: File;
  /** A blob: URL of the same bytes, for the preview and the zoom. */
  objectUrl: string;
}

/**
 * Builds the image once and keeps it: the preview shows it and "Compartir" shares that same file.
 * Having it ready before the tap also keeps the share linked to the tap, which browsers require.
 */
export function usePreviewImage(url: string, fileName: string) {
  const [image, setImage] = useState<PreviewImage | null>(null);
  const [failedUrl, setFailedUrl] = useState<string | null>(null);

  useEffect(() => {
    let cancelled = false;
    let objectUrl: string | undefined;
    fetchImage(url, fileName)
      .then((file) => {
        if (cancelled) return;
        objectUrl = URL.createObjectURL(file);
        setImage({ url, file, objectUrl });
      })
      .catch(() => {
        if (!cancelled) setFailedUrl(url);
      });
    return () => {
      cancelled = true;
      if (objectUrl) URL.revokeObjectURL(objectUrl);
    };
  }, [url, fileName]);

  return { image: image?.url === url ? image : null, failed: failedUrl === url };
}

export type ShareOutcome = "shared" | "cancelled" | "failed";

/** Opens the phone's share sheet, or downloads the file where files can't be shared (desktop). */
export async function shareImage(file: File, text?: string): Promise<ShareOutcome> {
  try {
    await deliver(file, text);
    return "shared";
  } catch (error) {
    // Closing the share sheet is not a failure.
    if (error instanceof DOMException && error.name === "AbortError") return "cancelled";
    return "failed";
  }
}

async function fetchImage(url: string, fileName: string): Promise<File> {
  const response = await fetch(url);
  if (!response.ok) throw new Error(`Image request failed: ${response.status}`);
  return new File([await response.blob()], fileName, { type: "image/png" });
}

async function deliver(file: File, text?: string): Promise<void> {
  if (navigator.canShare?.({ files: [file] })) {
    await navigator.share({ files: [file], text });
    return;
  }
  const link = document.createElement("a");
  link.href = URL.createObjectURL(file);
  link.download = file.name;
  link.click();
  // Revoked on the next tick: revoking right away can cancel the download.
  setTimeout(() => URL.revokeObjectURL(link.href));
}

/** True on phones whose share sheet takes images (desktop browsers usually don't). */
export function canShareImages(): boolean {
  const probe = new File([], "probe.png", { type: "image/png" });
  return navigator.canShare?.({ files: [probe] }) ?? false;
}
