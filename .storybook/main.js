/** @type { import('@storybook/react-vite').StorybookConfig } */
const config = {
  stories: ['../src/**/*.mdx', '../src/**/*.stories.@(js|jsx|mjs|ts|tsx)'],
  addons: [
    '@chromatic-com/storybook',
    '@storybook/addon-vitest',
    '@storybook/addon-a11y',
    '@storybook/addon-docs',
    '@storybook/addon-onboarding',
  ],
  framework: '@storybook/react-vite',
  // O plugin PWA (geração de service worker/workbox) não faz sentido no build
  // do Storybook e quebra sob o Vite/rolldown. Removemos do contexto do SB.
  viteFinal: async (config) => {
    config.plugins = (config.plugins || []).filter((p) => {
      const name = p && p.name
      return !(typeof name === 'string' && name.includes('vite-plugin-pwa'))
    })
    return config
  },
}
export default config
