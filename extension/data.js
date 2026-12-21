const wallpapers = {
  dusk: '雪山暮色',
  stars: '银河',
  lake: '山间木屋',
  mist: '远山',
  valley: '松林湖畔',
  teal: '青峰'
};

const builtins = [
  { id: 'google', name: 'Google', logo: 'google-icon', url: 'https://www.google.com/search?q=%s' },
  { id: 'bing', name: '必应', logo: 'bing', url: 'https://www.bing.com/search?q=%s' },
  { id: 'baidu', name: '百度', logo: 'baidu', url: 'https://www.baidu.com/s?wd=%s' },
  { id: 'duck', name: 'DuckDuckGo', logo: 'duckduckgo', url: 'https://duckduckgo.com/?q=%s' }
];

const brands = {
  'github.com': 'github-icon',
  'youtube.com': 'youtube-icon',
  'chatgpt.com': 'openai-icon',
  'openai.com': 'openai-icon',
  'mail.google.com': 'google-gmail-2020',
  'bilibili.com': 'bilibili',
  'zhihu.com': 'zhihu',
  'notion.so': 'notion',
  'notion.com': 'notion',
  'figma.com': 'figma',
  'drive.google.com': 'google-drive',
  'slack.com': 'slack-icon',
  'developer.mozilla.org': 'mdnwebdocs',
  'wikipedia.org': 'wikipedia',
  'coursera.org': 'coursera',
  'stackoverflow.com': 'stackoverflow-icon',
  'spotify.com': 'spotify-icon',
  'netflix.com': 'netflix-icon',
  'reddit.com': 'reddit-icon',
  'google.com': 'google-icon',
  'bing.com': 'bing',
  'baidu.com': 'baidu',
  'duckduckgo.com': 'duckduckgo'
};

function defaultState() {
  const sites = {
    daily: [
      ['GitHub', 'github.com'], ['YouTube', 'www.youtube.com'], ['ChatGPT', 'chatgpt.com'],
      ['哔哩哔哩', 'www.bilibili.com'], ['知乎', 'www.zhihu.com'], ['Gmail', 'mail.google.com'],
      ['Notion', 'www.notion.so']
    ],
    work: [
      ['Gmail', 'mail.google.com'], ['Notion', 'www.notion.so'], ['Figma', 'www.figma.com'],
      ['Google 云端硬盘', 'drive.google.com'], ['Slack', 'slack.com']
    ],
    study: [
      ['维基百科', 'zh.wikipedia.org'], ['MDN', 'developer.mozilla.org/zh-CN/'],
      ['Coursera', 'www.coursera.org'], ['Stack Overflow', 'stackoverflow.com']
    ],
    fun: [
      ['哔哩哔哩', 'www.bilibili.com'], ['YouTube', 'www.youtube.com'], ['Spotify', 'open.spotify.com'],
      ['Netflix', 'www.netflix.com'], ['Reddit', 'www.reddit.com']
    ]
  };
  return {
    theme: 'auto', clock: true, date: true, hour24: true, seconds: false,
    shortcuts: true, collapsed: false, newTab: false,
    greetingText: '欢迎回来', weather: true,
    weatherCity: '', weatherLat: null, weatherLon: null,
    wallpaper: 'dusk', color: '#465b80', dim: 8, blur: 0,
    engine: 'baidu', engines: [], group: 'daily',
    groups: [
      { id: 'daily', name: '常用' }, { id: 'work', name: '工作' },
      { id: 'study', name: '学习' }, { id: 'fun', name: '娱乐' }
    ],
    links: Object.entries(sites).flatMap(([group, entries]) =>
      entries.map(([name, host], i) => ({ id: group + i, group, name, url: 'https://' + host }))
    )
  };
}

// Only static artwork goes into the SVG sprite.
const art = {
  settings: '<path d="m9.9 2h4.2l.6 2.1 2.2 1.3 2.2-.5 2.1 3.6-1.5 1.7v3.5l1.5 1.8-2.1 3.6-2.2-.5-2.2 1.3-.6 2.1H9.9l-.6-2.1-2.2-1.3-2.2.5-2.1-3.6 1.5-1.8v-3.5L2.8 8.5l2.1-3.6 2.2.5 2.2-1.3Z"/><circle cx="12" cy="12" r="3.45"/>',
  moon: '<path d="M20.9 13a9 9 0 0 1-10-10 9 9 0 1 0 10 10Z"/>',
  sun: '<circle cx="12" cy="12" r="4"/><path d="M12 2v2m0 16v2M2 12h2m16 0h2M5 5l1.4 1.4m11.2 11.2L19 19M5 19l1.4-1.4M17.6 6.4 19 5"/>',
  auto: '<rect x="2" y="3.5" width="20" height="14" rx="2.5"/><path d="M12 18v3m-4 0h8"/>',
  search: '<circle cx="10.5" cy="10.5" r="7.4"/><path d="m16 16 5 5"/>',
  chevron: '<path d="m6 9 6 6 6-6"/>',
  plus: '<path d="M12 5v14M5 12h14"/>',
  close: '<path d="m6 6 12 12M6 18 18 6"/>',
  check: '<path d="m4 12 5 5L20 6"/>',
  upload: '<path d="M12 16V3m-5 5 5-5 5 5M4 14v4a3 3 0 0 0 3 3h10a3 3 0 0 0 3-3v-4"/>',
  edit: '<path d="m15 5 4 4M4 16 17 3a2.83 2.83 0 0 1 4 4L8 20l-5 1Z"/>',
  up: '<path d="m5 12 7-7 7 7m-7-7v15"/>',
  down: '<path d="m5 12 7 7 7-7m-7 7V4"/>'
};
