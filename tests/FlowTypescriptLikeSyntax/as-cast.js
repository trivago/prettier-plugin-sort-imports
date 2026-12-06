// @flow
import sameLevelRelativePath from "./sameLevelRelativePath";
import thirdParty from "third-party";
import type { Thenable } from "@core/types";

export type Unwrapped<T> = T extends null | void ? T : empty;

const thenable = thirdParty as any as Thenable<string>;

export { sameLevelRelativePath, thenable };
