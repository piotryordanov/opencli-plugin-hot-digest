# opencli-plugin-hot-digest

[![Mentioned in Awesome OpenCLI](https://awesome.re/mentioned-badge.svg)](https://github.com/Alpha-Innovation-Labs/awesome-opencli)

> 🔌 An [OpenCLI](https://github.com/jackwener/opencli) plugin — Aggregate trending/hot content across platforms into a single view.

## Install

```bash
# Via opencli plugin manager
opencli plugin install github:ByteYue/opencli-plugin-hot-digest

# Or manually
git clone https://github.com/ByteYue/opencli-plugin-hot-digest \
  ~/.opencli/plugins/hot-digest
```

## Usage

```bash
# Aggregate trending from zhihu, bilibili, weibo
opencli hot-digest aggregate

# Custom sources and limit
opencli hot-digest aggregate --sources zhihu,bilibili --limit 5

# Output as JSON
opencli hot-digest aggregate -f json
```

## How It Works

This is a **TS adapter plugin** that internally calls multiple `opencli <site> hot` commands and merges the results into a unified view.

## Plugin Layout

```
opencli-plugin-hot-digest/
├── package.json     # peerDependency on @jackwener/opencli
├── aggregate.ts     # TS adapter
└── README.md
```

## Requirements

- OpenCLI v1.0.0+
- The source site adapters (zhihu, bilibili, weibo) must be available

## License

MIT
