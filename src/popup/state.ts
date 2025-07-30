import { SiteSettings } from "../shared/types/core";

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

  public updateHostname(hostname: string): void {
    this.state.hostname = hostname;
  }

  public updateSiteSettings(siteSettings: SiteSettings): void {
    this.state.siteSettings = siteSettings;
  }

  public setLoading(isLoading: boolean): void {
    this.state.isLoading = isLoading;
  }

  public getState(): PopupState {
    return this.state;
  }
}
