import { tracked } from "./tracked";
import { reactive } from "third-party";
import { logged } from "@core/logged";

export class Counter {
    @tracked accessor count = 0;
    static accessor instances = 0;
    @logged @reactive accessor label: string = "";

    // a field that is only named accessor
    accessor = "plain field";
}
