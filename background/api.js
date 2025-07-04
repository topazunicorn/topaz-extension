const API = {
  baseUrl: "http://localhost:8000",
  async fetchDistractingChunks(gridStructure, currentUrl) {
    const url = `${this.baseUrl}/fetch_chunks`;
    try {
      const requestBody = {
        gridStructure: gridStructure,
        currentUrl: currentUrl,
      };
      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();

      return { success: true, data };
    } catch (error) {
      return { success: false, error: error.message };
    }
  },

  async fetchBetterSearchResults(gridStructure, currentUrl) {
    const url = `${this.baseUrl}/fetch_search_results`;

    // SEARCH PIPELINE: Log search request
    console.log("🔍 SEARCH API REQUEST:", {
      searchQuery: gridStructure.searchQuery,
      url: currentUrl,
      totalGrids: gridStructure.totalGrids,
    });

    try {
      const requestBody = {
        gridStructure: gridStructure,
        currentUrl: currentUrl,
      };

      const response = await fetch(url, {
        method: "POST",
        headers: {
          "Content-Type": "application/json",
        },
        body: JSON.stringify(requestBody),
      });

      if (!response.ok) {
        throw new Error(`HTTP ${response.status}: ${response.statusText}`);
      }
      const data = await response.json();

      // SEARCH PIPELINE: Log search response
      console.log("📊 SEARCH API RESPONSE:", {
        success: true,
        instructionsCount: data?.length || 0,
      });

      return { success: true, data };
    } catch (error) {
      console.log("❌ SEARCH API ERROR:", error.message);
      return { success: false, error: error.message };
    }
  },
};

export default API;
