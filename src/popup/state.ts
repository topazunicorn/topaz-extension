import { SiteSettings } from "../shared/types/core.js";

// The popup state is simple, it doesn't need to know about the Profile structure.
export interface PopupState {
  hostname: string | null;
  siteSettings: SiteSettings | null;
  isLoading: boolean;
}

export class State {
  public state: PopupState;

  constructor() {
    this.state = {
      hostname: null,
      siteSettings: null,
      isLoading: true,
    };
  }
}
