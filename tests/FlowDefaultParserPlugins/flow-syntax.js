// @flow
import sameLevelRelativePath from "./sameLevelRelativePath";
import thirdParty from "third-party";
import { type Something } from "./__generated__/";
import abc from "@core/abc";

type Props = {| +name: string, value?: ?Something |};

export const Greeting = ({ name }: Props) => <p>{name}</p>;
