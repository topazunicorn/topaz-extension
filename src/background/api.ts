import { GridStructure } from "../shared/types/content";
import { ApiResponse, ApiRequest, ApiErrorDetail, VisitorId } from "../shared/types/api";
import { Config } from "../shared/config"; // IMPORT THIS



export class API {
  private readonly VISITOR_ID_KEY = 'topaz_visitor_id' as const;

  constructor() {}

  /**
   * Generate a unique visitor ID
   */
  private generateVisitorId(): VisitorId {
    return ('visitor_' + Math.random().toString(36).substr(2, 9) + '_' + Date.now().toString(36)) as VisitorId;
  }

  /**
   * Get or create visitor ID from storage
   */
  private async getVisitorId(): Promise<VisitorId> {
    try {
      const result = await chrome.storage.local.get([this.VISITOR_ID_KEY]);
      
      if (result[this.VISITOR_ID_KEY]) {
        return result[this.VISITOR_ID_KEY] as VisitorId;
      }

      // Generate new visitor ID if none exists
      const newVisitorId = this.generateVisitorId();
      await chrome.storage.local.set({ [this.VISITOR_ID_KEY]: newVisitorId });
      return newVisitorId;
    } catch (error) {
      // Return a temporary ID if storage fails
      return this.generateVisitorId();
    }
  }
  public async fetchDistractingChunks(
    gridStructure: GridStructure,
    currentUrl: string,
    whitelist: string[],
    blacklist: string[],
  ): Promise<ApiResponse> {
    try {
      const visitorId = await this.getVisitorId();
      
      const requestBody: ApiRequest = {
        gridStructure,
        currentUrl,
        whitelist,
        blacklist,
        visitorId,
      };

      const response = await fetch(`${Config.API_BASE_URL}/fetch_distracting_chunks`, { // USE CONFIG HERE
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        // Try to get the actual error message from the response body
        let errorMessage = `HTTP ${response.status}: ${response.statusText}`;
        try {
          const errorData: ApiErrorDetail = await response.json();
          if (errorData?.detail) {
            errorMessage = errorData.detail;
          }
        } catch (parseError) {
          // Keep the default error message if JSON parsing fails
        }
        
        throw new Error(errorMessage);
      }
      
      const data = await response.json();
      return { success: true, data };
    } catch (error: unknown) {
        const errorMessage = error instanceof Error ? error.message : 'Unknown API error';
        return { success: false, error: errorMessage };
    }
  }
}
