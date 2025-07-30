// webpack.config.js

const path = require('path');
const CopyPlugin = require('copy-webpack-plugin');

module.exports = (env, argv) => {
  const isProduction = argv.mode === 'production';

  return {
    mode: isProduction ? 'production' : 'development',
    devtool: isProduction ? false : 'inline-source-map',

    entry: {
      'background': './src/background/background.ts',
      'popup/popup': './src/popup/popup.ts',
      'content/index': './src/content/index.ts',
    },

    output: {
      path: path.resolve(__dirname, 'dist'),
      filename: '[name].js',
      clean: true,
    },

    module: {
      rules: [
        {
          test: /\.ts$/,
          use: 'ts-loader',
          exclude: /node_modules/,
        },
      ],
    },

    resolve: {
      extensions: ['.ts', '.js'],
    },

    plugins: [
      new CopyPlugin({
        patterns: [
          {
            // The 'from' path is now relative to the 'context'
            from: '**/*.{html,css,json,png,svg}',
            // This 'to' function correctly structures the output in 'dist'
            to({ context, absoluteFilename }) {
              return path.relative(context, absoluteFilename);
            },
            // The context is the root of our source files
            context: 'src',
          },
          // This pattern for the manifest is correct as it has no context
          { from: 'manifest.json', to: 'manifest.json' },
        ],
      }),
    ],
  };
};