/** @type {import('@docusaurus/types').Config} */
module.exports = {
  title: 'Redis study guide',
  favicon: 'favicon.svg',
  url: process.env.SITE_URL || 'http://localhost:3000',
  baseUrl: process.env.BASE_URL || '/',
  onBrokenLinks: 'throw',
  // GitHub Pages: pages are built as /r1-0.html and served at /r1-0, with no redirect.
  trailingSlash: false,
  presets: [
    ['classic', {
      docs: {routeBasePath: '/', sidebarPath: require.resolve('./sidebars.js')},
      blog: false,
      pages: false,
      theme: {customCss: require.resolve('./src/css/custom.css')},
    }],
  ],
  themes: [
    ['@easyops-cn/docusaurus-search-local', {
      docsRouteBasePath: '/',
      indexBlog: false,
      searchBarShortcutKeymap: 'mod+k', // '/' is handled in src/theme/Root.js
      hashed: true,
    }],
  ],
  themeConfig: {
    // Follow the light or dark setting of the system until the reader uses the theme toggle.
    colorMode: {respectPrefersColorScheme: true},
    navbar: {
      title: 'Redis study guide',
      items: [{type: 'doc', docId: 'progress', label: 'Progress', position: 'left'}],
    },
  },
};
