// src/shared/config.ts



// --- Configuration ---
// Set this boolean to `false` for development builds to use development settings.
const IS_PRODUCTION = true;

interface AppConfig {
  API_BASE_URL: string;
}

const prodConfig: AppConfig = {
  API_BASE_URL: 'https://my.topazblock.com',
};

const devConfig: AppConfig = {
  API_BASE_URL: 'http://localhost:8000', // Example for a local backend server
};

export const Config: AppConfig = IS_PRODUCTION ? prodConfig : devConfig;