# Data Analytics MCP UI Demo

This self-contained example demonstrates a Codex Data Analytics MCP report using
synthetic product-growth data. It produces the same report shape shown in Codex:

- an executive summary;
- KPI cards;
- interactive revenue-growth and conversion-trend charts;
- a sortable channel evidence table; and
- inspectable source metadata with reproducible SQL.

## Demo files

- `data/demo-product-growth.csv` — 32 synthetic rows covering eight weeks and
  four acquisition channels.
- `product-growth-demo.ipynb` — executed analysis notebook using only Python's
  standard library and SQLite.
- `build_artifact.py` — deterministic artifact builder.
- `artifact.json` — canonical manifest and bounded snapshot accepted by the
  Data Analytics MCP artifact validator and renderer.

## Rebuild

From this directory:

```sh
python3 build_artifact.py
```

To rerun the notebook, open `product-growth-demo.ipynb` in Jupyter and execute
all cells with this directory as the working directory.

## What the demo finds

The synthetic aggregate grows, but the channel mix hides a quality problem:

- weekly signups increase 38.0% and revenue increases 31.8%;
- Partners and Referral show the healthiest incremental growth; and
- Paid Search signups rise 47.2% while revenue falls 18.3%, conversion declines,
  and support burden rises sharply.

The report therefore recommends shifting marginal effort toward Partners and
Referral while diagnosing or temporarily capping Paid Search.

These figures are synthetic and are not claims about HelixPay.
