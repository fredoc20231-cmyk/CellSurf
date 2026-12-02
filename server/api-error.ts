import type { ErrorRequestHandler } from "express";

/** Never echo parser bodies, upstream messages, secrets or stack traces. */
export const handleApiError: ErrorRequestHandler = (error, req, res, next) => {
  if (res.headersSent) {
    next(error);
    return;
  }

  const type = error?.type;
  if (type === "entity.too.large" || type === "parameters.too.many") {
    res
      .status(413)
      .json({
        error: "Request body exceeds the allowed limit",
        code: "PAYLOAD_TOO_LARGE",
      });
    return;
  }
  if (type === "encoding.unsupported" || type === "charset.unsupported") {
    res
      .status(415)
      .json({
        error: "Unsupported request encoding",
        code: "UNSUPPORTED_ENCODING",
      });
    return;
  }
  if (
    type === "entity.parse.failed" ||
    type === "request.size.invalid" ||
    error instanceof URIError
  ) {
    res.status(400).json({ error: "Malformed request", code: "BAD_REQUEST" });
    return;
  }
  if (type === "request.aborted") {
    res
      .status(400)
      .json({ error: "Incomplete request body", code: "BAD_REQUEST" });
    return;
  }

  // Status and method provide diagnostics without logging submitted content.
  console.error("[API] Internal request failure", { method: req.method });
  res
    .status(500)
    .json({ error: "Internal server error", code: "INTERNAL_ERROR" });
};
