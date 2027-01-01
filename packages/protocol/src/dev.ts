// Sign-in for local work and tests, apart from LarisApi so that the web client does not have it.
import * as Schema from "effect/Schema";
import * as HttpApi from "effect/http-api/HttpApi";
import * as HttpApiEndpoint from "effect/http-api/HttpApiEndpoint";
import * as HttpApiGroup from "effect/http-api/HttpApiGroup";
import * as HttpApiSchema from "effect/http-api/HttpApiSchema";
import { OtherParentError, ServiceUnavailableError } from "./errors";

export const DevSignIn = HttpApiEndpoint.post("signIn", "/auth/dev", {
  payload: Schema.Struct({
    name: Schema.String.check(Schema.isNonEmpty(), Schema.isMaxLength(40)),
  }),
  success: HttpApiSchema.NoContent,
  error: [OtherParentError, ServiceUnavailableError],
});

export const DevApi = HttpApi.make("DevApi").add(HttpApiGroup.make("dev").add(DevSignIn));
