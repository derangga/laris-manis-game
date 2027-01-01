import * as Schema from "effect/Schema";
import { ProfileId } from "./ids";

export class RateLimitedError extends Schema.TaggedError<RateLimitedError>()(
  "RateLimitedError",
  {},
  { httpApiStatus: 429 },
) {}

export class ServiceUnavailableError extends Schema.TaggedError<ServiceUnavailableError>()(
  "ServiceUnavailableError",
  {},
  { httpApiStatus: 503 },
) {}

export class SignedOutError extends Schema.TaggedError<SignedOutError>()(
  "SignedOutError",
  {},
  { httpApiStatus: 401 },
) {}

export class NoConsentError extends Schema.TaggedError<NoConsentError>()(
  "NoConsentError",
  {},
  { httpApiStatus: 403 },
) {}

// This browser is signed in as another parent, who has to sign out first.
export class OtherParentError extends Schema.TaggedError<OtherParentError>()(
  "OtherParentError",
  {},
  { httpApiStatus: 409 },
) {}

// The parent accepted a consent text that is no longer the current one.
export class ConsentVersionError extends Schema.TaggedError<ConsentVersionError>()(
  "ConsentVersionError",
  { currentVersion: Schema.Int },
  { httpApiStatus: 409 },
) {}

export class NotYourProfileError extends Schema.TaggedError<NotYourProfileError>()(
  "NotYourProfileError",
  { profileId: ProfileId },
  { httpApiStatus: 403 },
) {}

export class SignInTooOldError extends Schema.TaggedError<SignInTooOldError>()(
  "SignInTooOldError",
  {},
  { httpApiStatus: 403 },
) {}
