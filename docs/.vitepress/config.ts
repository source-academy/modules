// Vitepress config
import pathlib from 'path';
import { transformerTwoslash } from '@shikijs/vitepress-twoslash';
import { createFileSystemTypesCache } from '@shikijs/vitepress-twoslash/cache-fs';
import { directoryTreePlugin, dirtreeTransformer, grammar as dirtreetm } from '@sourceacademy/markdown-plugin-directory-tree';
import { defineConfig, type UserConfig } from 'vitepress';
import { groupIconMdPlugin, groupIconVitePlugin } from 'vitepress-plugin-group-icons';
import { withMermaid } from 'vitepress-plugin-mermaid';
import { withSidebar } from 'vitepress-sidebar';
import type { VitePressSidebarOptions } from 'vitepress-sidebar/types';
import _package from '../../package.json' with { type: 'json' };

// https://vitepress.dev/reference/site-config
const vitepressOptions: UserConfig = {
  base: '/modules/devdocs/',
  description: 'Developer documentation for the Source Academy modules repository',
  head: [['link', { rel: 'icon', href: '/modules/devdocs/favicon.ico' }]],
  ignoreDeadLinks: 'localhostLinks',
  lastUpdated: true,
  markdown: {
    config(md) {
      // VitePress bundles its own copy of the markdown-it types, which lags behind the
      // @types/markdown-it that these plugins are declared against.
      type Plugin = Parameters<typeof md.use>[0];
      md.use(groupIconMdPlugin as unknown as Plugin);
      md.use(directoryTreePlugin as unknown as Plugin);
    },
    codeTransformers: [
      transformerTwoslash({
        typesCache: createFileSystemTypesCache()
      }),
      dirtreeTransformer()
    ],
    languages: [dirtreetm]
  },
  outDir: pathlib.join(import.meta.dirname, '..', '..', 'build', 'devdocs'),
  srcDir: 'src',
  title: 'Modules Developer Documentation',
  themeConfig: {
    // https://vitepress.dev/reference/default-theme-config
    logo: '/favicon.ico',
    nav: [
      { text: 'Home', link: '/' },
      {
        text: 'Module Development',
        items: [
          {
            text: 'Overview',
            link: '/modules/1-getting-started/1-overview'
          },
          {
            text: 'Getting Started',
            link: '/modules/1-getting-started/2-start'
          },
          {
            text: 'Bundles',
            link: '/modules/2-bundle/1-overview/1-overview'
          },
          {
            text: 'Tabs',
            link: '/modules/3-tabs/1-overview'
          },
          {
            text: 'Dev and Testing',
            link: '/modules/4-testing'
          },
          {
            text: 'Advanced',
            link: '/modules/5-advanced/'
          }
        ]
      },
      {
        text: 'Libraries',
        items: [
          {
            text: 'Common Library',
            link: '/lib/modules-lib'
          },
          {
            text: 'Developer Docs',
            link: '/lib/dev'
          },
          {
            text: 'Lint Plugin',
            link: '/lib/lintplugin/1-overview'
          }
        ]
      },
      {
        text: 'Dev Tools',
        items: [
          {
            text: 'Build Tools',
            link: '/buildtools/'
          },
          {
            text: 'Repo Tools',
            link: '/repotools/'
          },
        ]
      }
    ],
    siteTitle: 'SA Modules',
    socialLinks: [
      {
        icon: 'github',
        link: _package.repository,
        title: 'Github Repository'
      },
      {
        icon: 'gitbook',
        link: 'https://source-academy.github.io/modules/documentation/',
        title: 'Modules Documentation'
      }
    ],
    search: {
      provider: 'local'
    }
  },
  vite: {
    plugins: [
      // @ts-expect-error groupIconVitePlugin is probably built for an incorrect version of Vite
      groupIconVitePlugin(),
    ]
  }
};

const commonSideBarOptions: VitePressSidebarOptions = {
  documentRootPath: '/src',
  // sortMenusByName: true,

  // folderLinkNotIncludesFileName: true,
  useFolderLinkFromSameNameSubFile: true,
  useFolderTitleFromIndexFile: true,
  useTitleFromFrontmatter: true,
  useTitleFromFileHeading: true,
};

const sidebarConfigs: Record<string, VitePressSidebarOptions> = {
  buildtools: {},
  modules: {
    collapseDepth: 1
  },
  lib: {},
  'lib/modules-lib': {},
  repotools: {}
};

const sideBarOptions = Object.entries(sidebarConfigs).map(([startPath, options]): VitePressSidebarOptions => ({
  scanStartPath: startPath,
  resolvePath: `/${startPath}/`,
  ...commonSideBarOptions,
  ...options
}));

export default defineConfig(
  withMermaid({
    ...withSidebar(vitepressOptions, sideBarOptions),
    mermaid: {
      fontFamily: 'Inter', // Use the default font that Vitepress uses
      flowchart: {
        curve: 'linear',
      }
    }
  })
);
