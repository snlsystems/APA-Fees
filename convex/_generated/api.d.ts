/* eslint-disable */
/**
 * Generated `api` utility.
 *
 * THIS CODE IS AUTOMATICALLY GENERATED.
 *
 * To regenerate, run `npx convex dev`.
 * @module
 */

import type {
  ApiFromModules,
  FilterApi,
  FunctionReference,
} from "convex/server";
import type * as apaPayments from "../apaPayments.js";
import type * as auth from "../auth.js";
import type * as fees from "../fees.js";
import type * as http from "../http.js";
import type * as players from "../players.js";
import type * as router from "../router.js";
import type * as seasons from "../seasons.js";
import type * as teams from "../teams.js";

/**
 * A utility for referencing Convex functions in your app's API.
 *
 * Usage:
 * ```js
 * const myFunctionReference = api.myModule.myFunction;
 * ```
 */
declare const fullApi: ApiFromModules<{
  apaPayments: typeof apaPayments;
  auth: typeof auth;
  fees: typeof fees;
  http: typeof http;
  players: typeof players;
  router: typeof router;
  seasons: typeof seasons;
  teams: typeof teams;
}>;
export declare const api: FilterApi<
  typeof fullApi,
  FunctionReference<any, "public">
>;
export declare const internal: FilterApi<
  typeof fullApi,
  FunctionReference<any, "internal">
>;
