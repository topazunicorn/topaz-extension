const API = {
  baseUrl: "https://topaz-backend-611481283314.us-west1.run.app",
  async fetchDistractingChunks(gridStructure, currentUrl) {
    const url = `${this.baseUrl}/fetch_distracting_chunks`;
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
  async fetchSearchResults(searchQuery, currentUrl) {
    const url = `${this.baseUrl}/fetch_search_results`;
    const requestBody = {
      searchQuery: searchQuery,
      currentUrl: currentUrl,
    };
  },
};

export default API;
