import { Service } from "./service";
import { Component, Inject, Input } from "@angular/core";
import type { Config } from "./config";
import { TOKEN } from "@core/token";

@Component({ selector: "app-root" })
export class AppComponent {
    @Input() name = "";

    constructor(
        @Inject(TOKEN) private readonly config: Config,
        private readonly service: Service,
    ) {}
}

export @Component({ selector: "app-other" }) class OtherComponent {}
