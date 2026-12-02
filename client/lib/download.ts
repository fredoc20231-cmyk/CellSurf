/** Download generated content locally; never sends content to a server. */
export function downloadText(
  content: string,
  filename: string,
  mimeType: string,
) {
  const anchor = document.createElement("a");
  const url = URL.createObjectURL(new Blob([content], { type: mimeType }));

  try {
    anchor.href = url;
    anchor.download = filename;
    anchor.style.display = "none";
    document.body.appendChild(anchor);
    anchor.click();
  } finally {
    anchor.remove();
    // Let the browser consume the download URL before releasing it. A timeout
    // also releases it if click() throws or the user cancels the download.
    window.setTimeout(() => URL.revokeObjectURL(url), 1000);
  }
}
