import { Config } from "../shared/config.js"; // IMPORT THIS
export class API {
    constructor() { }
    async fetchDistractingChunks(gridStructure, url, whitelist, blacklist) {
        try {
            const requestBody = {
                gridStructure,
                url,
                whitelist,
                blacklist,
            };
            const response = await fetch(`${Config.API_BASE_URL}/fetch_distracting_chunks`, {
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
        }
        catch (error) {
            return { success: false, error: error?.message || 'Unknown API error' };
        }
    }
}
