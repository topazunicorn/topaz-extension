import { BackgroundAPI } from "./background-api.js";
import { UI } from "./ui.js";
import { State } from "./state.js";

class PopupController {
  private api: BackgroundAPI;
  private ui: UI;
  private state: State;

  constructor() {
    this.api = new BackgroundAPI();
    this.ui = new UI();
    this.state = new State();
    this.initialize();
  }
  private async initialize(): Promise<void> {}
}

new PopupController();
