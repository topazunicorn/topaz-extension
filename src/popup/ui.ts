import { PopupState } from "./state";

export class UI {
  private toggleButton: HTMLButtonElement;
  private whitelistTextarea: HTMLTextAreaElement;
  private blacklistTextarea: HTMLTextAreaElement;
  private submitButton: HTMLButtonElement;

  public onToggleExtension?: () => void;
  public onSubmitChanges?: (whitelist: string[], blacklist: string[]) => void;

  constructor() {
    this.toggleButton = document.getElementById('toggleButton') as HTMLButtonElement;
    this.whitelistTextarea = document.getElementById('whitelist') as HTMLTextAreaElement;
    this.blacklistTextarea = document.getElementById('blacklist') as HTMLTextAreaElement;
    this.submitButton = document.getElementById('submitButton') as HTMLButtonElement;

    this.setupEventListeners();
  }

  private setupEventListeners(): void {
    this.toggleButton.addEventListener('click', () => {
      if (this.onToggleExtension) {
        this.onToggleExtension();
      }
    });

    this.submitButton.addEventListener('click', () => {
      if (this.onSubmitChanges) {
        const whitelist = this.getTextareaLines(this.whitelistTextarea);
        const blacklist = this.getTextareaLines(this.blacklistTextarea);
        this.onSubmitChanges(whitelist, blacklist);
      }
    });
  }

  private getTextareaLines(textarea: HTMLTextAreaElement): string[] {
    return textarea.value
      .split('\n')
      .map(line => line.trim())
      .filter(line => line.length > 0);
  }

  public render(state: PopupState): void {
    if (state.isLoading) {
      this.submitButton.disabled = true;
      this.submitButton.textContent = 'Loading...';
      return;
    }

    this.submitButton.disabled = false;
    this.submitButton.textContent = 'Save Changes';

    if (state.siteSettings) {
      // Combine default and custom lists for display
      const allWhitelist = [
        ...state.siteSettings.defaultWhitelist,
        ...state.siteSettings.customWhitelist
      ];
      const allBlacklist = [
        ...state.siteSettings.defaultBlacklist,
        ...state.siteSettings.customBlacklist
      ];

      this.whitelistTextarea.value = allWhitelist.join('\n');
      this.blacklistTextarea.value = allBlacklist.join('\n');
    }
  }

  public setExtensionEnabled(enabled: boolean): void {
    this.toggleButton.textContent = enabled ? 'ON' : 'OFF';
    this.toggleButton.className = enabled ? 'toggle-btn' : 'toggle-btn off';
  }
}
