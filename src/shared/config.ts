// src/shared/config.ts



// --- Configuration ---
// Set this boolean to `false` for development builds to use development settings.
const isProduction = process.env.NODE_ENV === 'production';

interface AppConfig {
  API_BASE_URL: string;
}

const prodConfig: AppConfig = {
  API_BASE_URL: 'https://my.topazblock.com',
};

const devConfig: AppConfig = {
  API_BASE_URL: 'http://localhost:8000',
};

export const Config: AppConfig = isProduction ? prodConfig : devConfig;