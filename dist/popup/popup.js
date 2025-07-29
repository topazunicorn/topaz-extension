import { BackgroundAPI } from "./background-api.js";
import { UI } from "./ui.js";
import { State } from "./state.js";
class PopupController {
    constructor() {
        this.api = new BackgroundAPI();
        this.ui = new UI();
        this.state = new State();
        this.initialize();
    }
    async initialize() { }
}
new PopupController();
