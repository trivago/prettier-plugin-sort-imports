import sameLevelRelativePath from "./sameLevelRelativePath";
import thirdParty from "third-party";
import abc from "@core/abc";

const result = thirdParty<string, number>(sameLevelRelativePath, abc);
const maybe: ?string = null;
