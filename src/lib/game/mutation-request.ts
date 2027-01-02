import { rejectCrossOriginMutation } from '../security/same-origin';

/**
 * Game mutations accept JSON only. Browsers cannot send cross-origin JSON
 * requests without a CORS preflight, and an explicit origin check also
 * protects deployments with permissive proxy CORS settings.
 */
export function rejectInvalidGameMutation(request: Request): Response | null {
  const rejected = rejectCrossOriginMutation(request);
  if (rejected) return rejected;
  if (request.headers.get('content-type')?.split(';', 1)[0].trim().toLowerCase() !== 'application/json') {
    return Response.json({ success: false, error: { code: 'VALIDATION_ERROR', message: 'JSON is required.' } }, { status: 415 });
  }
  return null;
}
