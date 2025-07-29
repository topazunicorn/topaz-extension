import { GridStructure } from "../shared/types/content.js";
import { ApiResponse } from "../shared/types/api.js";
import { Config } from "../shared/config.js"; // IMPORT THIS

export class API {
  constructor() {}
  public async fetchDistractingChunks(
    gridStructure: GridStructure,
    url: string,
    whitelist: string[],
    blacklist: string[],
  ): Promise<ApiResponse> {
    try {
      const requestBody = {
        gridStructure,
        url,
        whitelist,
        blacklist,
      };

      const response = await fetch(`${Config.API_BASE_URL}/fetch_distracting_chunks`, { // USE CONFIG HERE
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`API error: ${response.status}`);
      }
      
      const data = await response.json();
      return { success: true, data };
    } catch (error: any) {
        return { success: false, error: error?.message || 'Unknown API error' };
    }
  }
}
